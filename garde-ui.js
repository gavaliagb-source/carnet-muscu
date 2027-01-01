/* Runelift, la Garde du Refuge (mode test, 2026-12-27) : l'écran. Règles : garde-engine.js (Garde).
   Ouvert depuis le mode test (labOpen, « lab-garde »). Rien n'est gardé dans S ni envoyé : le record et les Runes choisies restent
   sur le téléphone (localStorage « runelift-garde »).
   Accueil : tes 5 familiers, chacun avec son arbre de Runes (palier 1 ouvert pour l'essai, paliers 2 et 3 montrés mais fermés).
   Partie : un canevas (décor peint une fois dans « back », puis familiers, monstres, tirs, éclats) et une barre du bas en HTML
   (Éclats, Invoquer, les 5 espèces à renforcer). Toucher un familier puis un pareil, ou le glisser dessus : fusion. */
const GardeUI = (function () {
  const t = (fr, en) => T(fr, en), E = s => esc(String(s));
  const LS = 'runelift-garde';
  /* La règle de chaque familier, dite au joueur (garde-engine.js : rule) */
  const ROLE = {panda: ['Vise un monstre de plus par Renuit collé à lui', 'Targets one more monster for each Duskfox next to it'],
    renard: ['Explose autour de sa cible. Sans Follet à côté, il attaque bien plus vite', 'Explodes around its target. With no Wisp beside it, it attacks much faster'],
    axolotl: ['Ralentit. Se fusionne avec n’importe qui de son rang : l’autre monte d’un rang et reste lui-même. Deux Mousselin donnent un Mousselin plus fort', 'Slows. Merges with anyone of its rank: the other one goes up a rank and stays itself. Two Mosslings make a stronger Mossling'],
    lion: ['Gros coup sur le plus costaud. Plus ton plateau a de rangs, plus elle frappe fort', 'Heavy hit on the toughest one. The more ranks on your board, the harder it hits'],
    tortue: ['Donne des Éclats de rune, et t’en rend quand tu le fusionnes', 'Gives Rune Shards, and pays some back when you merge it'],
    panthere: ['Empoisonne. Poison doublé quand ils sont 1, 4, 7 ou 10 sur le plateau', 'Poisons. Double poison when there are 1, 4, 7 or 10 of them on the board'],
    pegase: ['N’attaque presque pas : ses voisins frappent 15 % plus fort. Évite les coins', 'Barely attacks: its neighbours hit 15% harder. Keep it out of corners'],
    rhino: ['Étourdit. Glisse-le sur un familier de son rang ou sur une case vide : il change de place, puis dort un instant', 'Stuns. Drag it onto a familiar of its rank or an empty tile: it swaps places, then naps for a moment'],
    sanglier: ['Glisse-le sur un familier de son rang ou plus petit : il le mange et gagne 12 % de dégâts par rang mangé', 'Drag it onto a familiar of its rank or lower: it eats it and gains 12% damage per rank eaten'],
    ours: ['Gagne 10 % de dégâts toutes les 4 secondes tant que tu ne le déplaces pas, jusqu’à tripler', 'Gains 10% damage every 4 seconds as long as you don’t move it, up to triple'],
    fantome: ['Achève d’un coup un monstre sous 18 % de vie. Pour un Élite ou un boss : 9 %', 'Finishes off a monster below 18% health. For an Elite or a boss: 9%'],
    parasite: ['Gagne 5 % de dégâts à chaque fusion que tu fais dans la partie, jusqu’à tripler', 'Gains 5% damage with every merge you make in the game, up to triple'],
    lutin: ['Glisse-le sur un familier de son rang : il devient sa copie, avec 60 % de sa force', 'Drag it onto a familiar of its rank: it becomes its copy, with 60% of its strength'],
    globelin: ['Dès 6 monstres sur le chemin, il les frappe tous à la fois', 'With 6 monsters on the path, it hits them all at once'],
    herisson: ['Verse une flaque de thé brûlant sur le chemin : tout ce qui passe dedans se brûle', 'Pours a puddle of scalding tea on the path: anything walking through gets burned'],
    chauve: ['En nombre impair : lente, mais frappe toute une zone. En nombre pair : rapide, sur le premier', 'Odd number of them: slow, but hits a whole area. Even number: fast, on the first one'],
    araignee: ['Une fois sur 10, son fil renvoie le monstre au début du chemin', 'One time in 10, its thread sends the monster back to the start of the path'],
    salamandre: ['Gagne 12 % par coup sur la même cible. Parfaite contre les boss', 'Gains 12% per hit on the same target. Perfect against bosses'],
    corbeau: ['Tache un monstre d’encre : tout le monde lui fait 25 % de dégâts en plus', 'Stains a monster with ink: everyone deals 25% more damage to it'],
    souris: ['Toutes les 8 secondes, arrête tous les monstres un instant', 'Every 8 seconds, stops every monster for a moment'],
    grenouille: ['Éclaire le dernier monstre : plus il est loin du Refuge, plus elle frappe fort', 'Lights up the last monster: the farther it is from the Refuge, the harder it hits'],
    lapin: ['Un coup sur 4 résonne : il frappe bien plus fort, et toute une zone', 'One hit in 4 booms: it strikes much harder, and a whole area'],
    loutre: ['Accélère pendant toute la vague, puis repart de zéro à la suivante', 'Speeds up all through the wave, then starts over with the next one'],
    chevre: ['Son souffle fait reculer le monstre, un peu moins à chaque fois. Un boss ne recule pas', 'Its breath pushes the monster back, a little less each time. A boss won’t budge'],
    raton: ['Un monstre qu’il achève te donne moitié plus d’Éclats', 'A monster it finishes off gives you half again as many Shards'],
    ecureuil: ['Arrose ses voisins : ils attaquent 18 % plus vite. Évite les coins', 'Waters its neighbours: they attack 18% faster. Keep it out of corners'],
    ourson: ['Donne une brioche à son voisin le plus haut en rang : ses 4 prochains coups comptent double', 'Gives a bun to its highest-ranked neighbour: its next 4 hits count double'],
    phoque: ['Ralentit son monstre et ceux d’à côté', 'Slows its monster and the ones beside it'],
    roux: ['Frappe le premier et le dernier monstre en même temps', 'Hits the first and the last monster at the same time'],
    serpent: ['Écrit sur le monstre à chaque coup : à 6 lignes, le parchemin explose', 'Writes on the monster with each hit: at 6 lines, the scroll explodes'],
    abeille: ['Verse du miel sur le chemin : tout ce qui passe dedans avance bien moins vite', 'Pours honey on the path: anything walking through moves much slower'],
    blaireau: ['Un coup sur 5 est un coup d’enclume, trois fois plus fort', 'One hit in 5 is an anvil blow, three times as strong'],
    hippocampe: ['Toutes les 6 secondes, joue une note : ses voisins attaquent aussitôt, et plus fort', 'Every 6 seconds, plays a note: its neighbours attack at once, and harder'],
    cygne: ['Touche autant de monstres que son rang : 1 au rang 1, 7 au rang 7', 'Hits as many monsters as its rank: 1 at rank 1, 7 at rank 7'],
    taupe: ['Creuse un piège sur le chemin : il saute sous le premier monstre qui passe', 'Digs a trap on the path: it blows up under the first monster to walk over it'],
    dragon: ['Lance une potion au hasard : le feu touche une zone, le givre ralentit, l’acide ronge', 'Throws a random potion: fire hits an area, frost slows, acid eats away'],
    carpe: ['Toutes les 8 secondes, une vague frappe tous les monstres et les fait reculer', 'Every 8 seconds, a wave hits every monster and pushes them back'],
    boussole: ['Frappe 30 % plus fort par espèce différente collée à elle. Entoure-la de quatre familiers différents', 'Hits 30% harder for each different species next to it. Surround it with four different familiars'],
    paon: ['Prend 85 % de la force de son voisin le plus fort', 'Takes 85% of the strength of its strongest neighbour'],
    cameleon: ['Change de couleur : rouge, elle frappe fort; bleue, elle ralentit; jaune, elle attaque vite', 'Changes color: red hits hard, blue slows, yellow attacks fast']};
  const RAR = {l: {n: ['Légendaire', 'Legendary'], c: '#ffb84d'}, e: {n: ['Épique', 'Epic'], c: '#c08bff'}, r: {n: ['Rare', 'Rare'], c: '#5db2ff'}, c: {n: ['Commun', 'Common'], c: '#a9b5c7'}};
  /* Ce que « Renforcer » apporte à chaque espèce pendant la partie (garde-engine.js : lvp). Sans ligne ici : +50 % de dégâts par niveau. */
  const UPG = {pegase: ['Voisins : +4 % de dégâts par niveau', 'Neighbours: +4% damage per level'], tortue: ['+25 % d’Éclats par niveau', '+25% Shards per level'],
    souris: ['Arrêt plus long à chaque niveau', 'Longer stop with each level'], araignee: ['Renvoie plus souvent à chaque niveau', 'Sends back more often with each level'],
    corbeau: ['Tache : +5 % de dégâts par niveau', 'Stain: +5% damage per level'], rhino: ['Étourdit plus souvent à chaque niveau', 'Stuns more often with each level'],
    axolotl: ['Ralentit plus fort à chaque niveau', 'Slows harder with each level'], fantome: ['Achève plus tôt à chaque niveau', 'Finishes earlier with each level'],
    herisson: ['Flaque : +50 % de brûlure par niveau', 'Puddle: +50% burn per level'], panthere: ['+50 % de dégâts et de poison par niveau', '+50% damage and poison per level'],
    ecureuil: ['Voisins : +3 % de vitesse par niveau', 'Neighbours: +3% speed per level'], ourson: ['Brioche : 2 coups de plus par niveau', 'Bun: 2 more hits per level'], phoque: ['Ralentit plus fort à chaque niveau', 'Slows harder with each level'], chevre: ['Repousse plus loin à chaque niveau', 'Pushes farther with each level'], abeille: ['Miel : plus lent et plus brûlant à chaque niveau', 'Honey: slower and hotter with each level'], hippocampe: ['Note plus forte à chaque niveau', 'Stronger note with each level'], taupe: ['Piège : +50 % de dégâts par niveau', 'Trap: +50% damage per level'], carpe: ['Vague : +50 % de dégâts par niveau', 'Wave: +50% damage per level'], raton: ['+10 % d’Éclats par niveau', '+10% Shards per level']};
  const upg = k => t(...(UPG[k] || ['+50 % de dégâts par niveau', '+50% damage per level'])).replace(/ %/g, '\u00a0%');
  /* Fiche d'un familier : son rôle et sa cible, comme sur une carte de collection */
  const ROLES = {dmg: ['Dégâts', 'Damage'], sup: ['Soutien', 'Support'], ctl: ['Contrôle', 'Control'], fus: ['Fusion', 'Merge']};
  const AIMS = {first: ['Le premier monstre', 'The first monster'], big: ['Le plus costaud', 'The toughest one'], zone: ['Une zone', 'An area'], all: ['Tous les monstres', 'Every monster'], clean: ['Un monstre sans tache', 'An unstained monster'], last: ['Le dernier monstre', 'The last monster'], ends: ['Le premier et le dernier', 'The first and the last']};
  const KINDS = {panda: ['dmg', 'first'], renard: ['dmg', 'zone'], axolotl: ['fus', 'first'], lion: ['dmg', 'big'], tortue: ['sup', 'first'], panthere: ['ctl', 'first'], pegase: ['sup', 'first'], rhino: ['ctl', 'first'], sanglier: ['dmg', 'first'], ours: ['dmg', 'first'],
    fantome: ['dmg', 'first'], parasite: ['dmg', 'first'], lutin: ['fus', 'first'], globelin: ['dmg', 'all'], herisson: ['dmg', 'zone'], chauve: ['dmg', 'first'], araignee: ['ctl', 'first'], salamandre: ['dmg', 'first'], corbeau: ['sup', 'clean'], souris: ['ctl', 'all'],
    grenouille: ['dmg', 'last'], lapin: ['dmg', 'first'], loutre: ['dmg', 'first'], chevre: ['ctl', 'first'], raton: ['sup', 'first'], ecureuil: ['sup', 'first'], ourson: ['sup', 'first'], phoque: ['ctl', 'zone'], roux: ['dmg', 'ends'], serpent: ['dmg', 'first'], abeille: ['ctl', 'zone'], blaireau: ['dmg', 'first'], hippocampe: ['sup', 'first'], cygne: ['dmg', 'first'], taupe: ['dmg', 'first'], dragon: ['dmg', 'first'], carpe: ['dmg', 'first'], boussole: ['dmg', 'first'], paon: ['dmg', 'first'], cameleon: ['dmg', 'first']};
  /* Pouvoir du héros : un par classe de Runelift (Garde.heroCast) */
  const HERO = {'': {n: ['Cri de ralliement', 'Rallying cry'], d: ['Tes familiers attaquent deux fois plus vite pendant 4 secondes.', 'Your familiars attack twice as fast for 4 seconds.']},
    g: {n: ['Coup de taille', 'Cleaving blow'], d: ['Un grand coup sur le premier monstre et ceux qui le suivent de près.', 'A mighty blow on the first monster and those right behind it.']},
    r: {n: ['Barricade', 'Barricade'], d: ['Arrête la tête de la colonne pendant 3,5 secondes.', 'Stops the head of the column for 3.5 seconds.']},
    m: {n: ['Rafale', 'Flurry'], d: ['Tes familiers attaquent deux fois plus vite pendant 6 secondes.', 'Your familiars attack twice as fast for 6 seconds.']},
    s: {n: ['Bénédiction', 'Blessing'], d: ['Rend une vie au Refuge. S’il est intact, donne des Éclats.', 'Restores one life to the Refuge. If it is unharmed, gives Shards.']},
    gm: {n: ['Jugement', 'Judgement'], d: ['Étourdit et blesse tous les monstres.', 'Stuns and hurts every monster.']},
    gs: {n: ['Égide', 'Aegis'], d: ['Sauve une vie quand le prochain monstre atteint le Refuge. Un boss en prend deux : il t’en coûte quand même une.', 'Saves one life when the next monster reaches the Refuge. A boss takes two, so it still costs you one.']},
    gr: {n: ['Tranchée', 'Trench'], d: ['Tous les monstres perdent 30 % de leur vie (10 % pour un boss).', 'Every monster loses 30% of its health (10% for a boss).']},
    mr: {n: ['Exécution', 'Execution'], d: ['Élimine le monstre le plus avancé. Un boss perd 15 % de sa vie.', 'Takes out the monster furthest ahead. A boss loses 15% of its health.']},
    rs: {n: ['Croissance', 'Growth'], d: ['Un de tes familiers, au hasard, gagne un rang.', 'One of your familiars, at random, gains a rank.']},
    ms: {n: ['Savoir ancien', 'Ancient lore'], d: ['Donne des Éclats : deux fois le prix d’une invocation.', 'Gives Shards: twice the price of a summon.']}};
  const heroK = () => { try { const c = clsCur(); return Garde.HEROES.includes(c) ? c : ''; } catch (e) { return ''; } };
  const heroIc = (k, z) => { try { if (k) return pclIc(k, z); } catch (e) {} return icon('zap', z); };
  const SHOT = {panda: '#ffe07a', renard: '#69d7ff', axolotl: '#9be06a', lion: '#c07be8', tortue: '#ffd27a', panthere: '#b6f05a', pegase: '#f4efe6', rhino: '#ff9a5a', sanglier: '#5fe0b0', ours: '#a8f0b8', fantome: '#ff6a5a', parasite: '#c4ee5a', lutin: '#f0d48a', globelin: '#bfe6ff', herisson: '#bcd3f5', chauve: '#f6b877', araignee: '#f7b6c8', salamandre: '#ffd45e', corbeau: '#8f72e8', souris: '#e2cf96',
    dragon: '#ff9a4a', serpent: '#c4e07a', hippocampe: '#a9b6ff', chevre: '#9fe0bd', phoque: '#bfe6ff', grenouille: '#ffe27a', lapin: '#ff9c84', ourson: '#ffc978', cygne: '#dff2ff', abeille: '#ffc93e', carpe: '#7fd4ff', roux: '#ff8a5c', paon: '#5ee0d6', raton: '#ffd98a', cameleon: '#ff8fb0', taupe: '#ffcf6a', ecureuil: '#b4e67a', loutre: '#f4d48a', blaireau: '#ff9a5e', boussole: '#b6e39a'};
  const RUNE = {
    elan: {i: 'zap', n: ['Élan', 'Momentum'], d: ['Le familier qu’il déplace attaque deux fois plus vite pendant 8 secondes.', 'The familiar it moves attacks twice as fast for 8 seconds.']},
    relique: {i: 'repeat', n: ['Relique', 'Relic'], d: ['Fusionné, il te rend deux fois plus d’Éclats.', 'When merged, it pays back twice as many Shards.']},
    bouture: {i: 'droplet', n: ['Bouture', 'Cutting'], d: ['Après une greffe, une fois sur trois, un petit Mousselin repousse sur la case laissée.', 'After a graft, one time in three, a small Mossling grows back on the tile it left.']},
    greffe: {i: 'leaf', n: ['Greffe vive', 'Lively graft'], d: ['Une fois sur cinq, l’autre familier monte de deux rangs au lieu d’un.', 'One time in five, the other familiar gains two ranks instead of one.']},
    solitude: {i: 'user', n: ['Solitude tranquille', 'Quiet solitude'], d: ['Un seul Follet voisin ne le dérange plus : il garde sa vitesse.', 'A single neighbouring Wisp no longer bothers it: it keeps its speed.']},
    lien: {i: 'link', n: ['Lien de nuit', 'Night bond'], d: ['Chaque Renuit voisin lui donne aussi 15 % de dégâts.', 'Each neighbouring Duskfox also gives it 15% damage.']},
    constellation: {i: 'star', n: ['Constellation', 'Constellation'], d: ['Les Renuits collés en diagonale comptent aussi.', 'Duskfoxes touching diagonally count too.']},
    flambee: {i: 'sparkles', n: ['Grande flambée', 'Great flare'], d: ['Quand il est seul, son explosion est bien plus large et plus forte.', 'When it is alone, its explosion is much wider and stronger.']},
    abysse: {i: 'moon', n: ['Abysse', 'Abyss'], d: ['Les familiers de rang 3 et plus comptent double pour sa force.', 'Familiars of rank 3 and up count double toward its strength.']},
    ressac: {i: 'wind', n: ['Ressac', 'Undertow'], d: ['Dès 25 rangs sur ton plateau, une partie de son coup touche aussi un deuxième monstre.', 'From 25 ranks on your board, part of its hit also strikes a second monster.']},
    tresor: {i: 'gem', n: ['Trésor', 'Treasure'], d: ['Donne 70 % d’Éclats en plus.', 'Gives 70% more Shards.']},
    venin: {i: 'droplet', n: ['Venin', 'Venom'], d: ['Au bon nombre, leur poison est multiplié par 3,5 au lieu de 2.', 'At the right number, their poison is multiplied by 3.5 instead of 2.']},
    peste: {i: 'skull', n: ['Peste', 'Plague'], d: ['Au bon nombre, un monstre empoisonné qui tombe empoisonne ceux d’à côté.', 'At the right number, a poisoned monster that falls poisons those nearby.']},
    halo: {i: 'sun', n: ['Halo', 'Halo'], d: ['Aide aussi les familiers en diagonale.', 'Also helps familiars on the diagonals.']},
    cendre: {i: 'target', n: ['Ailes de cendre', 'Ash wings'], d: ['Ses voisins attaquent aussi plus vite.', 'Its neighbours also attack faster.']},
    enclume: {i: 'hammer', n: ['Enclume', 'Anvil'], d: ['Après un échange, il ne dort plus : ses 3 prochains coups étourdissent à coup sûr.', 'After a swap, it no longer naps: its next 3 hits always stun.']},
    gloutonnerie: {i: 'plus', n: ['Gloutonnerie', 'Gluttony'], d: ['Chaque familier mangé compte une fois et demie.', 'Each familiar eaten counts one and a half times.']},
    festin: {i: 'coins', n: ['Festin', 'Feast'], d: ['Manger un familier te donne 10 Éclats par rang.', 'Eating a familiar gives you 10 Shards per rank.']},
    seve: {i: 'leaf', n: ['Sève', 'Sap'], d: ['Il pousse deux fois plus vite.', 'It grows twice as fast.']},
    souche: {i: 'shield', n: ['Souche', 'Stump'], d: ['Déplacé, il garde la moitié de sa force.', 'When moved, it keeps half of its strength.']},
    faucheuse: {i: 'skull', n: ['Faucheuse', 'Reaper'], d: ['Achève sous 26 % de vie au lieu de 18 %.', 'Finishes off below 26% health instead of 18%.']},
    eclat: {i: 'sparkles', n: ['Éclat', 'Burst'], d: ['Un monstre achevé explose et blesse ses voisins.', 'A finished monster explodes and hurts those nearby.']},
    mue: {i: 'repeat', n: ['Mue', 'Moult'], d: ['Chaque fusion donne 8 % au lieu de 5 %.', 'Each merge gives 8% instead of 5%.']},
    essaim: {i: 'plus', n: ['Essaim', 'Swarm'], d: ['La partie commence avec 6 fusions déjà comptées.', 'The game starts with 6 merges already counted.']},
    malice: {i: 'copy', n: ['Malice', 'Mischief'], d: ['Une fois sur quatre, la copie a un rang de plus.', 'One time in four, the copy is one rank higher.']},
    poussiere: {i: 'coins', n: ['Poussière d’or', 'Gold dust'], d: ['Chaque copie te donne 15 Éclats.', 'Each copy gives you 15 Shards.']},
    tempete: {i: 'wind', n: ['Tempête', 'Storm'], d: ['Il frappe tout le monde dès 4 monstres.', 'It hits everyone from 4 monsters.']},
    gel: {i: 'droplet', n: ['Gel', 'Frost'], d: ['Sa tempête ralentit aussi les monstres.', 'Its storm also slows monsters.']},
    bouilloire: {i: 'flask', n: ['Bouilloire', 'Kettle'], d: ['Ses flaques restent 6 secondes au lieu de 4.', 'Its puddles last 6 seconds instead of 4.']},
    tisane: {i: 'leaf', n: ['Tisane', 'Herbal tea'], d: ['Ses flaques ralentissent aussi les monstres.', 'Its puddles also slow monsters.']},
    rosace: {i: 'sun', n: ['Rosace', 'Rose window'], d: ['En nombre impair, sa zone est bien plus large.', 'With an odd number, its area is much wider.']},
    eclats: {i: 'zap', n: ['Éclats', 'Shards'], d: ['En nombre pair, elle tire encore plus vite.', 'With an even number, it shoots even faster.']},
    toile: {i: 'shield', n: ['Toile', 'Web'], d: ['Elle renvoie les monstres plus souvent.', 'It sends monsters back more often.']},
    pelote: {i: 'repeat', n: ['Pelote', 'Yarn ball'], d: ['Le monstre renvoyé repart ralenti.', 'The monster sent back sets off slowed.']},
    meche: {i: 'flame', n: ['Mèche', 'Wick'], d: ['Sa force monte deux fois plus vite.', 'Its strength builds twice as fast.']},
    cire: {i: 'droplet', n: ['Cire', 'Wax'], d: ['En changeant de cible, elle garde la moitié de sa force.', 'When it switches target, it keeps half of its strength.']},
    tache: {i: 'target', n: ['Grosse tache', 'Big stain'], d: ['Un monstre taché subit 40 % de dégâts en plus au lieu de 25 %.', 'A stained monster takes 40% more damage instead of 25%.']},
    encrier: {i: 'feather', n: ['Encrier renversé', 'Spilled inkwell'], d: ['L’encre éclabousse aussi les monstres voisins.', 'The ink also splashes nearby monsters.']},
    ressort: {i: 'timer', n: ['Ressort', 'Spring'], d: ['Il arrête le temps plus souvent.', 'It stops time more often.']},
    minuit: {i: 'moon', n: ['Minuit', 'Midnight'], d: ['Les monstres restent arrêtés plus longtemps.', 'Monsters stay stopped for longer.']},
    phare: {i: 'sun', n: ['Phare', 'Lighthouse'], d: ['Sa lumière porte bien plus loin : presque trois fois plus forte tout près du portail.', 'Its light carries much farther: nearly three times as strong right by the portal.']},
    luciole: {i: 'sparkles', n: ['Lucioles', 'Fireflies'], d: ['Elle frappe aussi l’avant-dernier monstre.', 'It also hits the second-to-last monster.']},
    roulement: {i: 'repeat', n: ['Roulement', 'Drum roll'], d: ['Un coup sur 3 résonne, au lieu d’un sur 4.', 'One hit in 3 booms, instead of one in 4.']},
    grossecaisse: {i: 'target', n: ['Grosse caisse', 'Bass drum'], d: ['Le coup qui résonne est plus fort et porte plus loin.', 'The booming hit is stronger and reaches farther.']},
    grain: {i: 'timer', n: ['Grain d’avance', 'Head start'], d: ['Elle commence chaque vague déjà lancée.', 'It starts every wave already up to speed.']},
    sablier: {i: 'timer', n: ['Grand sablier', 'Great hourglass'], d: ['Elle peut accélérer moitié plus longtemps.', 'It can keep speeding up for half again as long.']},
    bourrasque: {i: 'wind', n: ['Bourrasque', 'Gust'], d: ['Son souffle repousse presque deux fois plus loin.', 'Its breath pushes nearly twice as far.']},
    accordeon: {i: 'wind', n: ['Grand accordéon', 'Great accordion'], d: ['Son souffle fait reculer aussi les monstres d’à côté.', 'Its breath also pushes back nearby monsters.']},
    passe: {i: 'gem', n: ['Passe-partout', 'Skeleton key'], d: ['Un monstre achevé donne presque le double d’Éclats.', 'A finished monster gives nearly double the Shards.']},
    trousseau: {i: 'users', n: ['Trousseau', 'Key ring'], d: ['Ce que ses voisins achèvent rapporte aussi 25 % d’Éclats de plus.', 'What its neighbours finish off also pays 25% more Shards.']},
    pluie: {i: 'droplet', n: ['Pluie fine', 'Light rain'], d: ['Il arrose aussi en diagonale.', 'It also waters the diagonals.']},
    jardinier: {i: 'leaf', n: ['Main verte', 'Green thumb'], d: ['Ses voisins gagnent encore plus de vitesse.', 'Its neighbours gain even more speed.']},
    fournee: {i: 'users', n: ['Double fournée', 'Double order'], d: ['Une brioche pour deux voisins à la fois.', 'A bun for two neighbours at once.']},
    brioche: {i: 'plus', n: ['Brioche dorée', 'Golden bun'], d: ['La brioche dure 3 coups de plus.', 'The bun lasts 3 more hits.']},
    blizzard: {i: 'wind', n: ['Blizzard', 'Blizzard'], d: ['Son froid s’étend deux fois plus loin.', 'Its cold spreads twice as far.']},
    verglas: {i: 'lock', n: ['Verglas', 'Black ice'], d: ['Parfois, le monstre reste gelé sur place un instant.', 'Sometimes the monster freezes in place for a moment.']},
    cerfvolant: {i: 'target', n: ['Cerf-volant', 'Kite'], d: ['Il touche aussi le monstre du milieu.', 'It also hits the monster in the middle.']},
    courant: {i: 'wind', n: ['Courant d’air', 'Draught'], d: ['Plus il y a de monstres entre les deux, plus il frappe fort.', 'The more monsters between the two, the harder it hits.']},
    sceau: {i: 'feather', n: ['Sceau brisé', 'Broken seal'], d: ['Le parchemin explose dès 5 lignes.', 'The scroll explodes at 5 lines.']},
    paraphe: {i: 'feather', n: ['Paraphe', 'Flourish'], d: ['L’explosion écrit 2 lignes sur les monstres d’à côté.', 'The explosion writes 2 lines on nearby monsters.']},
    ruche: {i: 'timer', n: ['Ruche pleine', 'Full hive'], d: ['Son miel reste bien plus longtemps sur le chemin.', 'Its honey stays on the path much longer.']},
    gelee: {i: 'droplet', n: ['Gelée royale', 'Royal jelly'], d: ['Un monstre englué subit 20 % de dégâts en plus de tout le monde.', 'A sticky monster takes 20% more damage from everyone.']},
    massue: {i: 'hammer', n: ['Enclume lourde', 'Heavy anvil'], d: ['Le coup d’enclume frappe quatre fois plus fort au lieu de trois.', 'The anvil blow hits four times as hard instead of three.']},
    rebond: {i: 'zap', n: ['Rebond', 'Rebound'], d: ['Après un coup d’enclume, il refrappe bien plus vite.', 'After an anvil blow, it strikes again much sooner.']},
    arpege: {i: 'timer', n: ['Arpège', 'Arpeggio'], d: ['Elle joue ses notes plus souvent.', 'It plays its notes more often.']},
    choeur: {i: 'users', n: ['Chœur', 'Choir'], d: ['Les familiers en diagonale suivent aussi la note.', 'Familiars on the diagonals follow the note too.']},
    nuee: {i: 'plus', n: ['Nuée de papier', 'Paper flock'], d: ['Elle touche toujours un monstre de plus.', 'It always hits one more monster.']},
    pliage: {i: 'feather', n: ['Pli parfait', 'Perfect fold'], d: ['Ses oiseaux de papier frappent presque aussi fort qu’elle.', 'Its paper birds hit almost as hard as it does.']},
    mineur: {i: 'lock', n: ['Coup de grisou', 'Firedamp'], d: ['Son piège sonne aussi les monstres un instant.', 'Its trap also stuns the monsters for a moment.']},
    galerie: {i: 'copy', n: ['Galerie', 'Tunnel'], d: ['Elle creuse deux pièges à la fois, un peu moins forts.', 'It digs two traps at once, a little weaker.']},
    doubledose: {i: 'flask', n: ['Mélange complet', 'Full blend'], d: ['Une fois sur quatre, la potion fait les trois effets.', 'One time in four, the potion has all three effects.']},
    distille: {i: 'flask', n: ['Distillation', 'Distillation'], d: ['Ses trois potions sont 40 % plus fortes.', 'All three potions are 40% stronger.']},
    raz: {i: 'timer', n: ['Marée montante', 'Rising tide'], d: ['Sa vague revient plus souvent.', 'Its wave comes back more often.']},
    ecume: {i: 'droplet', n: ['Écume', 'Foam'], d: ['Sa vague ralentit aussi tout le monde.', 'Its wave also slows everyone.']},
    rose: {i: 'star', n: ['Rose des vents', 'Compass rose'], d: ['Chaque espèce voisine compte presque moitié plus.', 'Each neighbouring species counts for nearly half as much again.']},
    cardinal: {i: 'target', n: ['Quatre vents', 'Four winds'], d: ['Avec quatre voisins différents, elle touche un deuxième monstre.', 'With four different neighbours, it hits a second monster.']},
    facettes: {i: 'gem', n: ['Facettes', 'Facets'], d: ['Son reflet est encore plus fort que le modèle.', 'Its reflection is even stronger than the original.']},
    doubleface: {i: 'copy', n: ['Double face', 'Two-faced'], d: ['Il ajoute une part de la force de son deuxième voisin.', 'It adds part of its second neighbour’s strength.']},
    vernis: {i: 'sparkles', n: ['Vernis', 'Varnish'], d: ['Chaque couleur est plus forte.', 'Every color is stronger.']},
    melange: {i: 'repeat', n: ['Mélange', 'Blend'], d: ['À chaque changement, la couleur d’avant reste 2 secondes de plus.', 'With each change, the previous color lingers 2 more seconds.']}};
  /* n : nom ; d : ce qu'il fait et le geste qui le contre (bandeau d'un boss seul) ; g : le geste en trois mots (bandeau à plusieurs boss) */
  const BOSS = {dodo: {n: ['La Reine du givre', 'The Frost Queen'], d: ['Elle endort tes familiers : touche-les vite pour les réveiller', 'She puts your familiars to sleep: tap them quickly to wake them'], g: ['Touche les endormis', 'Tap the sleepers']},
    meute: {n: ['Le Colosse', 'The Colossus'], d: ['Il appelle des sbires', 'It calls minions'], g: ['Il appelle des sbires', 'It calls minions']},
    meteore: {n: ['Le Seigneur de braise', 'The Ember Lord'], d: ['Il vise une case : vide-la avant l’impact', 'It aims at a tile: empty it before impact'], g: ['Vide la case visée', 'Empty the targeted tile']},
    chaos: {n: ['Le Léviathan', 'The Leviathan'], d: ['Il marque 3 familiers : fusionne-les avant qu’ils changent', 'It marks 3 familiars: merge them before they change'], g: ['Fusionne les marqués', 'Merge the marked ones']},
    verdict: {n: ['Le Titan de l’enclume', 'The Anvil Titan'], d: ['Il marque la moitié de tes familiers : fusionne-les avant le coup, sinon ils perdent un rang', 'It marks half of your familiars: merge them before the blow, or they lose a rank'], g: ['Fusionne les marqués', 'Merge the marked ones']},
    pousse: {n: ['Le Seigneur du blizzard', 'The Blizzard Lord'], d: ['Son vent pousse une rangée : touche-la pour la retenir', 'Its wind pushes a row: tap it to hold it'], g: ['Touche la rangée poussée', 'Tap the pushed row']},
    fievre: {n: ['La Dame aux serpents', 'The Serpent Lady'], d: ['Son venin affaiblit un familier, puis ses voisins : fusionne le malade', 'Her venom weakens a familiar, then its neighbors: merge the sick one'], g: ['Fusionne le malade', 'Merge the sick one']},
    scission: {n: ['L’Archonte du néant', 'The Void Archon'], d: ['Il se dédouble quand il tombe : garde ton héros pour la fin', 'It splits in two when it falls: save your hero for the end'], g: ['Il se dédouble', 'It splits in two']}};
  const BAR = 46;   /* hauteur de la barre du milieu d'un duel (vague, minuterie, boss) */
  const music = k => { try { RogueMusic.fond(k === 'fight' || k === 'boss' ? 0.6 : 1); if (k) RogueMusic.play(k); else RogueMusic.stop(); } catch (e) {} };
  const buzz = n => { try { haptic(n); } catch (e) {} };
  const SAY = {merge: [['Plus grand, plus fort!', 'Bigger, stronger!'], ['Ensemble, c’est mieux.', 'Better together.'], ['Je me sens pousser!', 'I’m growing!']],
    boss: [['Il est énorme…', 'It’s huge…'], ['On tient le chemin!', 'Hold the path!'], ['Même pas peur.', 'Not scared.']],
    leak: [['Le Refuge! Vite!', 'The Refuge! Quick!'], ['Il est passé…', 'It got through…']], wake: [['Hein? Je dormais?', 'Huh? Was I asleep?']], win: [['Bien joué, nous!', 'Well done, us!'], ['Au suivant!', 'Next!']]};
  let el = null, cv = null, cx = null, back = null, st = null, raf = 0, W = 0, H = 0, geo = null, last = 0, acc = 0, speed = 1, tm = 0;
  /* Duel contre un rival robot : duel = Garde.duel(...), st = duel.a (le joueur), geoB = le petit plateau du rival, mini = vrai pendant qu'on le dessine */
  let duel = null, geoB = null, mini = false, bt = {a: 0, b: 0}, refAt = 0;   /* bt : vie totale des boss de chaque camp au début de leur combat (barre du milieu) */
  let ro = null, parts = [], shots = [], texts = [], bub = null, banner = null, fin = null, finT = 0, fus = {}, forts = [], shake = 0, redFlash = 0, drag = null, sel = -1, hud = {}, sndAt = {}, seen = {}, pop = null, scr = 'home';
  const anim = new WeakMap(), imgs = {};

  const ls = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; } };
  const lsPut = o => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) {} };
  /* Le bouton d'invocation est un nid : on y voit l'œuf du familier actif du joueur dans Runelift (l'œuf mystère s'il n'en a pas encore). Choix du propriétaire, 28 déc. 2026. */
  const eggSrc = () => { try { return compEgg(compSt().act); } catch (e) { return 'fam/oeuf.webp'; } };
  const runes = () => Garde.okRunes(ls().ru);
  /* Arbre d'un familier : deux Runes au choix aux niveaux 1, 5 et 10, une finale au 15. Rangé dans ls().tr[espèce] = 'ab' (choix du 5, choix du 10 ; - = pas choisi) */
  const TLV = GardeArbres.LV, trOf = k => { const v = String((ls().tr || {})[k] || ''); return [0, 1].map(i => v[i] === 'a' || v[i] === 'b' ? v[i] : '-'); };
  const treeOf = k => { const c = trOf(k), L = famLvl(k); return (L >= TLV[1] ? c[0] : '-') + (L >= TLV[2] ? c[1] : '-') + (L >= TLV[3] ? '1' : '-'); };
  const trees = D => { const o = {}; D.forEach(k => { o[k] = treeOf(k); }); return o; };
  const runeWait = k => { const c = treeOf(k), L = famLvl(k); return !runes()[k] || (L >= TLV[1] && c[0] === '-') || (L >= TLV[2] && c[1] === '-'); };
  /* Chaque Rune a son image : celles déjà peintes pour le Puits des Runes (assets/rf/runes), choisies par thème. Une Rune sans image garde son icône. */
  /* Images des Runes : assets/garde/runes/<espèce><étage><choix>.webp (Gemini, 30 déc. 2026), les mêmes noms que dans garde-arbres.js ; 1a et 1b = les deux Runes de départ */
  const RUNE_AT = {}; Garde.KEYS.forEach(k => Garde.RUNES[k].forEach((r, i) => { RUNE_AT[r] = k + '1' + 'ab'[i]; }));
  const runeSrc = r => `assets/garde/runes/${RUNE_AT[r] || r}.webp`;
  const runeIm = (r, z) => `<img class="gd-rimg" src="${runeSrc(r)}" width="${z}" height="${z}" alt="" loading="lazy" draggable="false">`;
  const runeTx = r => { const A = RUNE[r] ? null : GardeArbres.get(r); return A ? {n: [A[0], A[1]], d: [A[2], A[3]]} : RUNE[r]; };
  /* Force venue de Runelift : niveau de chaque familier (8 % de dégâts par niveau, 15 niveaux), équipement porté par le héros (2 % par cran de rareté et 1 % par amélioration, 30 % au plus, pour tous les familiers),
     niveau du héros (pouvoir rechargé 1 % plus vite par niveau, le double au plus). Tout est lu dans l'appli au moment de jouer : rien n'est gardé ici. */
  const famLvl = k => { try { return gfLv(k); } catch (e) { return 1; } }, LV_PC = 8;   /* niveau propre à chaque familier, monté avec la nourriture (src/js/compagnon/nourriture.js) */
  const gearPct = () => { let p = 0; try { Gear.SLOTS.forEach(sl => { const w = Gear.worn(sl); if (w && w.it) p += 2 * (Gear.rarOf(w.it) + 1) + (+w.it.lv || 0); }); } catch (e) {} return Math.min(30, Math.max(0, Math.round(p))); };
  const heroLvl = () => { try { return Math.max(1, +hunter().lvl || 1); } catch (e) { return 1; } };
  const famMul = k => (1 + LV_PC / 100 * (famLvl(k) - 1)) * (1 + gearPct() / 100);
  const force = dk => { const pw = {}; dk.forEach(k => { pw[k] = Math.min(Garde.PW_MAX, famMul(k)); }); return {pw, hw: Math.min(Garde.HW_MAX, 1 + 0.01 * (heroLvl() - 1))}; };
  /* Les familiers secrets (COMP[k].egg : grenier, Noël, méduse perdue, larve) ne se montrent ici qu'à ceux qui les ont trouvés */
  const secret = k => { try { return !!COMP[k].egg; } catch (e) { return false; } }, own = k => { try { return !!(S.comp && S.comp.own && S.comp.own[k]); } catch (e) { return false; } }, keys = () => Garde.KEYS.filter(k => !secret(k) || own(k));
  const starter = k => { try { return GF_START.includes(k); } catch (e) { return true; } }, locked = k => !starter(k) && !own(k), hid = k => secret(k) && !own(k);   /* locked : pas encore éclos ; hid : secret pas encore trouvé, on ne dit rien de lui */
  const okD = d => Garde.okDeck(d) && d.every(k => !locked(k));
  const decks = () => { const o = ls(), L = Array.isArray(o.decks) ? o.decks : []; return [0, 1, 2].map(i => okD(L[i]) ? L[i] : i === 0 && okD(o.deck) ? o.deck : GF_START.slice()); };
  const di = () => { const i = +ls().di; return i === 1 || i === 2 ? i : 0; };
  const deck = () => decks()[di()];
  let pickSet = null, slowmo = 0, white = 0, holdT = 0;
  const best = () => +ls().best || 0;
  /* Rivaux d'entraînement : neuf robots, chacun son groupe, sa classe de héros et sa façon de jouer (Garde.STYLES ; onze niveaux de force, 0 à 10).
     On gagne : le rival suivant, un niveau plus haut. On perd : le même revient, un niveau plus bas (la revanche). n : nom ; d : comment il joue. */
  const RIVAL = {damier: {n: ['Le Damier', 'The Checkerboard'], d: ['Garde ses Follets loin les uns des autres : seuls, ils attaquent bien plus vite.', 'Keeps its Wisps away from each other: alone, they attack much faster.']},
    bloc: {n: ['Le Bloc', 'The Block'], d: ['Colle ses Renuits ensemble : chaque voisin leur donne une cible de plus.', 'Packs its Duskfoxes side by side: each neighbour gives them one more target.']},
    compteur: {n: ['Le Compteur', 'The Counter'], d: ['Compte ses Suirons : à 1, 4, 7 ou 10, leur poison double.', 'Counts its Sootlings: at 1, 4, 7 or 10, their poison doubles.']},
    ogre: {n: ['L’Ogre', 'The Ogre'], d: ['Son Mange-Rouille dévore ses petits familiers et frappe de plus en plus fort.', 'Its Rusteater devours small familiars and hits harder and harder.']},
    econome: {n: ['L’Économe', 'The Saver'], d: ['Fusionne ses Reliquaires pour récolter des Éclats, puis bâtit un gros plateau.', 'Merges its Reliquaries to collect Shards, then builds a big board.']},
    jardinier: {n: ['Le Jardinier', 'The Gardener'], d: ['Entoure sa Cardinelle de familiers tous différents : elle frappe de plus en plus fort.', 'Surrounds its Wayturtle with different familiars: it hits harder and harder.']},
    sapeur: {n: ['Le Sapeur', 'The Sapper'], d: ['Miel, froid et pièges : ses monstres avancent à peine et sautent en chemin.', 'Honey, cold and traps: its monsters barely move and blow up on the way.']},
    alchimiste: {n: ['L’Alchimiste', 'The Alchemist'], d: ['Ses Alambiquets lancent une potion au hasard à chaque coup.', 'Its Brewlings throw a random potion with every hit.']},
    maree: {n: ['La Marée', 'The Tide'], d: ['Ses vagues et ses oiseaux de papier touchent tout le chemin à la fois.', 'Its waves and paper birds hit the whole path at once.']}};
  const duelRec = () => { const d = ls().duel || {}, n = x => Math.max(0, x | 0); return {lv: Math.min(10, d.lv == null ? 1 : n(d.lv)), w: n(d.w), l: n(d.l)}; };
  const rivalSty = w => Garde.STY[w % Garde.STY.length];   /* une victoire amène le rival suivant ; aucun champ de plus à garder */
  const rivalNm = (sty, lv) => t(...RIVAL[sty].n) + ', ' + t('niveau', 'level') + ' ' + (lv + 1);
  let rival = null;
  /* Premiers pas : un conseil à la fois, tant que le geste n'a pas été fait une fois (gardé sur le téléphone dans tut). Personne ne doit avoir besoin qu'on lui explique le jeu. */
  const TIPS = {w: ['À partir de la vague 3, une attaque de boss que tu ne contres pas coûte un rang.', 'From wave 3 on, a boss attack you don’t counter costs a rank.'],
    s: ['Touche Invoquer : un familier arrive sur une case au hasard.', 'Tap Summon: a familiar lands on a random tile.'],
    m: ['Glisse un familier sur son jumeau : ils fusionnent en un plus fort.', 'Drag a familiar onto its twin: they merge into a stronger one.'],
    u: ['Tu as assez d’Éclats : renforce une espèce, tout en bas.', 'You have enough Shards: power up a species, at the bottom.'],
    e: ['Une fusion donne de l’élan à ses voisins : ils attaquent 2 fois plus vite. Choisis bien la case.', 'A merge fires up its neighbors: they attack twice as fast. Pick the tile well.'],
    c: ['Rouge : 2 fois plus fort. Bleu : 2 fois plus vite. Fusionne sur une dalle, et l’espèce reste la même!', 'Red: twice as strong. Blue: twice as fast. Merge on a tile and the species stays the same!'],
    h: ['Ton pouvoir de héros est prêt : touche le bouton rond.', 'Your hero power is ready: tap the round button.'],
    i: ['Appuie longtemps sur un familier, en bas, pour lire son talent.', 'Press and hold a familiar at the bottom to read its talent.'],
    d: ['Chaque monstre que tu bats repart chez ton rival.', 'Every monster you beat goes over to your rival.'],
    r: ['Frappe le Reflet : tout ce que tu lui fais grossit les boss de ton rival.', 'Hit the Reflection: all the damage you deal makes your rival’s bosses tougher.']};
  let tipK = '', tipT = 0, tipFor = 0, tipPair = null;
  const tutOk = k => !!(ls().tut || {})[k];
  const tutDone = k => { const o = ls(), T0 = o.tut && typeof o.tut === 'object' ? o.tut : {}; if (!T0[k]) { T0[k] = 1; o.tut = T0; lsPut(o); } if (tipK === k) { tipK = ''; tipT = 0; tipSync(); } };
  function tipPick() {
    tipPair = null; if (!st || st.over || scr !== 'play') return ''; const T0 = ls().tut || {}, n = st.grid.filter(Boolean).length;
    if (!T0.s && n < 2 && st.shards >= Garde.cost(st) && Garde.free(st).length) return 's';
    if (!T0.m) for (let a = 0; a < 15; a++) for (let b = a + 1; b < 15; b++) { const x = st.grid[a], y = st.grid[b]; if (x && y && x.k === y.k && x.rk === y.rk && !(x.sleep > 0) && !(y.sleep > 0) && Garde.canMerge(st, a, b)) { tipPair = [a, b]; return 'm'; } }
    if (!T0.u && T0.m && st.deck.some(k => { const lc = Garde.lvCost(st, k); return lc != null && st.shards >= lc; })) return 'u';
    if (!T0.h && Garde.heroReady(st) && st.foes.length > 1) return 'h';
    if (duel && !T0.c && T0.m && st.merges >= 1 && duel.ph === 'run') return 'c';
    if (duel && !T0.e && T0.m && st.merges >= 6 && st.grid.some(u => u && u.fou > 0)) return 'e';
    if (!T0.i && T0.m && st.merges >= 10) return 'i';
    if (duel && !T0.r && duel.ph === 'ref') return 'r';
    if (duel && !T0.w && duel.wave === 3 && duel.ph === 'run') return 'w';
    if (duel && !T0.d && duel.sent.a > 0 && duel.ph === 'run') return 'd';
    return '';
  }
  function tipSync() { if (!el) return; const inv = el.querySelector('.gd-inv'); if (inv) inv.classList.toggle('tip', tipK === 's'); el.querySelectorAll('.gd-up').forEach(b => b.classList.toggle('tip', tipK === 'u' && !b.classList.contains('no'))); }
  const sfx = (k, a) => { const n = performance.now(); if (n - (sndAt[k] || 0) < 90) return; sndAt[k] = n; try { RogueSfx.play(k, a); } catch (e) {} };
  const icon = (n, z) => { try { return ic(n, z); } catch (e) { return ''; } };
  /* Les 40 espèces sont dans COMP */
  const def = k => COMP[k];
  const nm = k => t(def(k).s[0], def(k).s[1]), col = k => def(k).c;
  const famSrc = (k, stage, suf) => `fam/${def(k).p}-${stage}${suf || ''}.webp`;
  const stageOf = rk => rk >= 5 ? 3 : rk >= 3 ? 2 : 1;
  function img(src) { let i = imgs[src]; if (!i) { i = imgs[src] = new Image(); i.decoding = 'async'; i.src = src; } return i.complete && i.naturalWidth ? i : null; }
  const fmt = n => { n = Math.round(n); for (const [u, v] of [['E', 1e18], ['P', 1e15], ['T', 1e12], ['B', 1e9], ['M', 1e6], ['K', 1e3]]) if (n >= v) { const q = n / v; return (q < 10 ? q.toFixed(1).replace('.', t(',', '.')) : Math.round(q)) + u; } return String(n); };
  /* « Voir ta puissance » : les chiffres montrés grossissent à chaque vague, pour les coups, la vie des monstres et le Reflet pareil ; le moteur, lui, garde ses petits nombres. La fiche d'un familier montre la vague 1. */
  const PW0 = 10, gros = () => PW0 * Math.pow(3.2, Math.min(24, Math.max(0, ((duel ? duel.wave : st && st.wave) || 1) - 1))), pui = n => fmt(n * gros()), uiIm = (n, z, c) => `<img${c ? ` class="${c}"` : ''} src="assets/garde/ui/${n}.webp" width="${z}" height="${z}" alt="" draggable="false">`;
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* ---------- Accueil : le groupe et les arbres de Runes ---------- */
  /* Niveau d'un familier : une pastille sur sa carte, avec un point quand on a de quoi le faire monter */
  const lvTag = k => { const i = gfInfo(k), up = i.need && gfN(gfOf(k)) >= i.need - i.cur; return `<span class="gd-lvl${up ? ' up' : ''}">${i.lv}</span><span class="gx-fd${up ? ' up' : ''}" style="--k:${i.need ? Math.min(1, (i.cur + gfN(gfOf(k))) / i.need).toFixed(2) : 1};--f:${GF_FAM[gfOf(k)].c}"></span>`; };
  /* Garde-manger : les cinq nourritures ; toucher l'une d'elles ouvre l'échange */
  function larder() { return `<div class="gd-food" role="group" aria-label="${E(t('Garde-manger', 'Larder'))}">${GF_K.map(f => `<button data-g="food" data-f="${f}" style="--f:${GF_FAM[f].c}" aria-label="${E(gfName(f) + ' : ' + gfN(f))}">${gfImg(f, 30)}<b>${gfN(f)}</b></button>`).join('')}</div>`; }
  function foodPop(f0) {
    popClose(); pop = 'food'; const row = f => { const from = gfFrom(f); return `<div class="gd-fr${f === f0 ? ' on' : ''}" style="--f:${GF_FAM[f].c}">${gfImg(f, 40)}<span><b>${E(gfName(f))}&nbsp;:&nbsp;${gfN(f)}</b><small>${E(t('Famille', 'Family'))} ${E(t(...GF_FAM[f].n))}</small></span><button data-g="swapf" data-f="${f}" ${from ? '' : 'disabled'} aria-label="${E(t('Échanger 3 contre 1', 'Trade 3 for 1') + ' : ' + gfName(f))}">${from ? `<i>−3</i>${gfImg(from, 18)}<b>+1</b>` : t('Il en faut 3 d’une autre', 'You need 3 of another')}</button></div>`; };
    el.insertAdjacentHTML('beforeend', `<div class="gd-pop" data-g="pop-x"><div class="gd-sheet"><button class="gd-ib gd-px" data-g="pop-x" aria-label="${E(t('Fermer', 'Close'))}">${icon('x', 20)}</button><h3>${t('Garde-manger', 'Larder')}</h3>
      <p class="gd-role">${t(`Chaque famille a sa nourriture. Tu en gagnes à chaque partie : ${GF_PLAY.win} par rival battu, et un coffre d’arène toutes les ${GF_PLAY.chestN} victoires.`, `Each family has its own food. You earn some every game: ${GF_PLAY.win} per rival beaten, and an arena chest every ${GF_PLAY.chestN} wins.`)}</p><div class="gd-frs">${GF_K.map(row).join('')}</div>
      <p class="gd-note">${t('L’échange prend 3 portions de ta plus grosse réserve.', 'A trade takes 3 portions from your biggest pile.')}</p></div></div>`);
  }
  /* Coffre d'arène : cinq pastilles, une par victoire (les cinq rivaux battus = un coffre) */
  const chestBar = w => { const N = GF_PLAY.chestN, n = w % N; return `<div class="gd-ch" aria-label="${E(t(`Coffre d’arène : ${n} victoires sur ${N}`, `Arena chest: ${n} wins of ${N}`))}"><b>${t('Coffre d’arène', 'Arena chest')}</b><span style="--n:${n / N}">${Array.from({length: N}, (_, i) => `<i class="${i < n ? 'on' : ''}">${i < n ? icon('check', 13) : ''}</i>`).join('')}</span><img class="${n === N - 1 ? 'near' : ''}" src="assets/garde/ui/coffre-s.webp" alt=""></div>`; };
  /* Ce que la partie a donné, sur la feuille de fin */
  /* pts : points du passe de saison gagnés par cette partie */
  /* ce que la partie a ajouté au passe : la barre part d'où elle était */
  function passBar(pts) { const x = gpasSt().x, n = gpasLv(), max = n >= GPAS_N, a = max ? 1 : (x % GPAS_STEP) / GPAS_STEP, d = max ? 1 : Math.max(0, (x - pts) % GPAS_STEP) / GPAS_STEP; return `<div class="gx-pb"><b>${t('Passe', 'Pass')}</b><i style="--a:${a.toFixed(3)};--d:${(x - pts < n * GPAS_STEP && !max ? 0 : d).toFixed(3)}"><u></u><em>${max ? t('complet', 'complete') : `${x % GPAS_STEP} / ${GPAS_STEP}`}</em></i><strong>+${pts}</strong></div>`; }
  function gainBox(r, pts, w) {
    const px = pts ? passBar(pts) : ''; if (!r) return px; const one = ([f, n]) => `<span>${gfImg(f, 28)}<b>+${n}</b></span>`;
    /* coffre déjà ouvert par-dessus : ses tuiles ne sont pas montrées deux fois */
    return `${w && r.chest ? '' : `<div class="gd-gain"><div>${r.food.map(one).join('')}${r.gold ? `<span>${goldIc(24)}<b>+${r.gold}</b></span>` : ''}</div></div>`}${px}${w ? chestBar(w) : ''}`;
  }
  /* Le coffre d'arène s'ouvre par-dessus la feuille de fin : tout ce que la partie a donné, sur des tuiles. */
  function chestShow(r, nom) {
    const gain = r.food.map(([f]) => `<img src="fam/food/${GF_FAM[f].i}.webp" alt="">`).concat(r.gold ? ['<img src="shop/or.webp" alt="">'] : [], uiIm('eclat', 40)), fly = Array.from({length: 16}, (_, i) => { const a = -Math.PI * (0.08 + 0.84 * ((i * 7) % 16) / 15), d = 120 + (i * 37) % 90, vx = Math.cos(a) * d, X = vx + (vx < 0 ? -1 : 1) * Math.max(0, 74 - Math.abs(vx) * 0.5); return `<i style="--x:${Math.round(X)}px;--y:${Math.round(Math.sin(a) * d)}px;--r:${(i * 97) % 360 - 180}deg;--t:${(i % 5) * 0.05}s">${gain[i % gain.length]}</i>`; }).join('');
    el.insertAdjacentHTML('beforeend', `<div class="gd-pop gd-end gx-cofre" data-g="cof-o"><div class="gx-ct2"><h3>${nom || t('Coffre d’arène', 'Arena chest')}</h3><div class="gx-cof"><span class="gx-ray"></span><span class="gx-lum"></span>${uiIm('coffre', 260, 'f')}${uiIm('coffre-ouvert', 260, 'o')}<span class="gx-fly">${fly}</span></div><p class="gx-hint">${t('Touche le coffre pour l’ouvrir', 'Tap the chest to open it')}</p><div class="gx-apres">${gainBox({...r, chest: 0}, 0)}<button class="gd-go" data-g="cof-x">${t('Continuer', 'Continue')}</button></div></div></div>`); sfx('card'); }
  /* il gonfle, tremble de plus en plus fort, puis le couvercle saute */
  function chestOpen() { const c = el && el.querySelector('.gx-cofre'); if (!c || c.dataset.s) return; c.dataset.s = 1; c.classList.add('go'); sfx('doom'); buzz([15, 60, 15, 60, 30]); setTimeout(() => { if (!c.isConnected) return; c.classList.add('ouv'); sfx('win'); buzz([30, 40, 60]); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 950); }
  /* Nourrir : barre du niveau et bouton, dans la fiche d'un familier */
  function feedBox(k) {
    const i = gfInfo(k), f = gfOf(k), have = gfN(f), miss = i.need - i.cur, n = Math.min(have, miss);
    const eat = !i.need ? '' : `<button class="gd-go gd-eat${n ? '' : ' no'}" data-g="feed" data-k="${k}">${gfImg(f, 26)} ${n ? (n === miss ? t('Nourrir', 'Feed') + ' : ' + n : t(`Donner ${n}`, `Give ${n}`)) : t('Il t’en manque', 'You have none left')}<small>${have}</small></button>`;
    return `<div class="gd-feed" style="--f:${GF_FAM[f].c}"><div class="gd-fl"><b>${t('Niv.', 'Lv.')} ${i.lv}</b>${i.need ? `<div class="gd-fbar"><i style="width:${Math.round(100 * i.cur / i.need)}%"></i><span>${i.cur} / ${i.need}</span></div><b class="nx">${t('Niv.', 'Lv.')} ${i.lv + 1}</b>` : `<small>${t('Niveau maximal', 'Max level')}</small>`}</div>${eat}${i.need && n < miss && gfFrom(f) ? `<button class="gd-sec gd-swp" data-g="food" data-f="${f}">${t('Échanger une autre nourriture', 'Trade another food')}</button>` : ''}</div>`;
  }
  /* ---------- Menu (30 déc. 2026, demande du propriétaire : « que ça ressemble vraiment à un jeu ») ----------
     Trois onglets en bas : Familiers, Combat, Héros. Combat = la cour du Refuge, le héros et les cinq familiers debout dedans. La fiche d'un familier est une scène de sa famille
     (assets/garde/scenes/<famille>.webp) avec un socle, des flèches pour passer au suivant et deux onglets. Héros : assets/garde/heros/<classe>.webp (les dix, approuvés). */
  let tab = 'combat', stab = 'pow', choix = null, listY = 0; /* choix : le familier qui attend qu'on dise à qui il prend la place */
  const heroPic = k => `assets/garde/heros/${k}.webp`, scene = f => `assets/garde/scenes/${f}.webp`;
  const shown = () => ['l', 'e', 'r', 'c'].flatMap(R => Garde.KEYS.filter(k => Garde.RAR[k] === R && !hid(k)));
  /* un nom dont un mot est long s'écrit plus petit : il tient sur une carte étroite sans être coupé au milieu */
  const fs = n => { const w = Math.max(...n.split(/[\s-]+/).map(x => x.length)); return w >= 10 ? ' style="--fs:9px;--fv:2.45vw"' : w === 9 ? ' style="--fs:10px;--fv:2.75vw"' : ''; };
  const deckTabs = cur => `<div class="gd-tabs" role="tablist" aria-label="${E(t('Groupes enregistrés', 'Saved parties'))}">${[0, 1, 2].map(i => `<button class="${i === cur ? 'on' : ''}" data-g="deck" data-i="${i}" role="tab" aria-selected="${i === cur}" aria-label="${E(t('Groupe', 'Party') + ' ' + (i + 1))}">${i + 1}</button>`).join('')}</div>`;
  /* Le prochain rival : on voit sa classe, sa façon de jouer et son groupe avant de l'affronter */
  function rivalCard(dr) {
    const sty = rivalSty(dr.w), S = Garde.STYLES[sty], R = RIVAL[sty];
    return `<div class="gd-hs rv"><span class="gd-hp">${face(S.hero)}</span><span class="gd-ht"><small>${t('Ton prochain rival', 'Your next rival')}, ${t('niveau', 'level')} ${dr.lv + 1}</small><b>${E(t(...R.n))}</b><i>${E(t(...R.d))}</i><span class="gd-rf">${S.deck.map(k => `<img src="${plSrc(k)}" alt="${E(nm(k))}" title="${E(nm(k))}" loading="lazy">`).join('')}</span></span></div>`;
  }
  /* Passe de saison (passe-garde.js) : le bouton à droite du héros, puis l'écran des deux pistes */
  function passBtn() { const n = gpasWait(), l = gpasLv(); return `<button class="gm-pass" data-g="pass" aria-label="${E(t('Passe de saison, niveau', 'Season pass, level') + ' ' + l + (n ? ', ' + n + ' ' + t('à prendre', 'to claim') : ''))}"><img src="assets/garde/ui/passe.webp" alt=""><b>${t('Passe', 'Pass')}</b><span>${l}</span>${n ? `<em>${n}</em>` : ''}</button>`; }
  function passShow(top) {
    popClose(); pop = 'pass'; const G = gpasSt(), l = gpasLv(), T0 = (() => { try { return trk(); } catch (e) { return null; } })(), tl = +G.l || 0, end = l >= GPAS_N, into = end ? GPAS_STEP : G.x - l * GPAS_STEP, tst = T0 ? psStep(T0) : 1, tin = !T0 ? 0 : T0.done ? tst : T0.pts - psLv(T0) * tst, d = new Date(), left = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1;
    const head = (ti, sub, lv, a, b, c) => `<div class="gp-h ${c}"><b>${ti}</b><span class="gp-lv">${lv}</span><span class="gp-bar"><i style="width:${Math.round(100 * Math.min(1, a / b))}%"></i><u>${lv >= GPAS_N ? t('Fini', 'Done') : b > 1 ? Math.round(a) + ' / ' + Math.round(b) : t('Dès ta 1re séance', 'From workout one')}</u></span><small>${sub}</small></div>`;
    /* les cadeaux de l'entraînement : une image et un nombre, comme l'autre piste (avant : des phrases) */
    const mot = (h, n, l) => `<span class="gp-r" role="img" aria-label="${E(l)}">${h}<b>${n}</b></span>`, gym = B => (B.k ? mot(keyIc(34), '×' + B.k, psTxt({k: B.k})) : '') + (B.m ? mot(['pickaxe', 'trees', 'leaf'].map((x, j) => `<i class="gp-mt" style="--k:${['#8fa3c4', '#b0713a', '#5fbf4a'][j]}">${icon(x, 15)}</i>`).join(''), '×' + B.m, psTxt({m: B.m})) : '') + (B.g ? mot(goldIc(26), '+' + B.g, psTxt({g: B.g})) : '') + (B.c ? E(psTxt({c: B.c})) : '');
    const rew = R => (R.all ? `<span class="gp-r">${GF_K.map(f => gfImg(f, 22)).join('')}<b>+${R.all}</b></span>` : R.f ? `<span class="gp-r">${gfImg(R.fam, 30)}<b>+${R.f}</b></span>` : '') + (R.g ? `<span class="gp-r">${goldIc(26)}<b>+${R.g}</b></span>` : '');
    const row = n => { const got = G.p.includes(n), can = gpasOpen(n), tg = n <= tl, eg = GPAS_E[n], ec = gpasEggOpen(n), eok = eg && G.t.includes(n), B = PS_R[n];
      return `<div class="gp-row"><button class="gp-c jeu${got ? ' got' : can ? ' can' : ' shut'}" data-g="passg" data-n="${n}" ${can ? '' : 'disabled'} aria-label="${E(t('Niveau', 'Level') + ' ' + n + (got ? ', ' + t('pris', 'claimed') : can ? ', ' + t('à prendre', 'to claim') : ''))}">${rew({...GPAS_R[n], fam: gpasFam(G.m, n)})}${got ? `<s>${icon('check', 15)}</s>` : can ? `<em>${t('Prendre', 'Claim')}</em>` : ''}</button><i class="gp-n${n <= l ? ' j' : ''}${n <= tl ? ' t' : ''}">${n}</i>${eg ? `<button class="gp-c gym${eok ? ' got' : ec ? ' can' : ' shut'}" data-g="passe" data-n="${n}" ${ec ? '' : 'disabled'} style="--r:${RAR[eg].c}"><span class="gp-r"><img src="fam/oeuf.webp" alt=""><b class="gp-o">${t('Œuf', 'Egg')} ${t(...RAR[eg].n).toLowerCase()}</b></span><small class="gp-tx">+ ${E(psTxt(B))}</small>${eok ? `<s>${icon('check', 15)}</s>` : ec ? `<em>${t('Prendre', 'Claim')}</em>` : ''}</button>` : `<div class="gp-c gym${tg ? ' got' : ' shut'}"${n === GPAS_N ? ` style="--bm:url(boss/bc${d.getMonth()}.webp)"` : ''}><span class="gp-tx">${n === GPAS_N ? E(t('Boss du mois', 'Boss of the month')) : gym(B)}</span>${tg ? `<s>${icon('check', 15)}</s>` : ''}</div>`}</div>`; };
    el.insertAdjacentHTML('beforeend', `<div class="gd-pop gp-pop" data-g="pop-x"><div class="gd-sheet gp"><button class="gd-ib gd-px" data-g="pop-x" aria-label="${E(t('Fermer', 'Close'))}">${icon('x', 20)}</button><h3>${t('Passe', 'Pass')} · ${E(d.toLocaleDateString(LOC(), {month: 'long'}))}</h3><p class="gp-left">${left} ${left > 1 ? t('jours restants', 'days left') : t('jour restant', 'day left')}</p>
      <div class="gp-top">${head(t('En jouant', 'By playing'), t(`Victoire ${GPAS_PTS.win}, défaite ${GPAS_PTS.loss}`, `Win ${GPAS_PTS.win}, loss ${GPAS_PTS.loss}`), l, into, GPAS_STEP, 'jeu')}${head(t('En t’entraînant', 'By training'), t('Séances, cardio, quêtes', 'Workouts, cardio, quests'), tl, tin, tst, 'gym')}</div>
      <div class="gp-l">${Array.from({length: GPAS_N}, (_, i) => row(i + 1)).join('')}<p class="gp-note">${t('Les récompenses de l’entraînement arrivent automatiquement ; seuls les œufs se prennent ici.', 'Training rewards arrive on their own; only the eggs are claimed here.')}</p></div></div></div>`);
    const L = el.querySelector('.gp-l'), c = L.querySelector('.can') || L.children[Math.min(GPAS_N - 1, l)]; L.scrollTop = top != null ? top : Math.max(0, c.closest('.gp-row').offsetTop - L.offsetTop - 70);
  }
  /* Essai de la vedette : ce que chacun fait, avant de jouer */
  const VDT = () => ({
    renard: {n: t('Le Follet : la flamme', 'Wisp: the flame'), p: [t('Fusionne à côté du Follet couronné pour remplir sa flamme.', 'Merge next to the crowned Wisp to fill its flame.'), t('Une fois pleine, ta prochaine fusion l’embrase, et il frappe 4 fois plus fort pendant 12 secondes.', 'Once full, your next merge sets it ablaze: 4 times stronger for 12 seconds.')],
      l: [t('La vedette. C’est lui qui frappe.', 'The star. This one does the damage.'), t('Fusionne avec lui pour le monter d’un rang, sans hasard.', 'Merges with it to raise its rank, no luck involved.'), t('Rapporte des Éclats, surtout quand tu le fusionnes.', 'Earns Shards, most of all when merged.'), t('Posé à côté, il le fait frapper plus fort.', 'Placed beside it, makes it hit harder.'), t('Change de place avec lui.', 'Swaps places with it.')]},
    panda: {n: t('Le Renuit : la chaîne', 'Duskfox: the chain'), p: [t('Colle tes Renuits. Plus la chaîne est longue, plus ils frappent fort.', 'Put Duskfoxes side by side: a longer chain hits harder.'), t('À 6, des étoiles tombent sur tout le chemin toutes les 8 secondes.', 'At 6, stars rain on the whole path every 8 seconds.')],
      l: [t('La vedette. Il lui faut des voisins de son espèce.', 'The star. It needs neighbors of its own kind.'), t('Change de place avec un autre pour compléter la chaîne.', 'Swaps places with another to complete the chain.'), t('Fusionne avec un Renuit pour le monter d’un rang, sans hasard.', 'Merges with a Duskfox to raise its rank, no luck involved.'), t('Rapporte des Éclats, surtout quand tu le fusionnes.', 'Earns Shards, most of all when merged.'), t('Tache un monstre, qui subit plus de dégâts.', 'Stains a monster, which takes more damage.')]},
    panthere: {n: t('Le Suiron : le compte juste', 'Sootling: the exact count'), p: [t('Garde exactement 1, 4, 7 ou 10 Suirons. Le compte est bon, ils brillent et leur venin éclabousse.', 'Keep exactly 1, 4, 7 or 10 Sootlings: they glow and their venom splashes.'), t('Un de trop ou un de moins, et ils s’éteignent.', 'One too many or too few, and they go dark.')],
      l: [t('La vedette. Compte-les sans arrêt.', 'The star. Keep counting them.'), t('Mange un Suiron de trop pour retomber sur le compte.', 'Eats an extra Sootling to get back to the right count.'), t('Fusionne avec un Suiron pour le monter d’un rang, sans hasard.', 'Merges with a Sootling to raise its rank, no luck involved.'), t('Rapporte des Éclats, surtout quand tu le fusionnes.', 'Earns Shards, most of all when merged.'), t('Ralentit les monstres le temps de te corriger.', 'Slows monsters while you fix the count.')]}});
  /* Essai des vedettes : on choisit, on lit ce que chacun fait, on joue */
  function essaiShow(k) {
    popClose(); sfx('card'); const V = VDT(); if (!V[k]) k = essai || 'renard'; const D = Garde.VEDETTES[k].deck, v = V[k];
    el.insertAdjacentHTML('beforeend', `<div class="gd-pop gx-pop ge-pop" data-g="pop-x"><div class="gd-sheet gx-sheet"><button class="gd-ib gd-px" data-g="pop-x" aria-label="${E(t('Fermer', 'Close'))}">${icon('x', 20)}</button><h3>${t('Les vedettes', 'The stars')}</h3>
      <div class="ge-t">${Object.keys(V).map(x => `<button data-g="essai" data-k="${x}" class="${x === k ? 'on' : ''}" aria-pressed="${x === k}" aria-label="${E(V[x].n)}" style="--c:${col(x)}"><img src="${plSrc(x)}" alt=""></button>`).join('')}</div><h4 class="ge-n">${E(v.n)}</h4>${v.p.map(x => `<p class="gd-role">${E(x).replace(/(\d+(?:,| ou| or| fois| times| secondes?| seconds?)?)/g, '<b>$1</b>')}</p>`).join('')}
      <div class="ge-l">${D.map((f, i) => `<div${i ? '' : ' class="v"'}><img src="${plSrc(f)}" alt=""><span><b>${E(nm(f))}</b>${E(v.l[i])}</span></div>`).join('')}</div><button class="gd-go" data-g="essai-go" data-k="${k}">${t('Essayer', 'Try it')}</button></div></div>`); pop = 1;
  }
  /* Onglet Combat */
  function combatTab(dr, b) {
    const n = pickSet.length, hk = heroK(), P = [[14.5, 74], [32, 86], [50, 90], [68, 86], [85.5, 74]];
    const fam = (k, i) => `<button class="gm-f" data-g="tree" data-k="${k}" style="left:${P[i][0]}%;top:${P[i][1]}%;--d:${(-i * 0.7).toFixed(1)}s" aria-label="${E(nm(k) + ', ' + t('niveau', 'level') + ' ' + famLvl(k))}"><img src="${famSrc(k, 2)}" alt=""><span>${famLvl(k)}</span></button>`;
    return `<div class="gm-court"><span class="gx-ray"></span><img class="gm-hero${hk ? '' : ' no'}" src="${heroPic(hk || 'g')}" alt="${hk ? E(pclName(hk)) : ''}">${pickSet.map(fam).join('')}${deckTabs(di())}${gfOn() ? passBtn() : ''}</div>
      <div class="gm-low">${rivalCard(dr)}<div class="gm-line">${chestBar(dr.w)}${dr.w + dr.l ? `<span class="gd-rec"><img src="emb/cup.webp" alt="">${dr.w}<u> ${dr.w > 1 ? t('victoires', 'wins') : t('victoire', 'win')}, ${dr.l} ${dr.l > 1 ? t('défaites', 'losses') : t('défaite', 'loss')}</u></span>` : ''}</div>
      ${n === 5 ? `<div class="gd-modes"><button class="gd-go" data-g="duel"><b><img src="emb/swords.webp" alt="">${t('Combattre', 'Battle')}</b><small>${E(rivalNm(rivalSty(dr.w), dr.lv))}</small></button><button class="gd-sec gd-solo" data-g="play"><b><img src="emb/tower.webp" alt="">${t('Défendre seul', 'Defend alone')}</b><small>${b ? t('Record : vague', 'Best: wave') + ' ' + b : t('Sans rival', 'No rival')}</small></button></div>${gfOn() ? `<button class="gm-essai" data-g="essai"><img src="${plSrc('renard')}" alt=""><b>${t('Essai : les vedettes', 'Trial: the stars')}</b></button>` : ''}`
      : `<button class="gd-go no" data-g="tab" data-t="fam">${t('Choisis encore', 'Choose') + ' ' + (5 - n) + ' ' + (5 - n > 1 ? t('familiers', 'more familiars') : t('familier', 'more familiar'))}</button>`}</div>`;
  }
  /* Onglet Familiers : le groupe, le garde-manger, la collection par rareté */
  function famTab() {
    const ru = runes(), n = pickSet.length, bg = k => `--bg:url(${scene(gfOf(k))})`;
    const card = k => { const R = Garde.RAR[k], on = pickSet.includes(k); if (hid(k)) return `<div class="gd-fam lock" style="--r:${RAR[R].c}"><span class="gd-fb"><img class="sil" src="${plSrc(k)}" alt=""><b>???</b></span></div>`;
      if (locked(k)) return `<div class="gd-fam lock seen" style="${bg(k)};--f:${GF_FAM[gfOf(k)].c};--r:${RAR[R].c}"><button class="gd-fb" data-g="tree" data-k="${k}" aria-label="${E(nm(k) + ', ' + t('pas encore éclos', 'not hatched yet'))}"><img src="${plSrc(k)}" alt="" loading="lazy"><b${fs(nm(k))}>${E(nm(k))}</b></button><span class="gx-oeuf" aria-hidden="true"><img src="${eggOf(k)}" alt=""></span></div>`;
      return `<div class="gd-fam${on ? ' on' : ''}" style="${bg(k)};--f:${GF_FAM[gfOf(k)].c};--r:${RAR[R].c}"><button class="gd-fb" data-g="fam" data-k="${k}" aria-expanded="false" aria-label="${E(nm(k) + ', ' + t(...RAR[R].n) + ', ' + t('niveau', 'level') + ' ' + famLvl(k))}">${lvTag(k)}<img src="${plSrc(k)}" alt="" loading="lazy"><b${fs(nm(k))}>${E(nm(k))}</b>${ru[k] ? `<em title="${E(t(...RUNE[ru[k]].n))}">${runeIm(ru[k], 18)}<u>${E(t(...RUNE[ru[k]].n))}</u></em>` : ''}</button></div>`; };
    const slot = i => { const k = pickSet[i]; return k ? `<button class="gd-slot${choix ? ' tremble' : ''}" ${choix ? `data-g="repl" data-k="${choix}" data-o="${k}" aria-label="${E(t(`Remplacer ${nm(k)}`, `Replace ${nm(k)}`))}"` : `data-g="tree" data-k="${k}"`} style="${bg(k)};--f:${GF_FAM[gfOf(k)].c};--r:${RAR[Garde.RAR[k]].c}">${lvTag(k)}<img src="${plSrc(k)}" alt=""><b${fs(nm(k))}>${E(nm(k))}</b></button>` : `<span class="gd-slot no">${icon('plus', 22)}</span>`; };
    return `<div class="gm-deck"><div class="gd-cnt${n === 5 ? ' ok' : ''}"><b>${t('Mon groupe', 'My party')}</b>${deckTabs(di())}<span>${n} ${t('sur', 'of')} 5</span></div><div class="gd-slots">${[0, 1, 2, 3, 4].map(slot).join('')}</div>${larder()}</div>${choix ? choixVue() : ''}
      <div class="gd-list"${choix ? ' hidden' : ''}>${['l', 'e', 'r', 'c'].map(R => { const L = Garde.KEYS.filter(k => Garde.RAR[k] === R); return `<h4 class="gd-rh" style="--r:${RAR[R].c}">${t(...RAR[R].n)}<small>${L.filter(k => !locked(k)).length} ${t('sur', 'of')} ${L.length}</small></h4><div class="gd-grid">${L.map(card).join('')}</div>${R === 'l' && L.some(hid) ? `<p class="gd-note">${t('Les familiers secrets se trouvent ailleurs dans Runelift.', 'Secret familiars are found elsewhere in Runelift.')}</p>` : ''}`; }).join('')}</div>`;
  }
  /* Choisir un familier (demande du propriétaire, 30 déc. 2026) : toucher sa carte ouvre un petit menu dessous ; « Sélectionner » fait trembler le groupe du haut, et on touche celui qu'il remplace. */
  function choixVue() {
    const k = choix, R = RAR[Garde.RAR[k]];
    return `<div class="gm-choix"><h4>${t('Touche celui qu’il remplace', 'Tap the one it replaces')}</h4><div class="gc-v" style="--r:${R.c}"><span class="gx-ray"></span><i class="gc-up" aria-hidden="true">${icon('chevr', 38)}${icon('chevr', 38)}</i><div class="gd-slot gc-c">${lvTag(k)}<img src="${plSrc(k)}" alt=""><b${fs(nm(k))}>${E(nm(k))}</b></div></div><p class="gc-r">${E(t(...ROLE[k]))}.</p><button class="gc-non" data-g="choix-non">${t('Annuler', 'Cancel')}</button></div>`;
  }
  function famMenu(b, garde) {
    const box = b.closest('.gd-fam'), was = box.classList.contains('menu'); famMenuX(); if (was && !garde) return sfx('tick'); const k = b.dataset.k, i = gfInfo(k), f = gfOf(k), miss = i.need - i.cur, on = pickSet.includes(k);
    box.classList.add('menu'); b.setAttribute('aria-expanded', 'true'); if (!garde) sfx('card');
    box.insertAdjacentHTML('beforeend', `<div class="gm-menu">${i.need && gfN(f) >= miss ? `<button class="nour" data-g="feedq" data-k="${k}">${t('Nourrir', 'Feed')}<span>${gfImg(f, 20)} ${miss}</span></button>` : ''}${on ? '' : `<button class="sel" data-g="pick" data-k="${k}">${t('Sélectionner', 'Select')}</button>`}<button data-g="tree" data-k="${k}">${t('Voir sa fiche', 'View card')}</button></div>`);
    /* mesuré sur la carte, pas sur le menu : il est encore en train de s'ouvrir */
    const m = box.querySelector('.gm-menu'), L = el.querySelector('.gd-list'), Q = L.getBoundingClientRect(), r = b.getBoundingClientRect(), c = (r.left + r.right) / 2, w = m.offsetWidth * 1.07 / 2, d = Math.max(0, Q.left + 8 - (c - w)) - Math.max(0, c + w - (Q.right - 8)); if (d) m.style.marginLeft = d / 1.07 + 'px';
    const bas = r.bottom + m.offsetHeight * 1.07 + 22 - Q.bottom; if (bas > 0) { L.classList.add('long'); L.scrollBy({top: bas, behavior: calme || garde ? 'auto' : 'smooth'}); }
  }
  function famMenuX() { const m = el.querySelector('.gd-fam.menu'); if (!m) return; m.classList.remove('menu'); m.querySelector('.gm-menu').remove(); m.querySelector('.gd-fb').setAttribute('aria-expanded', 'false'); }
  function choixGo(k) { listY = (el.querySelector('.gd-list') || {}).scrollTop || 0; popClose(); tab = 'fam'; choix = k; sfx('reroll'); buzz(15); home(); }
  function choixFin() { choix = null; home(); const L = el.querySelector('.gd-list'); if (L) L.scrollTop = listY; }
  /* Le nouveau vole jusqu'à la place, l'ancien retombe vers la collection */
  function choixVole(k, o) {
    const de = el.querySelector('.gc-c'), i = pickSet.indexOf(o), pl = el.querySelectorAll('.gd-slots .gd-slot')[i], A = de && de.getBoundingClientRect(), B = pl && pl.getBoundingClientRect(), n1 = de && de.cloneNode(true), n2 = pl && pl.cloneNode(true);
    pickSet[i] = k; deckSave(); choixFin(); sfx('lock'); buzz(20); const but = el.querySelectorAll('.gd-slots .gd-slot')[i]; if (calme || !n1 || !n2 || !but) return;
    const hote = el.querySelector('.gd-home'), H = hote.getBoundingClientRect(), pose = (n, r) => { n.classList.remove('tremble'); n.classList.add('gc-vol'); n.setAttribute('aria-hidden', 'true'); n.removeAttribute('data-g'); n.style.cssText += `;left:${r.left - H.left}px;top:${r.top - H.top}px;width:${r.width}px;height:${r.height}px`; hote.appendChild(n); };
    pose(n2, B); pose(n1, A); but.style.visibility = 'hidden'; n1.style.setProperty('--r', RAR[Garde.RAR[k]].c);
    n2.animate([{transform: 'none', opacity: 1}, {transform: 'translateY(34px) rotate(9deg) scale(.95)', opacity: 1, offset: 0.35}, {transform: 'translateY(190px) rotate(24deg) scale(.7)', opacity: 0}], {duration: 460, easing: 'ease-in', fill: 'forwards'}).onfinish = () => n2.remove();
    const x = B.left - A.left, y = B.top - A.top, z = B.width / A.width; n1.style.transformOrigin = '0 0';
    n1.animate([{transform: 'none'}, {transform: `translate(${x * 0.5}px, ${y * 0.62}px) scale(${1 + (z - 1) * 0.2}) rotate(${x < 0 ? -7 : 7}deg)`, offset: 0.55}, {transform: `translate(${x}px, ${y}px) scale(${z})`}], {duration: 380, easing: 'cubic-bezier(.3, .1, .3, 1)', fill: 'forwards'}).onfinish = () => { n1.remove(); but.style.visibility = ''; but.classList.add('pose'); };
  }
  function deckSave() { const o = ls(), D = decks(); D[di()] = pickSet.slice(); o.decks = D; o.deck = pickSet.slice(); lsPut(o); }
  /* Onglet Boutique (30 déc. 2026) : l'offre du jour de boutique.js, la même qu'au Couvoir du Refuge */
  function shopTab() {
    const F = bqSt(), g = goldN(), open = bqOpen(), or = n => `${goldIc(17)} ${fmtOr(n)}`;
    const egg = (k, i) => { const R = RAR[bqRar(k)], sold = bqSold(i), p = bqPrice(k), ok = open && !sold && g >= p; return `<button class="gb-e${sold ? ' sold' : ''}" data-g="egg" data-i="${i}" style="--r:${R.c};--bg:url(${scene(gfOf(k))})" ${sold || !open ? 'disabled' : ''} aria-label="${E(nm(k) + ', ' + t(...R.n) + ', ' + (sold ? t('pris', 'taken') : p + ' ' + t('Or', 'Gold')))}"><i>${t(...R.n)}</i><img src="${eggOf(k)}" alt=""><b>${E(nm(k))}</b><span class="gb-p${ok || sold ? '' : ' no'}">${sold ? icon('check', 16) + ' ' + t('Pris', 'Taken') : or(p)}</span></button>`; };
    return `<div class="gb-head"><h2>${t('Boutique du jour', 'Daily shop')}</h2><small>${icon('timer', 15)} ${t('Nouveaux œufs dans', 'New eggs in')} ${bqLeft()}</small></div>
      <div class="gb-in"><div class="gb-l">${F.e.map(egg).join('') || `<p class="gd-note">${t('Tu as déjà tous les familiers.', 'You already have every familiar.')}</p>`}</div>
      ${open ? '' : `<p class="gd-note">${t('Ton premier œuf t’attend au Refuge, dans le Village. Les suivants se prennent ici.', 'Your first egg is waiting at the Refuge, in the Village. You can get the next ones here.')}</p>`}
      ${bqAdOk() ? `<button class="gd-sec gb-ad" data-g="bqad">${icon('repeat', 18)} ${t('Voir une vidéo : nouvelle offre', 'Watch a video: new offer')} <small>${BQ_ADS - F.r}</small></button>` : ''}
      <div class="gb-2"><button class="gb-c gift${F.g ? ' sold' : ''}" data-g="bqgift" ${F.g ? 'disabled' : ''}><img src="assets/garde/ui/coffre-s.webp" alt=""><b>${t('Cadeau du jour', 'Daily gift')}</b><span class="gb-p">${F.g ? icon('check', 16) + ' ' + t('Pris', 'Taken') : t('Ouvrir', 'Open')}</span></button>
      <button class="gb-c${F.fb ? ' sold' : ''}" data-g="bqfood" ${F.fb ? 'disabled' : ''}>${gfImg(F.f[0], 56)}<b>+${F.f[1]} ${E(gfName(F.f[0]))}</b><span class="gb-p${F.fb || g >= F.f[2] ? '' : ' no'}">${F.fb ? icon('check', 16) + ' ' + t('Pris', 'Taken') : or(F.f[2])}</span></button></div>
      <p class="gd-note">${t('Un œuf mystère, moins cher et au hasard, se trouve aussi au Couvoir du Refuge.', 'A mystery egg, cheaper and random, can also be found at the Refuge Hatchery.')}</p></div>`;
  }
  const fmtOr = n => n.toLocaleString(LOC());
  /* Acheter un œuf : on confirme, puis il éclot ici même (deux touchers le craquent) */
  function eggAsk(i) { const F = bqSt(), k = F.e[i], R = RAR[bqRar(k)], p = bqPrice(k), ok = goldN() >= p; popClose();
    el.insertAdjacentHTML('beforeend', `<div class="gd-pop gx-pop gb-pop" data-g="pop-x" style="--r:${R.c}"><div class="gd-sheet gx-sheet"><button class="gd-ib gd-px" data-g="pop-x" aria-label="${E(t('Fermer', 'Close'))}">${icon('x', 20)}</button><h3>${E(nm(k))}</h3><p class="gb-r">${t(...R.n)}, ${E(t(...GF_FAM[gfOf(k)].n))}</p><div class="gb-big" style="background-image:url(${scene(gfOf(k))})"><img src="${famSrc(k, 2)}" alt=""></div><p>${E(t(...ROLE[k]))}.</p>${ok ? `<button class="gd-go" data-g="eggbuy" data-i="${i}">${t('Prendre cet œuf', 'Get this egg')} · ${goldIc(18)} ${fmtOr(p)}</button>` : `<button class="gd-go no" disabled>${t('Il te manque', 'You need')} ${fmtOr(p - goldN())} ${t('Or', 'more Gold')}</button>`}</div></div>`); }
  function eggHatch(k) { popClose(); home(); const R = RAR[bqRar(k)]; el.insertAdjacentHTML('beforeend', `<div class="gd-pop gx-cofre gb-hatch" data-g="hatch" style="--r:${R.c}"><span class="gx-ray"></span><div class="gb-egg"><img class="o" src="${eggOf(k)}" alt=""><img class="f" src="${famSrc(k, 1)}" alt=""></div><h3>${t('Touche l’œuf', 'Tap the egg')}</h3><p></p></div>`); const q = el.querySelector('.gb-hatch'); q._k = k; q._n = 0; }
  function eggTap(q) { const k = q._k; if (q._n > 2) { popClose(); tab = 'fam'; home(); return tree(k); } q._n++; q.classList.remove('t1', 't2'); void q.offsetWidth; if (q._n < 3) { q.classList.add('t' + q._n); sfx('card'); buzz(15); return; } q.classList.add('open'); sfx('levelup'); buzz([20, 40, 60]); q.querySelector('h3').textContent = nm(k); q.querySelector('p').textContent = t(...RAR[bqRar(k)].n) + ' · ' + t('touche pour voir sa fiche', 'tap to see its card'); }
  /* Onglet Héros */
  function heroTab() {
    const hk = heroK(), H = HERO[hk], hp = Math.round((force([]).hw - 1) * 100), g = gearPct(), row = (i, a, b) => `<li>${icon(i, 20)}<span>${a}</span><b>${b}</b></li>`;
    return `<div class="gm-court solo"><span class="gx-ray"></span><img class="gm-hero${hk ? '' : ' no'}" src="${heroPic(hk || 'g')}" alt=""><h2>${hk ? E(pclName(hk)) : t('Sans classe', 'No class yet')}<small>${t('Niveau', 'Level')} ${heroLvl()}</small></h2></div>
      <div class="gm-low gd-hs me"><div class="gm-pow"><span>${heroIc(hk, 28)}</span><div><small>${t('Son pouvoir au combat', 'Its power in battle')}</small><b>${t(...H.n)}</b><p>${t(...H.d)}</p></div></div>
      <ul class="gm-list">${row('timer', t('Pouvoir rechargé plus vite', 'Power recharges faster'), hp + t('\u00a0%', '%'))}${row('swords', t('Équipement porté : dégâts de tous', 'Worn gear: damage for all'), '+' + g + t('\u00a0%', '%'))}</ul>
      ${hk && S.village ? `<button class="gd-sec gm-mais" data-g="maison">${t('Changer d’équipement', 'Change gear')}</button>` : ''}<p class="gd-note">${hk ? t('Ton héros monte de niveau quand tu t’entraînes.', 'Your hero levels up when you work out.') : t('Choisis ta classe dans Runelift pour changer de pouvoir.', 'Pick your class in Runelift to change this power.')}</p></div>`;
  }
  /* Changer d'onglet : l'ancien écran sort d'un côté, le nouveau entre de l'autre, et la barre du bas ne bouge pas (seule la case choisie grandit) */
  function tabGo(d) {
    const old = el.querySelector('.gm-body'), from = [...el.querySelectorAll('.gm-nav button')].map(b => b.classList.contains('on')), ghost = old && d ? old.cloneNode(true) : null, y = old && (old.querySelector('.gd-list') || {}).scrollTop; home(); if (!ghost || calme) return;
    const body = el.querySelector('.gm-body'), H0 = el.querySelector('.gd-home'); ghost.classList.add('gm-sort'); ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true; const R = body.getBoundingClientRect(), Q = H0.getBoundingClientRect(); ghost.style.top = (R.top - Q.top) + 'px'; ghost.style.height = R.height + 'px'; H0.appendChild(ghost); const L = ghost.querySelector('.gd-list'); if (L && y) L.scrollTop = y;
    const o = {duration: 260, easing: 'cubic-bezier(.22, .8, .3, 1)', fill: 'both'}; ghost.animate([{transform: 'none'}, {transform: `translateX(${-d * 100}%)`}], o).onfinish = () => ghost.remove(); body.animate([{transform: `translateX(${d * 100}%)`}, {transform: 'none'}], {...o, fill: 'none'});
  }
  function home() {
    scr = 'home'; stop(); music('calm'); if (!pickSet) pickSet = deck().slice(); const dr = duelRec(), g = (() => { try { return goldN(); } catch (e) { return 0; } })();
    const nav = (k, src, l, dot) => `<button class="${tab === k ? 'on' : ''} n-${k}" data-g="tab" data-t="${k}" role="tab" aria-selected="${tab === k}"><span><img src="${src}" alt=""></span><b>${l}</b>${dot ? `<em aria-label="${E(k === 'shop' ? t('Un cadeau t’attend', 'A gift is waiting') : t('À nourrir', 'Ready to feed'))}">${k === 'shop' ? icon('gift', 11) : dot}</em>` : ''}</button>`, ready = pickSet.filter(k => { const i = gfInfo(k); return i.need && gfN(gfOf(k)) >= i.need - i.cur; }).length;
    el.innerHTML = `<div class="gd-home gm ${tab}"><div class="gd-top"><button class="gd-ib" data-g="close" aria-label="${E(t('Fermer', 'Close'))}">${icon('x', 20)}</button><span class="gm-ti"><b>${t('La Garde du Refuge', 'Guarding the Refuge')}</b><small class="gd-tag">${t('Mode test', 'Test mode')}</small></span><span class="gm-gold">${goldIc(18)} ${fmt(g)}</span></div>
      <div class="gm-body">${tab === 'shop' ? shopTab() : tab === 'fam' ? famTab() : tab === 'hero' ? heroTab() : combatTab(dr, best())}</div>
      <div class="gm-nav" role="tablist">${nav('shop', 'assets/garde/ui/boutique.webp', t('Boutique', 'Shop'), gfOn() && !bqSt().g ? 1 : 0)}${nav('fam', plSrc(pickSet[0] || 'panda'), t('Familiers', 'Familiars'), ready)}${nav('combat', 'emb/swords.webp', t('Combat', 'Battle'))}${nav('hero', heroPic(heroK() || 'g'), t('Héros', 'Hero'))}</div></div>`;
  }
  /* Fiche d'un familier : lui, sur la scène de sa famille ; dessous, « Pouvoir » (sa règle, ses chiffres, le nourrir) ou « Runes » (un palier par ligne, deux Runes au choix).
     live = {i} pendant une partie (appui long sur une carte du bas ; i = son plus haut rang sur le plateau, ou -1) : on lit, on ne change rien, et la partie attend. */
  let liveAt = null, runeV = '';
  /* « Va bien avec » : trois compagnons et ce qu'ils lui apportent (src/js/compagnon/garde-amis.js) */
  function amisBox(k, live) {
    const A = (typeof GardeAmis === 'object' && GardeAmis.L[k] || []).filter(x => !hid(x)); if (!A.length) return '';
    return `<div class="gf-am"><h4>${t('Va bien avec', 'Works well with')}</h4><div>${A.map(x => { const i = `<img src="${plSrc(x)}" alt="" style="--c:${col(x)}"><b>${E(nm(x))}</b><small>${E(t(...GardeAmis.W[x]))}</small>`; return live ? `<span>${i}</span>` : `<button data-g="tree" data-k="${x}">${i}</button>`; }).join('')}</div></div>`;
  }
  /* Nourrir : la nourriture vole vers lui, il la croque ; au niveau suivant, il saute dans une gerbe d'étoiles */
  function feedFx(k, up) {
    const q = el.querySelector('.gd-pop .gm-stage'), a = el.querySelector('.gd-pop .gd-eat, .gd-pop .gd-feed'), one = q && q.querySelector('.gd-one'); if (!one || !a || calme) return;
    const A = a.getBoundingClientRect(), B = one.getBoundingClientRect(), Q = q.getBoundingClientRect(), bx = document.createElement('div'); bx.className = 'gf-up'; bx.setAttribute('aria-hidden', 'true'); q.appendChild(bx);
    const x1 = B.left + B.width / 2 - Q.left, y1 = B.top + B.height * 0.55 - Q.top, T0 = 420;
    for (let i = 0; i < 6; i++) { const m = document.createElement('img'), x0 = A.left + A.width * (0.3 + 0.08 * i) - Q.left, y0 = A.top + 20 - Q.top; m.src = `fam/food/${GF_FAM[gfOf(k)].i}.webp`; bx.appendChild(m);
      m.animate([{transform: `translate(${x0}px, ${y0}px) scale(.6)`, opacity: 0}, {transform: `translate(${(x0 + x1) / 2 + (i % 2 ? 50 : -50)}px, ${(y0 + y1) / 2 - 40}px) scale(1.15) rotate(${i * 40}deg)`, opacity: 1, offset: 0.55}, {transform: `translate(${x1}px, ${y1}px) scale(.3) rotate(${i * 80}deg)`, opacity: 0}], {duration: T0, delay: i * 45, easing: 'ease-in', fill: 'both'}); }
    one.animate([{transform: 'translateX(-50%)'}, {transform: 'translateX(-50%) scale(1.12, .86)', offset: 0.25}, {transform: `translateX(-50%) translateY(${up ? -26 : -6}px) scale(.94, 1.1)`, offset: 0.55}, {transform: 'translateX(-50%) scale(1.06, .95)', offset: 0.8}, {transform: 'translateX(-50%)'}], {duration: up ? 620 : 380, delay: T0 + 120, easing: 'ease-out'});
    if (up) setTimeout(() => { if (!bx.isConnected) return; bx.insertAdjacentHTML('beforeend', `<span class="gf-ec" style="left:${x1}px;top:${y1}px">${Array.from({length: 14}, (_, i) => `<i style="--a:${i * 360 / 14}deg;--l:${i % 2 ? 118 : 84}px">${icon('star', i % 2 ? 20 : 14)}</i>`).join('')}</span><b class="gf-nv">${t('Niveau', 'Level')} ${famLvl(k)}!</b>`); const e = el.querySelector('.gd-pop .gd-stats span b'); if (e) e.animate([{transform: 'scale(1)'}, {transform: 'scale(1.4)', color: '#22a62a'}, {transform: 'scale(1)'}], {duration: 520, easing: 'ease-out'}); buzz([20, 30, 40]); }, T0 + 260);
    setTimeout(() => bx.remove(), up ? 2300 : 1100);
  }
  function tree(k, live) {
    liveAt = live || null; const old = el.querySelector('.gd-pop'); if (old) old.remove();
    const ru = live ? st.ru : runes(), cur = ru[k], R = Garde.RUNES[k], F = Garde.FAM[k], rar = RAR[Garde.RAR[k]], kd = KINDS[k], u = live ? st.grid[live.i] : null, num = x => t(String(x).replace('.', ','), String(x)), fam = gfOf(k), lk = locked(k), on = (pickSet || []).includes(k);
    const nb = x => E(x).replace(/(\d+(?:[.,]\d+)?(?:\s?%| secondes?| seconds?)?)/g, '<b>$1</b>');
    /* l'arbre : chaque étage [niveau, Rune a, Rune b] ; chosen = Runes en place ; seen = celle dont on lit l'effet */
    const lvK = lk ? 0 : famLvl(k), tr = live ? null : treeOf(k), ids = [[R[0], R[1]], [k + '5a', k + '5b'], [k + '10a', k + '10b']], fin = k + '15';
    const has = r => live ? (cur === r || Garde.on(st, r)) : cur === r || r === k + '5' + tr[0] || r === k + '10' + tr[1] || (r === fin && tr[2] === '1');
    const shut = n => !live && lvK < TLV[n], all = ids.flat().concat(fin), seen = runeV && all.includes(runeV) ? runeV : cur || R[0], at = seen === fin ? 3 : ids.findIndex(x => x.includes(seen)), S1 = runeTx(seen);
    const node = (r, n) => `<button class="gt-n${has(r) ? ' on' : ''}${shut(n) || (live && !has(r)) ? ' shut' : ''}${seen === r ? ' see' : ''}" data-g="rune" data-k="${k}" data-r="${r}" aria-pressed="${has(r)}"><span>${runeIm(r, 48)}${shut(n) ? icon('lock', 12) : ''}</span><em>${t(...runeTx(r).n)}</em></button>`;
    const row = (x, n) => `<div class="gt-r${has(x[0]) ? ' ga' : has(x[1]) ? ' dr' : ''}${shut(n) ? ' shut' : ''}">${node(x[0], n)}<u>${TLV[n]}</u>${node(x[1], n)}</div>`;
    const treeH = `<p class="gt-d"><b>${E(t(...S1.n))}</b> ${shut(at) ? `<i>${t('au niveau', 'at level')} ${TLV[at]}</i>` : ''}<span>${nb(t(...S1.d))}</span></p><div class="gt">${ids.map(row).join('')}<div class="gt-f${shut(3) ? ' shut' : ''}">${node(fin, 3)}<u>${TLV[3]}</u></div></div>`;
    const tx = u ? ruleTx(u, live.i) : '', L = shown(), i = L.indexOf(k), go = d => L[(i + d + L.length) % L.length], arrow = (d, ic0, l) => `<button class="gm-ar ${d < 0 ? 'l' : 'r'}" data-g="tree" data-k="${go(d)}" aria-label="${E(l + ' : ' + nm(go(d)))}">${icon(ic0, 26)}</button>`;
    pop = k;
    /* dégâts : ceux du moment, puis ce que le prochain niveau ajoute */
    const dg = F.d * (u ? (st.pw[k] || 1) : famMul(k)) * PW0, up = !live && !lk && gfInfo(k).need ? Math.round(F.d * PW0 * LV_PC / 100 * (1 + gearPct() / 100)) : 0;
    el.insertAdjacentHTML('beforeend', `<div class="gd-pop gm-pop${old ? ' re' : ''}" data-g="pop-x"><div class="gd-sheet gm-sheet gf" style="--c:${col(k)};--r:${rar.c};--f:${GF_FAM[fam].c}"><i class="gf-dec" style="background-image:url(${scene(fam)})"></i>
      <div class="gm-stage"><button class="gd-ib gd-px" data-g="pop-x" aria-label="${E(t('Fermer', 'Close'))}">${icon('x', 20)}</button>
        <h3>${E(nm(k))}</h3><p class="gd-chips"><span class="r">${t(...rar.n)}</span><span class="f">${t(...GF_FAM[fam].n)}</span><span>${t(...ROLES[kd[0]])}</span>${u ? `<span>${t('Rang', 'Rank')} ${u.rk}</span><span>${t('Niveau', 'Level')} ${Garde.lvOf(st, k)}</span>` : ''}</p>
        <div class="gd-one${lk ? ' lk' : ''}"><canvas width="384" height="384" data-s="2"></canvas><img src="${famSrc(k, 2)}" alt=""></div>
        ${live ? '' : arrow(-1, 'chevl', t('Précédent', 'Previous')) + arrow(1, 'chevr', t('Suivant', 'Next'))}</div>
      <div class="gf-bas"><div class="gm-tabs" role="tablist"><button class="${stab === 'pow' ? 'on' : ''}" data-g="stab" data-t="pow" data-k="${k}" role="tab" aria-selected="${stab === 'pow'}">${t('Pouvoir', 'Power')}</button><button class="${stab === 'rune' ? 'on' : ''}" data-g="stab" data-t="rune" data-k="${k}" role="tab" aria-selected="${stab === 'rune'}">${t('Runes', 'Runes')}${!live && !lk && runeWait(k) ? `<sup aria-label="${E(t('Une Rune à choisir', 'A Rune to choose'))}"></sup>` : ''}</button></div>
      <div class="gm-in"><div class="gf-p"${stab === 'pow' ? '' : ' inert aria-hidden="true"'}>
        <p class="gd-role">${nb((x => /[.!?…]$/.test(x) ? x : x + '.')(t(...ROLE[k])))}</p>${tx ? `<p class="gd-now">${t('En ce moment', 'Right now')} : <b>${E(tx)}</b></p>` : ''}
        <div class="gd-stats"><span>${uiIm('degats', 44)}<small>${t('Dégâts', 'Damage')}</small><b>${fmt(dg)}${up ? ` <em>+${fmt(up)}</em>` : ''}</b></span><span>${uiIm('cadence', 44)}<small>${t('Cadence', 'Rate')}</small><b>${num(F.i)} s</b></span><span>${uiIm('vise', 44)}<small>${t('Vise', 'Targets')}</small><b>${t(...AIMS[kd[1]])}</b></span></div>
        <p class="gd-up1"><small>${t('En partie :', 'In a game:')}</small> <b>${E(upg(k))}</b></p>${amisBox(k, live)}</div>
      <div class="gf-p"${stab === 'rune' ? '' : ' inert aria-hidden="true"'}>${treeH}</div>
      ${live ? '' : `<div class="gf-act">${lk ? `<div class="gd-feed lock">${icon('lock', 18)} ${t('Pas encore éclos. Son œuf passe dans la Boutique du jour, et l’œuf mystère du Couvoir peut le donner.', 'Not hatched yet. Its egg shows up in the Daily shop, and the Hatchery’s mystery egg may hold it.')}</div>` : feedBox(k)}
        ${scr === 'home' && !lk ? `<button class="gd-add${on ? ' out' : ''}" data-g="pick" data-k="${k}">${on ? icon('check', 18) + ' ' : ''}${on ? t('Dans le groupe', 'In your party') : t('Prendre dans le groupe', 'Add to party')}</button>` : ''}</div>`}</div></div></div>`);
    try { const bx = el.querySelector('.gd-pop .gd-one'), c = bx.querySelector('canvas'), s = +c.dataset.s, sh = new Image(); sh.src = famSrc(k, s, 'c'); FamMove.live(c, def(k).p, s, bx.querySelector('img'), sh, () => bx.classList.add('mv')); } catch (e) {}   /* il bouge ; le toucher le fait attaquer */
  }
  /* redessine l'accueil sans perdre la position de la liste ni la fiche ouverte */
  function keepList(fn) { const p = el.querySelector('.gd-pop'), sc = (el.querySelector('.gd-list') || {}).scrollTop || 0; fn(); const L = el.querySelector('.gd-list'); if (L) L.scrollTop = sc; if (p) el.appendChild(p); }
  function popClose() { const p = el && el.querySelector('.gd-pop'); if (p) p.remove(); pop = null; }

  /* ---------- Habillage du combat (30 déc. 2026 ; ce qu'on voyait dans une partie du jeu modèle et qui nous manquait) ---------- */
  const heroNm = k => { try { if (k) return pclName(k); } catch (e) {} return t('Sans classe', 'No class yet'); };
  /* tête du héros, déjà recadrée (assets/garde/heros/tete) : elle remplit son cadre et rien ne dépasse ni n'est coupé de travers */
  const face = k => k ? `<img src="assets/garde/heros/tete/${k}.webp" alt="">` : heroIc(k, 26);
  const meNm = () => String((S.settings && S.settings.name) || '').trim().slice(0, 18) || t('Toi', 'You');
  /* Un camp : héros, nom, cinq familiers avec leur niveau. Sert à l'affiche du début, à la fin et à la fiche du rival. */
  const camp = (side, hero, name, sub, D, lv) => `<div class="gx-camp ${side}"><span class="gx-por">${face(hero)}</span><span class="gx-ct"><small>${E(sub)}</small><b>${E(name)}</b><span class="gx-ck">${D.map(k => `<i><img src="${plSrc(k)}" alt="${E(nm(k))}">${lv ? `<u>${lv(k)}</u>` : ''}</i>`).join('')}</span></span></div>`;
  const campMe = lv => camp('me', st.hero, meNm(), heroNm(st.hero), st.deck, lv), campRv = lv => camp('rv', rival.hero, t(...RIVAL[rival.sty].n), heroNm(rival.hero) + ', ' + t('niveau', 'level') + ' ' + (rival.lv + 1), rival.deck, lv);
  /* L'affiche « contre » : la partie attend qu'elle parte (2,4 s, ou un toucher) */
  let vsT = 0, emoT = [], emoAt = 0, rvEmoAt = 0;
  /* une moitié d'écran par camp : le héros en grand, son nom, son groupe, et la ruse du rival */
  const vsMoitie = (side, hero, name, sub, D, lv, ruse) => `<section class="gv ${side}"><i class="gv-r"></i><img class="gv-h" src="assets/garde/heros/${hero || 'g'}.webp" alt=""><div class="gv-t"><small>${E(sub)}</small><b>${E(name)}</b>${ruse ? `<p>${E(ruse)}</p>` : ''}<span class="gx-ck">${D.map(k => `<i style="--c:${col(k)}"><img src="${plSrc(k)}" alt="${E(nm(k))}">${lv ? `<u>${lv(k)}</u>` : ''}</i>`).join('')}</span></div></section>`;
  function vsShow() { const reste = matchMedia('(prefers-reduced-motion: reduce)').matches; el.insertAdjacentHTML('beforeend', `<div class="gx-vs${reste ? ' calm' : ''}" data-g="vs-x" role="button" aria-label="${E(t('Commencer', 'Start'))}">${vsMoitie('rv', rival.hero, t(...RIVAL[rival.sty].n), heroNm(rival.hero) + ', ' + t('niveau', 'level') + ' ' + (rival.lv + 1), rival.deck, null, t(...RIVAL[rival.sty].d))}<span class="gx-ec"><b>${t('CONTRE', 'VERSUS')}</b><small>${E(t(...mapOf().n))}</small></span>${vsMoitie('me', st.hero, meNm(), heroNm(st.hero), st.deck, famLvl)}</div>`); vsT = setTimeout(vsHide, 2900); sfx('slam'); }
  function vsHide() { clearTimeout(vsT); vsT = 0; const v = el && el.querySelector('.gx-vs'); if (!v || v.classList.contains('out')) return; v.classList.add('out'); setTimeout(() => v.remove(), 260); }
  /* Seul : une pause. En duel : ni pause ni vitesse (règle du propriétaire, 30 déc. 2026 : « on se bat contre quelqu'un ») ; un drapeau pour abandonner, et la partie continue derrière. */
  function pauseShow() { popClose(); pop = 'pause'; sfx('card'); el.insertAdjacentHTML('beforeend', `<div class="gd-pop gx-pop" data-g="pop-x"><div class="gd-sheet gx-sheet"><h3>${t('Pause', 'Paused')}</h3><p class="gd-role">${t('Si tu quittes, cette partie ne compte pas.', 'If you leave, this game won’t count.')}</p><button class="gd-go" data-g="resume">${icon('play', 20)} ${t('Continuer', 'Continue')}</button><button class="gd-sec" data-g="quit">${t('Quitter la partie', 'Leave the game')}</button></div></div>`); }
  function giveShow() { popClose(); pop = 'give'; sfx('card'); el.insertAdjacentHTML('beforeend', `<div class="gd-pop gx-pop" data-g="pop-x"><div class="gd-sheet gx-sheet"><h3>${t('Abandonner?', 'Give up?')}</h3><p class="gd-role">${t('Ton rival gagne ce duel. Le combat continue pendant que tu choisis.', 'Your rival wins this duel. The fight goes on while you decide.')}</p><button class="gd-go" data-g="resume">${t('Continuer le combat', 'Keep fighting')}</button><button class="gd-sec" data-g="give">${t('Abandonner', 'Give up')}</button></div></div>`); }
  /* La fiche du rival : son héros et son pouvoir, ses familiers, leur règle et leur Rune */
  function rivalShow() { popClose(); pop = 'rival'; sfx('card'); const H0 = HERO[rival.hero] || HERO[''], B = duel.b;
    el.insertAdjacentHTML('beforeend', `<div class="gd-pop gx-pop" data-g="pop-x"><div class="gd-sheet gx-sheet"><button class="gd-ib gd-px" data-g="pop-x" aria-label="${E(t('Fermer', 'Close'))}">${icon('x', 20)}</button>${campRv(k => Garde.lvOf(B, k))}
      <p class="gx-hp"><b>${E(t(...H0.n))}</b>${E(t(...H0.d))}</p>${rival.deck.map(k => { const r = B.ru[k]; return `<div class="gx-fl" style="--c:${col(k)}"><img src="${plSrc(k)}" alt=""><span><b>${E(nm(k))}</b><small>${E(t(...ROLE[k]))}</small>${[r].concat(GardeArbres.IDS.map(x => k + x).filter(x => Garde.on(B, x))).filter(Boolean).map(x => `<em>${runeIm(x, 18)} ${E(t(...runeTx(x).n))}</em>`).join(' ')}</span></div>`; }).join('')}</div></div>`); }
  /* Émotes : six images et quatre mots. Le rival répond, pas toujours ; on peut le faire taire. */
  const EMO = {pouce: ['Bien joué', 'Nice one'], rire: ['Mort de rire', 'Laughing'], coeur: ['J’adore', 'Love it'], surpris: ['Oh non', 'Oh no'], pleure: ['Snif', 'Sniff'], fache: ['Grrr', 'Grr']}, EMK = Object.keys(EMO), emoIm = k => `<img src="${GA}emotes/${k}.webp" alt="${E(t(...EMO[k]))}">`;
  const MOTS = [['Bonne chance!', 'Good luck!'], ['Belle partie!', 'Good game!'], ['Merci!', 'Thanks!'], ['Oups…', 'Oops…']];
  function emoPanel() { const o = el.querySelector('.gx-emo'); if (o) { o.remove(); return; } const mute = !!ls().mute; el.insertAdjacentHTML('beforeend', `<div class="gx-emo" role="dialog" aria-label="${E(t('Émotes', 'Emotes'))}"><div class="gx-eg">${EMK.map(k => `<button data-g="emo" data-e="${k}">${emoIm(k)}</button>`).join('')}</div><div class="gx-em">${MOTS.map((m, i) => `<button data-g="emo" data-m="${i}">${t(...m)}</button>`).join('')}</div><button class="gx-mu" data-g="mute" aria-pressed="${mute}">${mute ? t('Montrer les émotes du rival', 'Show the rival’s emotes') : t('Cacher les émotes du rival', 'Hide the rival’s emotes')}</button></div>`); sfx('card'); }
  function emoSay(side, k, m) { if (!el || !duel || scr === 'home' || (side === 'rv' && ls().mute)) return; el.querySelectorAll('.gx-bub.' + side).forEach(x => x.remove()); el.insertAdjacentHTML('beforeend', `<div class="gx-bub ${side}">${k ? emoIm(k) : `<b>${t(...MOTS[m])}</b>`}</div>`); const b = el.lastElementChild; emoT.push(setTimeout(() => b.remove(), 2400)); sfx('pop'); }
  /* Le rival parle au plus toutes les 9 secondes ; p = la chance qu'il le fasse */
  function rvEmo(L, p, wait) { const n = performance.now(); if (!duel || n - rvEmoAt < 9000 || Math.random() > p) return; rvEmoAt = n; const x = pick(L); emoT.push(setTimeout(() => typeof x === 'number' ? emoSay('rv', '', x) : emoSay('rv', x), wait || 700)); }
  function emoClear() { emoT.forEach(clearTimeout); emoT = []; clearTimeout(vsT); vsT = 0; emoAt = 0; rvEmoAt = 0; }

  /* ---------- Partie ---------- */
  /* Essai « une vedette et quatre aides » (31 déc. 2026) : un groupe tout fait, sans récompense et sans effet sur le classement */
let essai = '';
  function play(vs, ess) {
    essai = ess && Garde.VEDETTES[ess] ? ess : ''; const G5 = essai ? Garde.VEDETTES[essai].deck : pickSet || deck();
    if (!Garde.okDeck(G5)) return; cancelAnimationFrame(raf); scr = 'play'; popClose(); emoClear();
    const seed = (Date.now() % 2147483647) || 1, me = {runes: essai ? {} : runes(), tree: essai ? {} : trees(G5), deck: G5, hero: heroK(), star: essai, ...force(G5)};
    if (vs) { const R0 = duelRec(), lv = R0.lv; rival = {...Garde.rivalOf(rivalSty(R0.w), lv, seed), lv}; duel = Garde.duel({seed, level: lv, me, bot: rival}); st = duel.a; } else { duel = null; rival = null; st = Garde.start({seed, ...me}); }
    geoB = null; slowmo = 0; white = 0; morts = []; sayT = 0; music('fight');
    parts = []; shots = []; texts = []; bub = null; banner = null; fin = null; clearTimeout(finT); fus = {}; fusL = []; dalV = null; forts = []; shake = 0; redFlash = 0; drag = null; sel = -1; hud = {}; seen = {}; acc = 0; speed = 1; tm = 0; tipK = ''; tipT = 0.8; tipFor = 0; tipPair = null;
    mapI = (() => { const R = duelRec(); return (R.w + R.l) % GardeMap.LIST.length; })(); pathT = 0;
    el.innerHTML = `<canvas class="gw-back" aria-hidden="true"></canvas><div class="gw-vie" aria-hidden="true">${GardeMap.life(mapOf())}</div><canvas class="gd-cv"></canvas>
      <div class="gd-top gw-top${duel ? ' vs' : ''}">${duel ? `<button class="gw-flag" data-g="give0" aria-label="${E(t('Abandonner', 'Give up'))}">${icon('flag', 18)}</button><button class="gd-rv" data-g="rival" aria-label="${E(t('Voir le groupe du rival', 'See the rival’s party'))}"><span class="gx-rd">${rival.deck.map(k => `<i style="--c:${col(k)}"><img src="${plSrc(k)}" alt=""><u>1</u></i>`).join('')}</span><span class="gd-ra"><span>${face(rival.hero)}</span><b>${E(t(...RIVAL[rival.sty].n))}</b></span></button>`
        : `<button class="gw-flag" data-g="pause" aria-label="${E(t('Pause', 'Pause'))}">${icon('pause', 18)}</button><b class="gd-wave"></b><span class="gd-hearts"></span><button class="gd-spd" data-g="speed" aria-label="${E(t('Vitesse', 'Speed'))}">×1</button>`}</div>
      ${duel ? `<div class="gw-mid"><span class="gd-hearts me" aria-label="${E(t('Tes vies', 'Your lives'))}"></span><span class="gd-hearts rv" aria-label="${E(t('Vies du rival', 'Rival’s lives'))}"></span></div>` : ''}
      <div class="gw-act"><span class="gd-sh">${uiIm('eclat', 30)}<b></b></span><button class="gd-inv" data-g="spawn">${uiIm('invoquer', 56, 'gw-em')}<span>${t('Invoquer', 'Summon')}</span><b></b></button>${duel ? `<button class="gx-eb" data-g="emo-p" aria-label="${E(t('Émotes', 'Emotes'))}"><i></i><i></i><i></i></button>` : ''}</div>
      <div class="gd-bar gw-bar"><div class="gd-deck">${st.deck.map(k => `<button class="gd-up" data-g="up" data-k="${k}" style="--c:${col(k)}" aria-label="${E(t('Renforcer', 'Power up') + ' ' + nm(k))}"><img src="${plSrc(k)}" alt=""><i></i><b></b></button>`).join('')}</div><button class="gd-hb" data-g="hero" aria-label="${E(t(...HERO[st.hero].n))}"><span>${face(st.hero)}</span><em></em></button></div>`;
    cv = el.querySelector('.gd-cv'); cx = cv.getContext('2d'); recu = 0;
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { clearTimeout(holdT); drag = null; });
    st.deck.concat(duel ? duel.b.deck : []).forEach(k => img(plSrc(k)));
    Garde.BOSSES.forEach(k => { img(GardeMap.boss(k)); img(GardeMap.foe({type: 'b', pow: k})); }); ['n', 'f', 'e', 'x', 'p'].forEach(k => img(GardeMap.foe({type: k}))); img('assets/garde/boss/reflet-2.webp'); shotsB = []; cut0 = null; bt = {a: 0, b: 0}; refAt = 0;
    /* la barre du bas change de hauteur quand ses images arrivent : le canevas suit */
    if (ro) ro.disconnect(); if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(() => { if (cv && Math.abs(cv.getBoundingClientRect().height - H) > 1) fit(); }); ro.observe(cv); }
    if (duel) { EMK.forEach(k => img(GA + 'emotes/' + k + '.webp')); vsShow(); rvEmo([0, 'pouce'], 0.5, 3600); }
    fit(); last = t00 = performance.now(); lagN = 0; raf = requestAnimationFrame(loop);
  }
  function stop() { emoClear(); cancelAnimationFrame(raf); raf = 0; st = null; duel = null; geoB = null; cv = null; if (ro) { ro.disconnect(); ro = null; } }
  function fit() {
    if (!cv) return; const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, qual); if (r.width < 10 || r.height < 10) return;
    W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0);
    /* la map peinte couvre tout l'écran ; les deux plateaux ont la même taille (garde-map.js). hd, bas : ce que les bandeaux cachent */
    const B = s => { const q = el.querySelector(s); return q ? q.getBoundingClientRect() : null; }, tp = B('.gw-top'), bb = B('.gw-bar'), hd = tp ? tp.bottom - r.top : 0, bas = bb ? r.bottom - bb.top : 0, L = GardeMap.layout(W, H, hd, bas, !duel);
    L.a.d = d; geo = L.a; geoB = L.b; mapL = L; geo.bar = Math.min(BAR, Math.max(30, 74 * L.k)); geo.barY = Math.round(L.mid - geo.bar / 2);
    { const m = el.querySelector('.gw-mid'); if (m) m.style.top = Math.round(L.mid) + 'px'; const ac = el.querySelector('.gw-act'); if (ac) ac.style.bottom = Math.round(bas) + 'px'; }
    { const v = el.querySelector('.gw-vie'); if (v) { v.style.cssText = `left:${L.ox}px;top:${L.oy}px;width:${756 * L.k}px;height:${1344 * L.k}px`; v.classList.toggle('lent', qual < 1.5); v.classList.toggle('seul', !duel); } }
    paintBack();
  }
  /* Finesse du dessin : 2 au départ ; si la partie saccade (plus de 24 ms par image pendant 2 secondes), elle baisse d'un cran et reste basse pour les parties suivantes */
  let qual = 2, lagN = 0; const QUAL = [2, 1.5, 1.15];
  function lagWatch(ms) { if (ms > 24 && ms < 200) lagN += ms; else lagN = Math.max(0, lagN - ms * 1.5); if (lagN < 2000) return; lagN = 0; const i = QUAL.indexOf(qual); if (i < QUAL.length - 1 && cv) { qual = QUAL[i + 1]; fit(); } else if (i === QUAL.length - 1) GardeGL.stop(); }
  let t00 = 0, mapI = 0, mapL = null, shotsB = [], cut0 = null, pathT = 0; const mapOf = () => GardeMap.LIST[mapI % GardeMap.LIST.length];
  const slotXY = i => ({x: geo.bx + (i % 5 + 0.5) * geo.cell, y: geo.by + (Math.floor(i / 5) + 0.5) * geo.ch});
  function slotAt(x, y) { const c = Math.floor((x - geo.bx) / geo.cell), r = Math.floor((y - geo.by) / geo.ch); return c >= 0 && c < 5 && r >= 0 && r < 3 ? r * 5 + c : -1; }
  function pathAt(p) { return GardeMap.at(geo, p); }
  /* un monstre ordinaire marche un peu à gauche ou à droite du milieu : en file indienne, ils avaient l'air copiés-collés (31 déc. 2026) */
  /* trois files côte à côte, avec un écart dans chaque file : un gros groupe se compte au lieu de faire un tas. Dessin seulement, le moteur garde f.p */
  function files(L) { const last = [9, 9, 9]; for (const f of L.filter(f => f.type !== 'b' && f.type !== 'p').sort((a, b) => b.p - a.p)) { if (f._f == null) f._f = f.id % 3; const gros2 = f.type === 'e', e = gros2 ? 0.05 : 0.034; let v = f._f; if (f._dp == null) { for (const j of [0, 1, 2]) if (last[j] - f.p > last[v] - f.p) v = j; f._f = v; } const but = Math.max(f.p - 0.07, Math.min(f.p, last[v] - e)); f._dp = f._dp == null ? but : f._dp + Math.max(-0.01, Math.min(0.01, but - f._dp)); if (Math.abs(f._dp - f.p) > 0.12) f._dp = f.p; last[v] = f._dp; } }
  function foeAt(f) { const a = pathAt(f._dp != null && f.type !== 'b' && f.type !== 'p' ? Math.max(0, f._dp) : f.p); if (f.type === 'b' || f.type === 'p') { const m = GardeMap.size(f) * geo.k * 0.4; return {...a, x: Math.max(m, Math.min(W - m, a.x))}; }   /* un boss entre tout entier dans l'écran */ const b = pathAt(Math.min(1, Math.max(0, f._dp == null ? f.p : f._dp) + 0.006)), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, o = (((f._f == null ? f.id % 3 : f._f) - 1) * 0.27 + ((f.id * 37) % 17 - 8) / 8 * 0.03) * geo.pw; return {...a, x: a.x - dy / l * o, y: a.y + dx / l * o}; }

  const GA = 'assets/garde/';
  /* Décor peint une fois par taille d'écran */
  function paintBack() {
    const m = mapOf(), src = GardeMap.src(m), im = img(src); back = el.querySelector('.gw-back'); if (!back) return; const d = Math.min(window.devicePixelRatio || 1, 2); back.width = Math.round(W * d); back.height = Math.round(H * d); const b = back.getContext('2d', {alpha: false}); b.setTransform(d, 0, 0, d, 0, 0); b.imageSmoothingQuality = 'high';
    GardeMap.paint(b, im, mapL, W, H, m, !duel); if (!im) imgs[src].addEventListener('load', () => { if (cv && geo) paintBack(); }, {once: true});
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  /* ---------- Effets ---------- */
  function burst(x, y, c, n, sp, z) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (0.4 + Math.random() * 0.8); parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.2, l: 0.35 + Math.random() * 0.35, m: 0.7, z: (z || 3) * (0.6 + Math.random() * 0.8), c, g: 160}); } }
  /* petits nuages blancs au ras du sol */
  function poussiere(x, y, c, n) { for (let j = 0; j < n; j++) { const a = j / n * 6.283, d = c * 0.36; parts.push({puf: 1, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.45, r: c * (0.12 + Math.random() * 0.07), l: 0.4, m: 0.4}); } }
  const ringFx = (x, y, r, c, w) => parts.push({[geo && r > geo.cell * 1.5 ? 'cer' : 'ring']: 1, x, y, r, c, w: w || 3, l: 0.4, m: 0.4});
  const float = (s, x, y, c, z) => { if (texts.length < 46) texts.push({s, x: x + (Math.random() - 0.5) * 10, y, c, z, l: 0.75, m: 0.75}); };
  let sayT = 0;   /* en duel, une parole toutes les 14 secondes au plus, jamais à l'arrivée d'un boss : elle couvrait le bas de l'écran au pire moment */
  function say(i, kind) { if (bub && bub.l > 0.6) return; if (duel && (kind === 'boss' || performance.now() - sayT < 14000)) return; sayT = performance.now(); const u = st.grid[i]; if (!u) return; const L = pick(SAY[kind]); bub = {i, s: t(L[0], L[1]), l: duel ? 1.4 : 2.2, c: col(u.k)}; sfx('talk'); }
  function anyUnit() { const a = st.grid.map((u, i) => u && !(u.sleep > 0) ? i : -1).filter(i => i >= 0); return a.length ? pick(a) : -1; }
  /* Pouvoir d'un héros : son portrait traverse son côté de l'écran, avec le nom du pouvoir ; la partie continue */
  function cutShow(h, rv) { if (!el || !geo) return; const g = rv && geoB ? geoB : geo; el.querySelectorAll('.gw-cut').forEach(x => x.remove()); el.insertAdjacentHTML('beforeend', `<div class="gw-cut${rv ? ' rv' : ''}" style="top:${Math.round(rv && geoB ? g.by - g.cell * 1.1 : g.by + g.bh + g.cell * 0.85)}px"><span>${face(h)}</span><b>${E(t(...HERO[h].n))}</b></div>`); const c = el.lastElementChild; emoT.push(setTimeout(() => c.remove(), 1100)); }
  const eggOf = k => famSrc(k, 1).replace(/-1(\.webp)/, '-oeuf$1');
  const calme = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
  const g0b = () => geoB.cell * 0.2;
  /* Un monstre battu par le moteur reste à l'écran jusqu'à ce que le coup qui l'a battu arrive (ghosts), puis il tombe (30 déc. 2026 : « on dirait que les ennemis disparaissent »).
     vus : les monstres du dernier dessin, par camp ; e = l'événement « kill », rejoué au moment où le coup arrive */
  /* fusions en cours, les miennes et celles du rival (garde-fusion.js) */
  let fusL = []; const fusAdd = (e, m) => { const now = performance.now(), key = (m ? 'b' : 'a') + e.b, main = !m && now - fus[key] < 120; fus[key] = now; if (calme) return; fusL = fusL.filter(x => !(x.m === m && x.b === e.b)); { const G0 = m ? duel && duel.b : st; fusL.push({a: e.a, b: e.b, k: e.k, rk: e.rk, m, t: now, vol: !main, v: G0 && G0.hold ? Garde.around(e.b).filter(j => G0.grid[j]) : []}); } };
  /* Pouvoir du héros : une onde part de son bouton, puis balaie tout le chemin (31 déc. 2026 : « rien ne marque l'écran » quand on le lance) */
  let onde = null; const HON = {g: '#ff8a3c', r: '#7de08a', m: '#b07aff', s: '#8fe3ff', gm: '#ff6ab8', gs: '#ffe06a', gr: '#ff5a5a', mr: '#7a6aff', rs: '#5ff0c0', ms: '#4fc3ff'};
  function ondeDraw(now) { if (!onde) return; const q = (now - onde.t) / 1000, g = geo; if (q > 1) { onde = null; return; } const x0 = W - 46, y0 = H - 46, cer = (x, y, r, w, a) => { if (r <= 0 || a <= 0) return; cx.globalAlpha = a; cx.strokeStyle = '#17112e'; cx.lineWidth = w + 5; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.stroke(); cx.strokeStyle = onde.c; cx.lineWidth = w; cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = w * 0.35; cx.stroke(); };
    cx.save(); if (q < 0.45) { const k = q / 0.45, e = 1 - Math.pow(1 - k, 2); cer(x0, y0, W * 1.15 * e, 16 * (1 - k) + 2, 1 - k); cer(x0, y0, W * 0.8 * e, 9 * (1 - k) + 1, (1 - k) * 0.8); }
    if (q > 0.12) GardeMoments.lame(cx, pathAt, (q - 0.12) / 0.88, g.cell, onde.c); cx.restore(); cx.globalAlpha = 1; }
  const fusDraw = now => { fusL = fusL.filter(F => F.m !== mini || GardeFusion.pose(cx, F, now, slotXY, geo.cell, RANG[Math.min(F.rk, Garde.RK_MAX) - 1], img(plSrc(F.k)))); };
  /* les deux dalles, sous les familiers ; dalV : leur dernier déplacement */
  let dalV = null; const VOLD = 620;
  function dalSol(now) { const d = st.dal, g = geo; if (!d) return; const q = dalV ? (now - dalV.t) / VOLD : 9; for (const k of ['f', 'v']) if (q >= 0.92 || calme) { const a = slotXY(d[k]); GardeDalles.sol(cx, k, a.x, a.y, g.cell, g.ch, now, !!st.grid[d[k]]); } }
  function dalHaut(now) { const d = st.dal, g = geo; if (!d) return; const q = dalV ? (now - dalV.t) / VOLD : 9; for (const k of ['f', 'v']) { if (q < 1 && !calme) GardeDalles.vol(cx, k, dalV.a[k] == null ? {x: W / 2, y: g.barY + g.bar / 2} : slotXY(dalV.a[k]), slotXY(d[k]), q, g.cell); else { const u = st.grid[d[k]]; if (u && !(drag && drag.on && !mini && drag.i === d[k])) { const a = slotXY(d[k]); GardeDalles.coin(cx, k, a.x, a.y, g.cell, g.ch, mini || sel === d[k] || now - ((anim.get(u) || {}).txT || 0) < 1300); } } } }
  let objs = [], ghosts = [], vus = new Map(), vusB = new Map();
  const GHOST_MAX = 0.55;
  function killWait(e, side) { const f = (side ? vusB : vus).get(e.id), L = side ? shotsB : shots; if (!f || e.type === 'b' || e.type === 'p' || ghosts.length > 60 || !L.some(s => s.id === e.id)) return false; ghosts.push({id: e.id, f: {...f, p: e.p, hp: 1, slowT: 0, rootT: 0, psnT: 0, inkT: 0, sl: 0}, e, side, l: 0, die: 0}); return true; }
  const ghostOf = id => ghosts.find(q => q.id === id && !!q.side === !!mini && !q.die);
  function ghostHit(q) { if (q.die) return; q.die = 0.001; if (!q.side) killFx(q.e); }
  function ghostDraw(now, dt, side) { for (const q of ghosts) { if (!!q.side !== side) continue; q.l += dt; if (!q.die && q.l > GHOST_MAX) ghostHit(q); if (q.die) q.die += dt; const p = foeAt(q.f), k = q.die ? Math.min(1, q.die / 0.22) : 0; cx.save(); if (k) { /* il gonfle, tout blanc, puis se fait souffler dans le sens du dernier coup */ const g = Math.min(1, k / 0.35), s = Math.max(0, (k - 0.35) / 0.65), z = s ? 1.32 * (1 - s) : 1 + 0.32 * g, y0 = p.y - 6 * geo.k; q.f._bl = s ? 0 : performance.now(); q.f._h = 0.5; cx.translate(p.x + (q.f._rx || 0) * s * geo.cell * 0.55, y0 + (q.f._ry || 0) * s * geo.cell * 0.35 - Math.sin(s * Math.PI) * geo.cell * 0.18); cx.rotate(s * 1.1 * ((q.f._rx || 0) < 0 ? -1 : 1)); cx.scale(z, z); cx.translate(-p.x, -y0); } drawFoe(q.f, now); cx.restore(); } }
  /* tout le groupe saute, en vague de gauche à droite */
  const sauts = pas => { const n = performance.now(); st.grid.forEach((u, i) => { const an = u && anim.get(u); if (an) { an.hop = n + i % 5 * pas; const a = slotXY(i); poussiere(a.x, a.y + geo.cell * 0.24, geo.cell * 0.8, 3); } }); };
  function killFx(e) { const g = geo; const vf = e.id != null && vus.get(e.id), p = vf ? foeAt(vf) : pathAt(e.p), big = e.type === 'b' || e.type === 'e'; if (GardeGL.ok()) { const z = g.cell * (big ? 1 : 0.62), y = p.y - g.cell * 0.15; TIR_FX.gl({t: 'gerbe', f: 1, x: p.x, y, w: z, h: z, c: '#ffe9a8', d: '#5a2c6e', s: Math.random()}, 0.3); TIR_FX.gl({t: 'souffle', x: p.x, y: p.y, w: z * 1.1, h: z * 0.7, c: '#fff3d0', d: '#8a5ac0', s: Math.random(), a: 0.8}, 0.28); } burst(p.x, p.y, 'rgba(40,30,50,.9)', big ? 26 : 6, big ? 190 : 110, big ? 6 : 4); burst(p.x, p.y, '#ffe9a8', big ? 14 : 4, 150, 2.5); for (let j = 0; j < (big ? 6 : 3); j++) { const a = j * 2.1 + p.x, r = g.cell * (big ? 0.2 : 0.1); parts.push({puf: 1, x: p.x + Math.cos(a) * r, y: p.y - r + Math.sin(a) * r * 0.7, r: r * 1.5, l: 0.42, m: 0.42}); }
        if (e.e) { for (let j = 0; j < (big ? 8 : 2); j++) parts.push({shard: 1, x: p.x, y: p.y, sx: p.x + (Math.random() - 0.5) * 50, sy: p.y - 20 - Math.random() * 30, l: 0.7 + Math.random() * 0.25, m: 0.95}); if (big || e.e > 25) float('+' + e.e, p.x, p.y - 16, '#8fe3ff', 14); }   /* un monstre ordinaire : les éclats volent vers la réserve, sans chiffre (il y en a deux par seconde) */
        if (e.type === 'b') sfx('slam'); else if (big) GardeSons.elite(); else GardeSons.mort(); if (e.type === 'b') { const full = !e.half; shake = full ? 16 : 8; { const f = vus.get(e.id); if (f && !calme) morts.push({f: {...f, p: e.p, hp: 1, slowT: 0, rootT: 0, psnT: 0, inkT: 0, sl: 0, _h: 0}, t: 0, full}); } if (full) { sauts(60); slowmo = duel ? 0.3 : 0.7; white = duel ? 0.14 : 0.4; buzz([30, 40, 60]); sfx('win'); setTimeout(() => { if (!st || st.over || st.foes.some(f => f.type === 'b' && f.hp > 0)) return; const i = anyUnit(); if (i >= 0) say(i, 'win'); }, 350); } ringFx(p.x, p.y, g.cell * (full ? 1.5 : 1), '#ffe9a8', 6); } }
  let entree = -9e9;   /* l'arrivée d'un boss : l'écran s'assombrit d'un coup, puis la lumière revient */
  let morts = [];   /* un boss battu : il gonfle, la lumière le perce, il éclate (GardeMoments.eclate) */
  function mortsDraw(now, dt) { morts = morts.filter(m => { m.t += dt; const p = foeAt(m.f), h = GardeMap.size(m.f) * geo.k, z = m.full ? 1 : 0.7, n = GardeMap.name(m.f); return GardeMoments.eclate(cx, p.x, p.y - h * 0.32, h * z, m.t, () => drawFoe(m.f, now), () => mortBoss(n, p.x, p.y - h * 0.3, h * z, m.full), m); }); }
  /* Chaque boss part à sa façon : glace qui se brise, éboulement, cendres, gerbe d'eau, étincelles de forge, tourbillon, venin, trou noir */
  function mortBoss(n, x, y, h, full) {
    const [c, d] = BC[n] || BC.meute, G = (o, l) => TIR_FX.gl({x, y, c, d, s: Math.random(), ...o}, l), rond = (k, r, f) => { for (let j = 0; j < k; j++) { const a = j / k * 6.283 + 0.3; f(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.75, a, j); } }, fumee = (k, z, c1, d1) => rond(k, h * 0.38, (X, Y, a, j) => G({t: 'fumee', x: X, y: Y, w: h * z, h: h * z, c: c1, d: d1}, 0.5 + j * 0.04));
    shake = Math.max(shake, full ? 18 : 9); G({t: 'souffle', w: h, h: h}, 0.5); if (full) sfx('slam');
    if (n === 'dodo') { rond(5, h * 0.3, (X, Y) => G({t: 'pics', x: X, y: Y, w: h * 0.42, h: h * 0.42}, 0.6)); TIR_FX.spark(x, y, '#e8f8ff', 14, 340, 4, 0); burst(x, y, '#c4ecff', 26, 280, 4); }
    else if (n === 'meute') { burst(x, y, '#9a8462', 26, 260, 6); burst(x, y, '#6a563c', 16, 200, 5); burst(x, y, '#7ec25a', 10, 180, 5); fumee(6, 0.36, '#e4d6ba', '#8a7452'); }
    else if (n === 'meteore') { fumee(5, 0.32, '#5a3a34', '#2b0f0b'); for (let j = 0; j < 34; j++) parts.push({x: x + (Math.random() - 0.5) * h * 0.7, y: y + (Math.random() - 0.5) * h * 0.5, vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 200, l: 0.6 + Math.random() * 0.6, m: 1.2, z: 2 + Math.random() * 3, c: j % 3 ? '#ff7a2a' : '#ffd23e', g: -70}); }
    else if (n === 'chaos') { G({t: 'souffle', y: y + h * 0.3, w: h * 1.35, h: h * 0.6}, 0.7); for (let j = 0; j < 40; j++) { const a = -Math.PI * (0.15 + 0.7 * Math.random()), v = 180 + Math.random() * 260; parts.push({x, y: y + h * 0.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.8, m: 0.8, z: 2.5 + Math.random() * 3.5, c: j % 3 ? '#38c4e0' : '#e2fbff', g: 620}); } }
    else if (n === 'verdict') { for (let j = 0; j < 22; j++) TIR_FX.trait(x, y, j / 22 * 6.283 + Math.random() * 0.3, 260 + Math.random() * 260, h * 0.05, j % 2 ? '#ffd54f' : '#ff8a2a'); burst(x, y, '#8a8f9c', 16, 260, 5); G({t: 'gerbe', f: 1, w: h * 0.8, h: h * 0.8}, 0.4); }
    else if (n === 'pousse') { for (let j = 0; j < 3; j++) G({t: 'souffle', w: h * (0.6 + j * 0.35), h: h * (0.6 + j * 0.35)}, 0.45 + j * 0.16); rond(6, h * 0.35, (X, Y, a) => G({t: 'croissant', x: X, y: Y, w: h * 0.3, h: h * 0.3, r: a}, 0.55)); burst(x, y, '#ffffff', 24, 240, 4); }
    else if (n === 'fievre') { fumee(7, 0.34, '#b6f05a', '#2f6a14'); rond(5, h * 0.2, (X, Y, a) => { for (let j = 0; j < 5; j++) parts.push({x: X, y: Y, vx: Math.cos(a) * (60 + 40 * j), vy: Math.sin(a) * (60 + 40 * j) - 60, l: 0.8, m: 0.8, z: 6 - j, c: j % 2 ? '#8fe04a' : '#7a3fc0', g: 240}); }); }
    else { G({t: 'cercle', w: h * 0.8, h: h * 0.8}, 0.7); rond(26, h * 1.1, (X, Y) => parts.push({orb: 1, x: X, y: Y, x1: x, y1: y, l: 0.4, m: 0.4, c})); fumee(4, 0.3, '#7a4ac8', '#14062e'); }
  }
  let alerte = 0, recu = 0, recuT = 0;   /* monstres arrivés de chez le rival depuis le dernier « +N » */
  function events() {
    let gone = 0;
    for (const e of st.ev) if (e.t === 'fus') { fusAdd(e, false); GardeSons.fusion(e.rk); if (st.hold && Garde.around(e.b).some(j => st.grid[j])) GardeSons.elan(); } if (duel) for (const e of duel.bev) if (e.t === 'fus') { fusAdd(e, true); if (e.rk >= 3) GardeSons.fusion(e.rk, true); }
    if (duel && geoB) { const mine = pathOf(geo, 0), theirs = pathOf(geoB, 0);
      for (const e of st.ev) { if (e.t === 'kill' && !e.orb && (e.type === 'n' || e.type === 'f' || e.type === 'e')) { e.orb = 1; const a = pathAt(e.p); parts.push({orb: 1, x: a.x, y: a.y, x1: theirs.x, y1: theirs.y, l: 0.55, m: 0.55, c: '#8fe3ff'}); }
        else if (e.t === 'sent') { ringFx(mine.x, mine.y, geo.pw * 0.45, '#ff8a8a', 2); recu += e.n; } }
      for (const e of duel.bev) { if (e.t === 'hit') { const u = duel.b.grid[e.i], an = u && anim.get(u), tf = duel.b.foes.find(x => x.id === e.id) || vusB.get(e.id); if (an) { an.punch = 1; const n = performance.now(); if (!(n - an.at < 260)) an.at = n; } if (tf) tf._h = 1; if (tf && !e.x && shotsB.length < 18) { const G0 = geo; geo = geoB; const a = slotXY(e.i); geo = G0; shotsB.push({x: a.x, y: a.y - g0b(), id: e.id, k: e.k, d: e.d, l: 0, sd: Math.random() < 0.5 ? -1 : 1, dur: 0.17}); } }
        else if (e.t === 'kill' && (e.type === 'n' || e.type === 'f' || e.type === 'e')) { const a = pathOf(geoB, e.p); parts.push({orb: 1, x: a.x, y: a.y, x1: mine.x, y1: mine.y, l: 0.55, m: 0.55, c: '#ff8a8a'}); killWait(e, 1); }
        else if (e.t === 'leak') { const a = pathOf(geoB, 1); ringFx(a.x, a.y, geoB.pw * 1.4, '#ff8a8a', 4); float(t('Touché', 'Hit'), a.x - geoB.pw, a.y - geoB.pw * 0.6, '#ffb4a8', 13); GardeSons.vie(false); }
        else if (e.t === 'hero') cutShow(rival.hero, 1); }
      { const n = performance.now(); if (recu >= 3 && n - recuT > 1600) { float('+' + recu + ' ' + t('du rival', 'from rival'), mine.x + geo.pw * 0.75 + 48, mine.y - geo.cell * 0.3, '#ffd9cf', 12); if (texts.length) texts[texts.length - 1].pil = '#5c2430'; recu = 0; recuT = n; } }
      duel.bev.length = 0; }
    const g = geo;
    for (const e of st.ev) {
      if (e.t === 'dalles') { dalV = {t: performance.now(), a: dalV ? dalV.b : {}, b: {f: e.f, v: e.v}}; GardeSons.temps(); continue; }
      if (e.t === 'hit') { const a = slotXY(e.i), u = st.grid[e.i], an = u && anim.get(u), tf = st.foes.find(x => x.id === e.id) || vus.get(e.id); if (an) { an.punch = 1; { const n = performance.now(); if (!(n - an.at < 260)) an.at = n; } if (tf) { const q = pathAt(tf.p), l = Math.hypot(q.x - a.x, q.y - a.y) || 1; an.dx = (q.x - a.x) / l; an.dy = (q.y - a.y) / l; { const n = performance.now(), v = an.dx > 0.3 ? 1 : an.dx < -0.3 ? -1 : 0; if (v && v !== an.fl && !(n - an.ft < 600) && !Garde.FAM[u.k].crowd) { an.fl = v; an.ft = n; } } } } if (tf && an && an.dx != null && !mini && parts.length < 340 && !(performance.now() - an.bo < 320) && (an.bo = performance.now())) parts.push({x: a.x + an.dx * g.cell * 0.54, y: a.y - g.cell * 0.05 + an.dy * g.cell * 0.48, vx: 0, vy: 0, l: 0.16, m: 0.16, z: g.cell * 0.13, c: SHOT[e.k], sp: 2}, {x: a.x + an.dx * g.cell * 0.54, y: a.y - g.cell * 0.05 + an.dy * g.cell * 0.48, vx: 0, vy: 0, l: 0.12, m: 0.12, z: g.cell * 0.06, c: '#ffffff', sp: 2}); shots.push({x: a.x + (an && an.dx || 0) * g.cell * 0.34, y: a.y - g.cell * 0.2 + (an && an.dy || 0) * g.cell * 0.28, rk: u ? u.rk : 1, id: e.id, k: e.k, d: e.d, cr: e.cr, l: 0, sd: Math.random() < 0.5 ? -1 : 1, tp: tf && pathAt(tf.p), dur: e.k === 'lion' ? 0.24 : 0.15, feu: st.br > 0 && e.k === st.vd && e.i === Garde.starAt(st), big: e.k === 'renard' && st.ru.renard === 'flambee'}); if (e.cr) sfx('impact', .5); if (!e.x) GardeSons.coup(e.k, u ? u.rk : 1); }
      else if (e.t === 'kill') { if (!killWait(e)) killFx(e); }
      else if (e.t === 'leak') { shake = 12; redFlash = 0.5; GardeSons.vie(true); buzz(70); const i = anyUnit(); if (i >= 0) say(i, 'leak'); }
      else if (e.t === 'wave') { music(e.boss ? 'boss' : 'fight'); if (e.boss) { banner = {boss: e.boss, l: 3.4, m: 3.4}; sfx('doom'); buzz([20, 60, 20]); const i = anyUnit(); if (i >= 0) setTimeout(() => { if (st && st.grid[i]) say(i, 'boss'); }, 900); } else { if (!duel) banner = {s: t('Vague', 'Wave') + ' ' + e.w, l: 1.5, m: 1.5}; if (e.w > 1) sfx('card'); } }
      else if (e.t === 'boss') { music('boss'); if (!calme) { shake = Math.max(shake, 12); entree = performance.now(); const p = pathAt(0); TIR_FX.gl({t: 'souffle', x: p.x, y: p.y, w: g.cell * 2.6, h: g.cell * 2.6, c: '#ff7a5a', d: '#6a0c1e', s: 0.3}, 0.7); burst(p.x, p.y, '#ff9a6a', 22, 260, 5); } banner = {kinds: e.kinds, add: e.add, l: 1.2 + 0.4 * e.kinds.length, m: 1.2 + 0.4 * e.kinds.length}; sfx('doom'); buzz([20, 60, 20]); const i = anyUnit(); if (i >= 5) setTimeout(() => { if (st && st.grid[i]) say(i, 'boss'); }, 900); }
      else if (e.t === 'reflet') { if (duel && duel.rest.b > 0) { const a = pathAt(0); float(t('Tes boss', 'Your bosses') + ' +' + pui(duel.rest.b), Math.min(W - 90, Math.max(90, a.x)), a.y - g.cell * 0.9, '#ff9a8a', 17); } sfx('glass'); if (!duel) banner = {s: t('Le Reflet', 'The Reflection'), l: 1.3, m: 1.3}; }
      else if (e.t === 'gone') { if (gone++ < 24) { const a = pathAt(e.p), b = pathAt(0); burst(a.x, a.y, 'rgba(255,170,150,.8)', 4, 70, 2.5); if (duel) parts.push({orb: 1, x: a.x, y: a.y, x1: b.x, y1: b.y, l: 0.45 + gone * 0.012, m: 0.45 + gone * 0.012, c: '#ff9a8a'}); } }
      else if (e.t === 'surge') { shake = Math.max(shake, 5); st.grid.forEach((u, i) => { if (u && u.k === e.k) { const a = slotXY(i), an = anim.get(u); TIR_FX.gl({t: 'souffle', x: a.x, y: a.y, w: g.cell * 1.7, h: g.cell * 1.7, c: col(u.k), s: (i % 10) / 10}, 0.45); if (an) an.hop = performance.now() + i % 5 * 25; } }); float(t('Déchaînés!', 'Unleashed!'), W / 2, g.by - g.cell * 0.2, '#ffd45e', 24); }
      else if (e.t === 'compte') { if (e.ok) { sfx('levelup'); buzz([15, 30, 15]); st.grid.forEach((u, i) => { if (u && u.k === 'panthere') { const a = slotXY(i), an = anim.get(u); ringFx(a.x, a.y, g.cell * 1.1, '#c8ff4a', 5); if (an) an.hop = performance.now(); } }); if (e.n > 1) float(t('Compte juste!', 'Exact count!'), W / 2, g.by - g.cell * 0.15, '#dcff7a', 22); } else if (st.t > 3) { sfx('tick'); buzz(30); } }
      else if (e.t === 'ciel') { sfx(e.on ? 'levelup' : 'xmult', 3); if (e.on) { float(t('Constellation!', 'Constellation!'), W / 2, g.by - g.cell * 0.15, '#ffe27a', 24); sauts(25); } else { shake = Math.max(shake, 6); st.foes.slice(0, 14).forEach((f, j) => { const a = foeAt(f); TIR_FX.gl({t: 'comete', x: a.x + 10, y: a.y - g.cell * 0.9, w: g.cell * 1.9, h: g.cell * 0.6, r: Math.PI * 0.6, c: '#ffd23e', d: '#7a3c06', s: (j % 10) / 10}, 0.28); TIR_FX.gl({t: 'gerbe', f: 1, x: a.x, y: a.y, w: g.cell * 1.3, h: g.cell * 1.3, c: '#ffd23e', d: '#7a3c06', s: (j % 7) / 7}, 0.42); }); } }
      else if (e.t === 'flam') { const a = slotXY(e.i); if (e.n > 0) { const b = slotXY(e.a); for (let j = 0; j < Math.min(5, e.n + 1); j++) parts.push({orb: 1, x: b.x + (j - 2) * 6, y: b.y - j * 4, x1: a.x, y1: a.y, l: 0.3 + j * 0.05, m: 0.3 + j * 0.05, c: GardeVedette.C}); if (e.full) { ringFx(a.x, a.y, g.cell * 1.5, '#ffd45e', 6); sfx('levelup'); buzz([15, 30, 15]); sauts(25); } else { float('+' + e.n, a.x, a.y - g.ch * 0.6, '#9fe6ff', 16); sfx('coin'); } } else { float(e.n === -1 && e.i !== Garde.starAt(st) ? t('Flamme perdue', 'Flame lost') : '−' + -e.n, a.x, a.y - g.ch * 0.6, '#ff9a8a', 15); GardeGL.q({t: 'fumee', x: a.x, y: a.y, w: g.cell, h: g.cell, k: 0.2, c: '#d8d2ea', d: '#8d84b0', s: 0.3}); sfx('tick'); } }
      else if (e.t === 'brasier') { const a = slotXY(e.i); white = 0.3; shake = Math.max(shake, 12); slowmo = 0.25; TIR_FX.gl({t: 'gerbe', f: 1, x: a.x, y: a.y, w: g.cell * 3.4, h: g.cell * 3.4, c: GardeVedette.C, d: GardeVedette.D, s: 0.2}, 0.5); TIR_FX.gl({t: 'souffle', x: a.x, y: a.y, w: g.cell * 4, h: g.cell * 4, c: GardeVedette.C, d: GardeVedette.D, s: 0.6}, 0.6); float(t('Brasier!', 'Blaze!'), a.x, a.y - g.ch * 0.8, '#9fe6ff', 26); sfx('xmult', 3); sfx('slam'); buzz([30, 30, 60]); sauts(30); }
      else if (e.t === 'cendre') { if (e.i >= 0) { const a = slotXY(e.i); TIR_FX.gl({t: 'fumee', x: a.x, y: a.y - 6, w: g.cell * 1.4, h: g.cell * 1.4, c: '#d8d2ea', d: '#8d84b0', s: 0.5}, 0.6); } }
      else if (e.t === 'sauve') { e.L.forEach(i => { const a = slotXY(i); parts.push({bou: 1, x: a.x, y: a.y, l: 0.6, m: 0.6}); ringFx(a.x, a.y, g.cell * 0.9, '#9be8a8', 5); burst(a.x, a.y, '#c8ffd0', 10, 130, 3); }); const a = slotXY(e.L[e.L.length >> 1]); float(t('Sauvé!', 'Saved!'), a.x, a.y - g.ch * 0.5, '#b8f0a0', 20); sfx('levelup'); buzz(20); sauts(30); }
      else if (e.t === 'next') { music('fight'); sfx('card'); }
      else if (e.t === 'first') { float(t('En premier!', 'First!') + ' +' + e.n, W / 2, g.barY + g.bar + 50, '#fff', 19); if (texts.length) { const x = texts[texts.length - 1]; x.pil = '#1f7ac0'; x.x = W / 2; x.l = x.m = 1.3; } for (let j = 0; j < 8; j++) parts.push({shard: 1, x: W / 2, y: g.barY + g.bar + 20, sx: W / 2 + (Math.random() - 0.5) * 90, sy: g.barY + g.bar + 30 + Math.random() * 30, l: 0.7 + j * 0.05, m: 1.1}); sfx('levelup'); }
      else if (e.t === 'rage') { float(t('Les boss s’emballent!', 'The bosses are raging!'), W / 2, g.barY + g.bar + 24, '#ff9a8a', 14); sfx('doom'); shake = Math.max(shake, 6); }
      else if (e.t === 'doom') { const a = slotXY(e.i); lance('doom', e.i); ringFx(a.x, a.y, g.cell * 0.8, '#ff9d3c'); sfx('glass'); }
      else if (e.t === 'judged') { const a = slotXY(e.i); burst(a.x, a.y, '#ff9d3c', 16, 170, 3.5); ringFx(a.x, a.y, g.cell * 0.9, '#ff9d3c', 5); float(e.lost ? t('Perdu', 'Lost') : t('Rang', 'Rank') + ' −1', a.x, a.y - g.ch * 0.45, '#ffb37a', 14); shake = Math.max(shake, 7); sfx('slam'); }
      else if (e.t === 'gust') { sfx('enemy'); buzz(20); }
      else if (e.t === 'pushed') { const y = g.by + (e.r + 0.5) * g.ch; for (let c = 0; c < 5; c++) burst(g.bx + (c + 0.5) * g.cell, y, '#cfe9ff', 5, 120, 3); st.grid.forEach((u, i) => { if (u && Math.floor(i / 5) === e.r) { const an = anim.get(u); if (an) an.born = performance.now() - 140; } }); float(t('Poussé', 'Pushed'), W / 2, y - g.ch * 0.45, '#cfe9ff', 14); sfx('card'); }
      else if (e.t === 'held') { const y = g.by + (e.r + 0.5) * g.ch; ringFx(W / 2, y, g.cell * 2.4, '#ffe9a8', 5); float(t('Retenu', 'Held'), W / 2, y - g.ch * 0.45, '#ffe9a8', 15); sfx('lock'); buzz(12); }
      else if (e.t === 'sick') { const a = slotXY(e.i); lance('sick', e.i); ringFx(a.x, a.y, g.cell * 0.7, '#9be06a'); sfx('glass'); }
      else if (e.t === 'split') { const a = pathAt(e.p); burst(a.x, a.y, '#b98cff', 22, 190, 4); float(t('Il se dédouble!', 'It splits!'), Math.max(74, a.x), a.y - g.cell * 1.1, '#fff', 15); if (texts.length) { const x = texts[texts.length - 1]; x.pil = '#5b2aa8'; x.x = Math.max(74, a.x); } sfx('reroll'); }
      else if (e.t === 'sleep') { const a = slotXY(e.i); lance('sleep', e.i); ringFx(a.x, a.y, g.cell * 0.7, '#9fd8ff'); sfx('glass'); }
      else if (e.t === 'chaos') { const a = slotXY(e.i); burst(a.x, a.y, '#b98cff', 14, 140, 3.5); ringFx(a.x, a.y, g.cell * 0.7, '#b98cff'); sfx('reroll'); const u = st.grid[e.i]; if (u) anim.delete(u); }
      else if (e.t === 'meute') { sfx('enemy'); const b = st.foes.find(x => x.id === e.id); if (b && !mini) { crie(b); const p = foeAt(b); shake = Math.max(shake, 9); for (let j = 0; j < 9; j++) poussiere(p.x + (Math.random() - 0.5) * g.cell * 1.6, p.y + g.cell * 0.3, g.cell, 1); burst(p.x, p.y + g.cell * 0.3, '#b89a6a', 18, 220, 6); float(t('À moi!', 'To me!'), p.x + g.cell * 0.9, p.y - g.cell * 0.9, '#fff', 15); if (texts.length) texts[texts.length - 1].pil = '#8a5a26'; } }
      else if (e.t === 'copy') { const a = slotXY(e.i); ringFx(a.x, a.y, g.cell * 0.9, '#f0d48a', 4); burst(a.x, a.y, '#f0d48a', 18, 170, 3); float(t('Copie', 'Copy'), a.x, a.y - g.ch * 0.5, '#f0d48a', 14); const u = st.grid[e.i]; if (u) anim.delete(u); }
      else if (e.t === 'eat') { const a = slotXY(e.a), b = slotXY(e.b); burst(b.x, b.y, '#5fe0b0', 16, 160, 3.5); ringFx(a.x, a.y, g.cell * 0.8, '#5fe0b0', 4); const u = st.grid[e.a], an = u && anim.get(u); if (an) an.punch = 1; }
      else if (e.t === 'back') { const a = pathAt(e.p), b = pathAt(0); ringFx(a.x, a.y, g.cell * 0.6, '#f7b6c8', 4); burst(b.x, b.y, '#f7b6c8', 12, 130, 3); float(t('Renvoyé', 'Sent back'), a.x, a.y - g.cell * 0.5, '#f7b6c8', 13); sfx('card'); }
      else if (e.t === 'stop') { const a = slotXY(e.i); ringFx(a.x, a.y, g.cell * 1.51, '#ff9fd0', 4); GardeSons.temps(); buzz(18); }
      else if (e.t === 'pool') { const a = pathAt(e.p); burst(a.x, a.y, SHOT[e.k || 'herisson'], 10, 90, 3); }
      else if (e.t === 'zone') { const a = pathAt(e.p); ringFx(a.x, a.y, g.cell * 0.95, SHOT[e.k], 5); burst(a.x, a.y, SHOT[e.k], 12, 170, 3.4); if (e.k === 'taupe') { shake = Math.max(shake, 3); sfx('impact'); } }
      else if (e.t === 'crush') { const f = st.foes.find(x => x.id === e.id), a = f ? pathAt(f.p) : slotXY(e.i); ringFx(a.x, a.y, g.cell * 0.7, '#ffb37a', 6); burst(a.x, a.y, '#ffb37a', 14, 190, 4); shake = Math.max(shake, 3); }
      else if (e.t === 'bun') { const a = slotXY(e.i); ringFx(a.x, a.y, g.cell * 0.7, '#ffc978', 4); burst(a.x, a.y, '#ffc978', 9, 110, 3); }
      else if (e.t === 'harp') { const a = slotXY(e.i); ringFx(a.x, a.y, g.cell * 1.5, '#a9b6ff', 4); burst(a.x, a.y, '#d8deff', 8, 130, 2.6); }
      else if (e.t === 'arbre') { const c = SHOT[e.k] || '#ffe9a8'; if (e.i >= 0) { const a = slotXY(e.i); ringFx(a.x, a.y, g.cell * (e.all ? 2.2 : 1.2), c, 5); burst(a.x, a.y, c, 14, 170, 3.2); } if (e.all) { for (let q = 0.05; q < 1; q += 0.09) { const a = pathAt(q); burst(a.x, a.y, c, 4, 90, 2.8); } sfx('xmult', 2); shake = Math.max(shake, 3); } }
      else if (e.t === 'tide') { tideT = 1; sfx('xmult', 2); }
      else if (e.t === 'hue') { const a = slotXY(e.i); burst(a.x, a.y, HUE[e.h].c, 14, 130, 3.4); ringFx(a.x, a.y, g.cell * 0.7, HUE[e.h].c, 4); }
      else if (e.t === 'hero') { cutShow(e.h); onde = calme ? null : {t: performance.now(), c: HON[e.h] || '#ffd23e'}; white = 0.22; shake = Math.max(shake, 7); GardeSons.heros(); sauts(35); }
      else if (e.t === 'guard') { const a = pathAt(1); ringFx(a.x, a.y, g.cell, '#ffe9a8', 5); float(t('Paré', 'Blocked'), a.x - g.cell * 0.4, a.y - g.cell * 0.3, '#ffe9a8', 15); sfx('lock'); }
      else if (e.t === 'grow') { const a = slotXY(e.i); burst(a.x, a.y, '#9be06a', 14, 150, 3); float(t('Bouture', 'Cutting'), a.x, a.y - g.ch * 0.5, '#9be06a', 12); sfx('pop'); }
      else if (e.t === 'up') { const a = slotXY(e.i), u = st.grid[e.i]; ringFx(a.x, a.y, g.cell * 1.1, '#a8f0b8', 5); burst(a.x, a.y, '#a8f0b8', 16, 170, 3.5); if (u) float(t('Rang', 'Rank') + ' ' + u.rk, a.x, a.y - g.ch * 0.55, '#a8f0b8', 14); }
      else if (e.t === 'wake') { const a = slotXY(e.i); ringFx(a.x, a.y, g.cell * 0.7, '#ffe9a8'); burst(a.x, a.y, '#cfe9ff', 10, 120, 3); sfx('lock'); buzz(12); say(e.i, 'wake'); }
      else if (e.t === 'mark') { const a = slotXY(e.i); lance('mark', e.i); ringFx(a.x, a.y, g.cell * 0.8, '#5fe6ee'); sfx('glass'); }
      else if (e.t === 'aim') { lance('aim', e.i); sfx('doom'); buzz(25); }
      else if (e.t === 'boom') { const a = slotXY(e.i); burst(a.x, a.y, '#ff8a4a', 30, 260, 4); ringFx(a.x, a.y, g.cell * 1.5, '#ff8a4a', 6); shake = Math.max(shake, e.hit ? 14 : 6); sfx('slam'); if (e.hit) { redFlash = 0.35; buzz([40, 40, 40]); float(t('Perdu', 'Lost'), a.x, a.y - g.ch * 0.4, '#ff9a8a', 15); } else float(t('Esquivé', 'Dodged'), a.x, a.y - g.ch * 0.4, '#b8f0a0', 15); }
      else if (e.t === 'tresor') { const a = pathAt(0.12); float(t('Trésor!', 'Treasure!'), Math.max(52, a.x), a.y, '#4a2a00', 17); if (texts.length) { const x = texts[texts.length - 1]; x.pil = '#ffd23e'; x.x = Math.max(52, a.x); x.l = x.m = 1.4; x.net = 1; } GardeSons.butin(); }
      else if (e.t === 'butin') { const a = pathAt(e.p); for (let j = 0; j < 4; j++) parts.push({shard: 1, x: a.x, y: a.y - g.cell * 0.4, sx: a.x + (Math.random() - 0.3) * 60, sy: a.y - g.cell * (0.8 + Math.random() * 0.5), l: 0.65 + j * 0.07, m: 0.9}); float('+' + e.n, a.x + g.cell * 0.55, a.y - g.cell * 0.55, '#8fe3ff', 15); if (duel && duel.ph === 'ref') { const b = pathOf(geoB, duel.b.foes[0] ? duel.b.foes[0].p : 0.05); for (let j = 0; j < 3; j++) parts.push({orb: 1, x: a.x, y: a.y - g.cell * 0.3, x1: b.x, y1: b.y, l: 0.55 + j * 0.09, m: 0.55 + j * 0.09, c: '#8fe3ff'}); } GardeSons.butin(); }
      else if (e.t === 'gain') { const a = slotXY(e.i); float('+' + e.n, a.x, a.y - g.cell * 0.5, '#8fe3ff', 12); parts.push({shard: 1, x: a.x, y: a.y - 10, sx: a.x, sy: a.y - 40, l: 0.8, m: 0.8}); }
    }
    st.ev.length = 0;
  }
  /* Mes coups : un seul chiffre par monstre à la fois, les coups rapprochés s'y ajoutent ; un coup critique a le sien, en or */
  function dmg(s, f, p) { const g = geo, h = GardeMap.size(f) * g.k, v = s.d * gros(), n = performance.now();
    if (s.cr) { texts = texts.filter(q => !(q.cr && Math.abs(q.x - p.x) < 46 && Math.abs(q.y - (p.y - h - 18)) < 24)); { const C = texts.filter(q => q.cr); if (C.length >= 2) texts.splice(texts.indexOf(C[0]), 1); } texts.push({s: fmt(v), x: p.x + (Math.random() - 0.3) * 14, y: p.y - h - 14, c: '#ffd23e', z: Math.max(14, 25 * g.k), l: 0.5, m: 0.5, cr: 1, dm: 1}); return; }
    if (f.type !== 'b' && f.type !== 'p') return;   /* leur barre et leur vie suffisent : ces chiffres-là cachaient les monstres eux-mêmes */
    let q = f._n; if (!q || q.l <= 0 || n - q.n > 260) { q = f._n = {v: 0, n, x: p.x, y: p.y - h, c: '#fff', z: Math.max(11, 20 * g.k), l: 0.6, m: 0.6, dm: 1, up: 0}; q.l = q.m = 0.45; { const W6 = texts.filter(o => o.dm && !o.cr); if (W6.length >= 3) texts.splice(texts.indexOf(W6[0]), 1); } while (q.up < 3 && texts.some(o => o.dm && !o.cr && Math.abs(o.x - q.x) < 48 && Math.abs(o.y - (q.y - q.up * 13)) < 11)) q.up++; if (texts.length < 60) texts.push(q); } q.v += v; q.s = fmt(q.v); q.l = q.m; q.x = p.x; q.y = p.y - h - q.up * 13; }
  /* ce que GardeTirs peut ajouter à l'écran ; spark : éclats qui filent droit (st = en étoile) */
  const TIR_FX = {gl: (o, l) => { if (parts.length < 380) parts.push({gl: o, x: o.x, y: o.y, l, m: l}); }, trait: (x, y, a, v, z, c) => { if (parts.length < 380) parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.3, m: 0.3, z, c, g: 0, sp: 3, a}); }, ring: (...a) => ringFx(...a), burst: (...a) => burst(...a), shake: n => { shake = Math.max(shake, n); }, spark: (x, y, c, n, v, z, star5) => { if (parts.length > 320) return; const a0 = Math.random() * 6.28; for (let j = 0; j < n; j++) { const a = a0 + j * 6.283 / n; parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.34, m: 0.34, z, c, g: 0, sp: star5 ? 2 : 1, a}); } }};
  function land(s, f, p) {
    const g = geo, c = SHOT[s.k];
    if (f) { f._h = 1; const dx = p.x - s.x, dy = p.y - s.y, l = Math.hypot(dx, dy) || 1, e = GardeTirs.E[s.k]; f._ri = Math.min(1, (f._ri || 0) * 0.5 + (s.cr ? 1 : e && e.l ? 0.8 : 0.5) * (f.type === 'b' ? 0.45 : 1)); f._rx = dx / l; f._ry = dy / l; } if (mini) return;   /* _ri : le recul du coup, dessiné par GardeMap.monster */ if (f) dmg(s, f, p); if (s.feu) GardeVedette.coup(p, g.cell, TIR_FX);
    if (f && (f.type === 'b' || f.type === 'p')) { const h = GardeMap.size(f) * g.k; p = {x: p.x + (Math.random() - 0.5) * h * 0.55, y: p.y + (Math.random() - 0.4) * h * 0.5}; }   /* sur un boss, les coups se répartissent : au même endroit, ils effaçaient son visage */
    if (GardeTirs.T[s.k]) { const n = performance.now(), q = f || s; if (!s.cr && n - (q._ex || 0) < 120) return; q._ex = n; if (!GardeGL.ok() && parts.length < 330) parts.push({imp: 1, x: p.x, y: p.y, r: g.cell * (s.cr ? 0.66 : 0.4), c, a: (s.sd || 1) * (n % 6), l: 0.24, m: 0.24});   /* dix coups au même instant ne font pas une boule blanche */ GardeTirs.hit(s.k, p, g.cell, TIR_FX, s.cr, Math.atan2(p.y - s.y, p.x - s.x)); if (s.k === 'rhino' || s.k === 'blaireau') sfx('impact'); return; }
    if (s.k === 'renard') { ringFx(p.x, p.y, g.cell * (s.big ? 0.95 : 0.6), c, 4); burst(p.x, p.y, c, 7, 130, 3); }
    else if (s.k === 'lion') { ringFx(p.x, p.y, g.cell * 0.5, c, 5); burst(p.x, p.y, c, 10, 150, 4); shake = Math.max(shake, 3); sfx('impact'); }
    else if (s.k === 'rhino') { ringFx(p.x, p.y, g.cell * 0.4, c, 4); burst(p.x, p.y, c, 8, 140, 3.5); shake = Math.max(shake, 2); }
    else if (s.k === 'axolotl' || s.k === 'panthere') burst(p.x, p.y, c, 5, 60, 3.5);
    else burst(p.x, p.y, c, 3, 90, 2);
  }

  /* ---------- Dessin ---------- */
  /* Sur les cases : un dessin fait exprès (assets/garde/plateau, 30 déc. 2026, façon A choisie par le propriétaire), pas l'image de la fiche rapetissée. Le même à tous les rangs ; il grossit un peu et son socle change */
  /* Plier une image sans la casser : le bas ne bouge pas, chaque tranche au-dessus glisse un peu plus (une courbe, pas une planche qui pivote). Peu plié ou petit plateau : une seule image penchée, sans coût. */
  function souple(im, z, b, simple) {
    if (Math.abs(b) < 0.05 || simple || qual < 1.5) { cx.save(); cx.transform(1, 0, -b * 0.8, 1, 0, 0); cx.drawImage(im, -z / 2, -z, z, z); cx.restore(); return; }
    const n = 12, iw = im.naturalWidth, ih = im.naturalHeight, ez = 1 / (g0d() || 2); for (let j = 0; j < n; j++) { const h = 1 - (j + 0.5) / n, dx = z * b * 0.95 * Math.pow(h, 1.7), dy = z * Math.abs(b) * 0.16 * h * h; cx.drawImage(im, 0, ih * j / n, iw, ih / n, -z / 2 + dx, -z + z * j / n + dy, z, z / n + ez); }
  }
  const g0d = () => geo && geo.d;
  const plSrc = k => `assets/garde/plateau/${def(k).p}.webp`;
  /* États posés par les boss : images peintes (assets/garde/etats, Gemini, 31 déc. 2026). z = largeur, r = angle, a = opacité */
  function etat(n, x, y, z, r, a, fx) { const im = img('assets/garde/etats/' + n + '.webp'); if (!im) return false; cx.save(); cx.globalAlpha *= a == null ? 1 : Math.max(0, Math.min(1, a)); cx.translate(x, y); if (r) cx.rotate(r); if (fx) cx.scale(fx, 1); cx.drawImage(im, -z / 2, -z / 2, z, z); cx.restore(); return true; }
  /* Les états d'un boss, en matière vivante (31 déc. 2026, propriétaire : les anneaux peints étaient « trop plastique ») : 0 feu, 1 givre, 2 eau, 3 venin, 4 vent, 5 fissures. Sans carte graphique, l'ancienne image. */
  const vif = (f, x, y, w, h, s, k, a) =>  { if (!GardeGL.ok()) return false; GardeGL.q({t: 'etat', f, x, y, w, h, s: s || 0, k: k == null ? 1 : k, a: a == null ? 1 : a, c: '#1a9ed1', d: '#053375'}); return true; };
  /* ce qui part du boss vers sa victime */
  const LANCE = {sleep: ['#bfeaff', '#2a6fc0'], aim: ['#ff8a3a', '#8a1a0a'], sick: ['#a6ec4e', '#2a6a12'], mark: ['#5fe6ee', '#06407a'], doom: ['#ffb04a', '#8a3a0a']};
  /* un boss agit : il se ramasse, bondit et tremble (GardeMap.monster lit _sa), une onde de sa couleur part de lui */
  function crie(b) { const n = performance.now(); if (n - (b._sa || -9e9) < 500) return; b._sa = n; const p = foeAt(b), c = BC[GardeMap.name(b)] || BC.meute, h = GardeMap.size(b) * geo.k; TIR_FX.gl({t: 'souffle', x: p.x, y: p.y, w: h * 0.95, h: h * 0.62, c: c[0], d: c[1], s: (b.id % 9) / 9}, 0.5); shake = Math.max(shake, 4); }
  /* les deux couleurs de chaque boss : son cri, son départ */
  const BC = {dodo: ['#c4ecff', '#1e5aa8'], meute: ['#d8c6a4', '#5a4630'], meteore: ['#ff8a3a', '#6a1606'], chaos: ['#5fe6ee', '#06407a'], verdict: ['#ffd54f', '#6a3c10'], pousse: ['#c9f1fb', '#2b5a86'], fievre: ['#a8ff4a', '#3c7a12'], scission: ['#a968ff', '#1c0a3a']};
  function lance(t0, i) { const b = st.foes.find(f => f.type === 'b' && f.hp > 0), c = LANCE[t0]; if (!b || !c || mini) return; crie(b); const p = foeAt(b), a = slotXY(i); parts.push({vol: 1, x: p.x, y: p.y - GardeMap.size(b) * geo.k * 0.5, x1: a.x, y1: a.y, l: 0.34, m: 0.34, c: c[0], d: c[1], s: (i % 7) / 7}); }
  /* Les losanges de rang, dessinés après tous les familiers : la tête de celui d'en dessous les cachait (31 déc. 2026) */
  const PAST = {};
  function rangDraw(u, a, now) {
    const g = geo;
    const n = u.rk, r = Math.max(7, g.cell * 0.185) * (mini ? 0.92 : 1), y = a.y + g.ch * 0.385, c = RANG[Math.min(n, Garde.RK_MAX) - 1], mx = n >= Garde.RK_MAX, z = now - (anim.get(u) || {}).up < 420 ? 1 + 0.5 * Math.sin((now - anim.get(u).up) / 420 * Math.PI) : 1;
    cx.save(); cx.translate(a.x, y); cx.scale(z, z); if (mx) { cx.globalAlpha = 0.5 + 0.3 * Math.sin(now / 200); cx.drawImage(GardeMap.glow('#ffd24a'), -r * 2.6, -r * 2.6, r * 5.2, r * 5.2); cx.globalAlpha = 1; }
    /* pastille peinte une fois par rang et par taille : trente par image, avec du texte cerclé, se sentaient sur un petit téléphone */
    const dz = mapL.a && mapL.a.d || 2, key = n + '/' + r.toFixed(1) + '/' + dz; let im = PAST[key]; if (!im) { const w = Math.ceil((r + 4) * 2 * dz * 1.4); im = PAST[key] = document.createElement('canvas'); im.width = im.height = w; const c0 = cx; cx = im.getContext('2d'); cx.translate(w / 2, w / 2); cx.scale(dz * 1.4, dz * 1.4);
    /* la forme ET la couleur disent le rang : rond, losange, écusson, hexagone, fleur, étoile, soleil (comme le socle) */ cx.lineJoin = 'round'; GardeMap.shape(cx, n, 0, 0, r * 1.02); cx.strokeStyle = '#17112e'; cx.lineWidth = 5; cx.stroke(); cx.fillStyle = '#17112e'; cx.fill(); cx.strokeStyle = '#fff4d8'; cx.lineWidth = 1.6; cx.stroke(); cx.fillStyle = c; cx.fill();
    cx.font = '400 ' + (r * 1.55).toFixed(1) + 'px Lilita,system-ui,sans-serif'; cx.textAlign = 'center'; cx.lineJoin = 'round'; cx.lineWidth = r * 0.42; cx.strokeStyle = '#17112e'; cx.strokeText(n, 0, r * 0.54); cx.fillStyle = '#fff'; cx.fillText(n, 0, r * 0.54); cx = c0; } const q = (r + 4); cx.drawImage(im, -q, -q, q * 2, q * 2); cx.restore();
  }
  const RANG = ['#8fa3c4', '#35b04a', '#2f8fe8', '#a04fe0', '#f0922a', '#e2403e', '#e8b012'];   /* du rang 1 au rang 7 */
  /* Quoi faire, écrit sur la première case touchée par le boss */
  function motsBoss(now) {
    const g = geo, P = (i, s, c) => { const a = slotXY(i), z = Math.max(11, g.cell * 0.24), y = a.y - g.ch * 0.52, k = 1 + 0.07 * Math.sin(now / 90); cx.save(); cx.translate(Math.max(34, Math.min(W - 34, a.x)), y); cx.scale(k, k); cx.font = '400 ' + z.toFixed(1) + 'px Lilita,system-ui,sans-serif'; cx.textAlign = 'center'; const w = cx.measureText(s).width + 14; cx.fillStyle = '#17112e'; rr(cx, -w / 2 - 2, -z * 0.95 - 2, w + 4, z * 1.4 + 4, z * 0.6); cx.fill(); cx.fillStyle = c; rr(cx, -w / 2, -z * 0.95, w, z * 1.4, z * 0.5); cx.fill(); cx.fillStyle = '#fff'; cx.fillText(s, 0, z * 0.12); cx.restore(); };
    const f = q => st.grid.findIndex(u => u && u[q] > 0); let i;
    if ((i = f('sleep')) >= 0) P(i, t('Touche!', 'Tap!'), '#2f7fd6'); if ((i = f('mark')) >= 0) P(i, t('Fusionne!', 'Merge!'), '#0f7fae'); if ((i = f('doom')) >= 0) P(i, t('Fusionne!', 'Merge!'), '#c9601a'); if ((i = f('sick')) >= 0) P(i, t('Fusionne!', 'Merge!'), '#3f9a2a');
    if (st.met && st.grid[st.met.i]) P(st.met.i, t('Fusionne!', 'Merge!'), '#d23a2a'); if (st.push) P(st.push.r * 5 + 2, t('Touche!', 'Tap!'), '#2f7fd6');
  }
  const rangsDraw = now => st.grid.forEach((u, i) => { const an = u && anim.get(u); if (!u || (!mini && drag && drag.on && drag.i === i) || (an && an.tombe && !an.sol) || (an && an.fu && now < an.born) || (fin && !fin.nul && (mini ? 'b' : 'a') === fin.c)) return; rangDraw(u, slotXY(i), now); });
  /* couleur de la case, quand celle de la fiche se confond avec une autre (dix familiers sable ou orange, vus côte à côte le 31 déc. 2026) : franche, et différente du familier lui-même */
  const CASE = {tortue: '#e3a81c', lutin: '#7f8cc0', souris: '#e277b4', loutre: '#38a3d6', raton: '#6668ea', ourson: '#ffb347', taupe: '#8f5fd8', chauve: '#d8439c', rhino: '#4a86a8', carpe: '#2f7fe0', dragon: '#7a3fb0', pegase: '#a88cf5', cygne: '#4fbdf0', sanglier: '#3fae86', blaireau: '#e0463f', phoque: '#5a9df2', chevre: '#46b57a', herisson: '#4d6fd0', roux: '#58b8a0', lapin: '#e0566a', ecureuil: '#7fc04a', panthere: '#a9d61e'};
  function drawUnit(u, i, now, lifted) {
    const g = geo, a = lifted || slotXY(i); let an = anim.get(u);
    if (!an) { an = {born: now, punch: 0, blink: now + 1500 + Math.random() * 4000, ph: Math.random() * 6}; anim.set(u, an); /* une invocation tombe du ciel ; une fusion, une copie ou une greffe grossit sur place */ if (!calme && u.rk < 2 && !lifted && !(now - fus[(mini ? 'b' : 'a') + i] < 200)) { an.tombe = 1; an.born = now + (st.t < 0.3 ? 200 + i % 5 * 80 : 0); } else if (!calme && !lifted && fusL.some(F => F.m === mini && F.b === i)) { const F = fusL.find(F => F.m === mini && F.b === i); an.fu = 1; an.born = F.t + (F.vol ? GardeFusion.VOL : 0); an.up = an.born; an.rk = u.rk; } else { burst(a.x, a.y, col(u.k), 12, 150, 3); ringFx(a.x, a.y, g.cell * 0.7, col(u.k)); poussiere(a.x, a.y + g.cell * 0.2, g.cell, 5); } }
    if (fin && !fin.nul && (mini ? 'b' : 'a') === fin.c) { const q = GardeMoments.aspire((now - fin.t) / 1000, i); if (q.k >= 1) return; if (q.k > 0) { const P = {x: g.bx + g.bw / 2, y: g.by - g.cell * 0.1}, im = img(plSrc(u.k)), z = g.cell * q.z; if (im) { cx.save(); cx.translate(a.x + (P.x - a.x) * q.k, a.y + (P.y - a.y) * q.k); cx.rotate(q.r); cx.drawImage(im, -z / 2, -z / 2, z, z); cx.restore(); } return; } }
    const ch = an.tombe ? GardeMoments.pose((now - an.born) / 1000) : null; if (an.tombe) { const q = (now - an.born) / 1000; if (!lifted) GardeMoments.anneau(cx, a.x, a.y + g.cell * 0.22, g.cell, q); if (q >= GardeMoments.TOMBE && !an.sol) { an.sol = 1; poussiere(a.x, a.y + g.cell * 0.24, g.cell, 7); if (!mini) { GardeSons.tombe(); shake = Math.max(shake, 1.5); } } if (!ch) an.tombe = 0; else if (!ch.a) return; }
    const hop = now - an.hop < 380 && now > an.hop ? Math.sin((now - an.hop) / 380 * Math.PI) : 0;
    const age = (now - an.born) / 1000, asleep = u.sleep > 0 || u.nap > 0;
    const im = img(plSrc(u.k));
    if (an.fu && now < an.born) return; const born = ch ? 1 : an.fu ? GardeFusion.saut(age) : an.sol ? 1 : age < 0.32 ? 0.35 + 0.65 * (1 - Math.pow(1 - age / 0.32, 3)) * (1 + 0.25 * Math.sin(age / 0.32 * Math.PI)) : 1;
    an.punch = Math.max(0, an.punch - 0.09);
    const br = asleep ? 1 + Math.sin(now / 700 + an.ph) * 0.045 : 1 + Math.sin(now / 230 + an.ph) * 0.055, z = g.cell * (0.85 + 0.02 * u.rk) * (st.vd && Garde.starAt(st) === i ? st.br > 0 ? 1.32 + 0.03 * Math.sin(now / 90) : 1.1 : 1) * born * (lifted ? 1.12 : 1) * (ch ? ch.z : 1), base = a.y + g.cell * 0.2 - (ch ? ch.h * g.cell : 0) - hop * g.cell * 0.3;
    /* le socle : sa forme et son métal disent le rang (GardeMap.badge) ; il saute quand le rang change */
    if (an.rk !== u.rk) { if (an.rk) an.up = now; an.rk = u.rk; } { const q = now - (an.up || -9e9), pu = q < 420 ? 1 + 0.28 * Math.sin(q / 420 * Math.PI) : 1, bd = GardeMap.socle(u.rk, col(u.k), g.cell * 0.485, g.d || (duel ? mapL.a.d : 2)), w = bd.z * born * pu * (lifted ? 1.1 : 1); cx.save(); if (ch && ch.h > 0) cx.globalAlpha = 0; if (asleep) cx.globalAlpha = 0.55; if (an.punch > 0.05 || u.rk >= 5) { const gl = GardeMap.glow(col(u.k)), gw = g.cell * 1.3; cx.globalAlpha = (asleep ? 0.55 : 1) * Math.min(1, 0.4 + an.punch * 0.6); cx.drawImage(gl, a.x - gw / 2, a.y - gw / 2, gw, gw); cx.globalAlpha = asleep ? 0.55 : 1; } cx.restore(); if (lifted) cx.drawImage(bd, a.x - w / 2, a.y - w * 0.3 + g.cell * 0.2, w, w * bd.q); }
    /* le jeton : la FORME de toute la case dit le rang (rond, losange, écusson, hexagone, fleur, étoile, soleil), sa couleur dit qui c'est (31 déc. 2026, quatre comparaisons avec le jeu modèle : « le rang se lit sur la case, pas sur un petit chiffre ») */
    { const q = now - (an.up || -9e9), tq = now - (an.at || -9e9), tir = tq < 260 && !calme ? 1 - tq / 260 : 0, pu = (q < 420 ? 1 + 0.16 * Math.sin(q / 420 * Math.PI) : 1) * (1 + 0.1 * tir * tir), bd = GardeMap.jeton(u.rk, CASE[u.k] || col(u.k), RANG[Math.min(u.rk, Garde.RK_MAX) - 1], Math.min(g.cell, g.ch * 1.06) * 0.47, g.d || (duel ? mapL.a.d : 2)), w = bd.z * Math.min(1, born) * pu; cx.save(); cx.globalAlpha = (ch && ch.h > 0 ? 0 : 1) * (asleep ? 0.5 : 1) * (lifted ? 0.5 : 1); cx.drawImage(bd, a.x - w / 2, a.y - w / 2, w, w); if (tir > 0.35) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha *= (tir - 0.35) * 0.9; cx.drawImage(bd, a.x - w / 2, a.y - w / 2, w, w); } cx.restore(); }   /* son jeton pousse et s'allume quand il tire : on voit QUI frappe */
    if (st.vd === 'panthere' && u.k === 'panthere' && !lifted) { if (st.jus) { const q = GardeMap.glow('#c8ff4a'), w = g.cell * (1.6 + 0.1 * Math.sin(now / 200)); cx.globalAlpha = 0.85; cx.drawImage(q, a.x - w / 2, a.y - w / 2, w, w); cx.globalAlpha = 1; } }
    const ved = !!st.vd && Garde.starAt(st) === i, feu = ved && st.br > 0; if (ved && !lifted) GardeVedette.socle(cx, a.x, a.y + g.cell * 0.04, g.cell, st, Garde.VD.max, now);
    if (!lifted && st.sur && st.sur[u.k] > 0) { const q = GardeMap.glow('#ffb52e'), w = g.cell * (1.7 + 0.12 * Math.sin(now / 70 + i)); cx.globalAlpha = 0.9; cx.drawImage(q, a.x - w / 2, a.y - w / 2, w, w); cx.globalAlpha = 1; }
    if (u.hu && !lifted) { const r = g.cell * (0.62 + 0.03 * Math.sin(now / 300)); cx.globalAlpha = 0.9; cx.drawImage(GardeFx.onde(HUE[u.hu].c), a.x - r, a.y - r + g.ch * 0.04, r * 2, r * 2); cx.globalAlpha = 0.5; cx.drawImage(GardeFx.grain(HUE[u.hu].c), a.x - r, a.y - r + g.ch * 0.04, r * 2, r * 2); cx.globalAlpha = 1; }   /* sa couleur du moment : un halo derrière lui, pas un cercle par-dessus */
    if (im) { const TI = GardeTirs.T[u.k], mq = TI && !calme ? (now - (an.at || -9e9)) / 380 : 9, mv = mq < 1 ? GardeTirs.move(TI.m, mq) : null, pn = TI ? 0 : an.punch, sy = br * (1 - pn * 0.1) * (mv ? mv.sy : 1) * (ch ? ch.sy : 1), sx = (2 - br) * (1 + pn * 0.12) * (mv ? mv.sx : 1) * (ch ? ch.sx : 1), dy = lifted ? -8 : 0, side = (an.dx || 0) < 0 ? -1 : 1; cx.save(); cx.translate(a.x + (an.dx || 0) * (pn * 7 + (mv ? mv.x * g.cell : 0)), base + z * 0.08 + dy + (an.dy || 0) * (pn * 7 + (mv ? mv.x * g.cell : 0)) + (mv ? mv.y * g.cell : 0)); an.pli = (an.pli || 0) + ((mv ? mv.r * side * 0.95 : 0) - (an.pli || 0)) * 0.34; an.elan = (an.elan || 0) * 0.84 + (an.pli - (an.p0 || 0)) * 0.55; an.p0 = an.pli; const pli = calme ? 0 : an.pli - an.elan * 1.6 + (asleep ? 0 : Math.sin(now / 460 + an.ph) * 0.085) + (hop ? Math.sin((now - an.hop) / 60) * 0.03 : 0); /* il se retourne vers sa cible (une image de face ne se retourne pas), puis s'élance d'un bloc : le verre et le métal ne se tordent pas */
      const to = an.fl || 1; an.fs = to;   /* il se retourne d'un coup : passer par une image mince comme une feuille avait l'air d'un bogue */
      cx.rotate((an.dx || 0) * pn * 0.15); cx.scale(sx * (Math.abs(an.fs) < 0.12 ? 0.12 : an.fs), sy); if (asleep) cx.globalAlpha = 0.8;
      souple(im, z, pli * (an.fs < 0 ? -1 : 1), mini); cx.restore(); }
    else { cx.fillStyle = col(u.k); cx.beginPath(); cx.arc(a.x, a.y, g.cell * 0.28, 0, 7); cx.fill(); }
    if (ch && ch.h > 0) return;
    if (st.vd === 'panthere' && u.k === 'panthere' && !st.jus && !lifted) { cx.fillStyle = 'rgba(30,26,52,.55)'; rr(cx, a.x - g.cell / 2 + 2, a.y - g.ch / 2 + 2, g.cell - 4, g.ch - 4, g.cell * 0.13); cx.fill(); }
    if (u.fou > 0 && !lifted) GardeFusion.elan(cx, a.x, a.y, g.cell, now, u.fou, i, mini);
    if (ved) { if (feu) GardeVedette.flammes(a.x, a.y + g.cell * 0.2, g.cell, now, lifted); if (!mini) GardeVedette.devant(cx, a.x, a.y, g.cell, st, Garde.VD.max, now, Garde.ready(st) ? t('Prêt!', 'Ready!') : ''); }
    if (lifted) rangDraw(u, a, now);
    if (!lifted && !mini) { const FA = Garde.FAM[u.k], fil = FA.board || FA.focus || FA.hour || FA.grow, tx0 = st.vd === u.k || (fil && sel !== i) ? '' : ruleTx(u, i); if (an.tx !== tx0) { an.tx = tx0; an.txT = now; } const tx = sel === i ? tx0 : '';   /* ceux dont le chiffre bouge sans arrêt (fil) ne le montrent que touchés. affichée un instant quand elle change, ou quand on touche le familier : en permanence, elle coupait la tête de tout le monde */
      if (tx && !asleep) { cx.font = '400 ' + Math.max(9, Math.round(g.cell * 0.21)) + 'px Lilita,system-ui,sans-serif'; cx.textAlign = 'center'; const tw = cx.measureText(tx).width + 8, bx = a.x + g.cell * 0.5 - tw / 2 - 3, by = a.y - g.ch * 0.5 + 4; cx.fillStyle = 'rgba(20,15,51,.9)'; rr(cx, bx - tw / 2, by - 8, tw, 14, 6); cx.fill(); cx.fillStyle = '#eafff2'; cx.fillText(tx, bx, by + 3.5); } }
    const temps = (k, c) => { cx.strokeStyle = '#17112e'; cx.lineWidth = 5; cx.beginPath(); cx.arc(a.x, a.y, g.cell * 0.46, 0, 7); cx.stroke(); cx.strokeStyle = k < 0.35 && Math.sin(now / 60) > 0 ? '#fff' : c; cx.lineWidth = 3; cx.beginPath(); cx.arc(a.x, a.y, g.cell * 0.46, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(0, Math.min(1, k))); cx.stroke(); };
    if (u.mark > 0) { temps(u.mark / Garde.MARK_T, '#5fe6ee'); vif(2, a.x, a.y, g.cell * 0.66, g.ch * 0.64, (i % 7) / 7) || etat('chaos', a.x, a.y, g.cell * (1.12 + 0.05 * Math.sin(now / 120)), now / 420, 0.95); }
    if (u.doom > 0) { const k = u.doom / Garde.DOOM_T, b = k < 0.3 ? Math.sin(now / 28) * 0.12 : Math.sin(now / 260) * 0.06; temps(k, '#ffb04a'); vif(5, a.x, a.y, g.cell * 0.62, g.ch * 0.62, (i % 7) / 7, 1 - k) || etat('marteau', a.x, a.y - g.cell * (0.34 + 0.5 * k), g.cell * (0.72 + 0.14 * k), b); }
    if (u.sick > 0) { vif(3, a.x, a.y, g.cell * 0.62, g.ch * 0.64, (i % 7) / 7) || etat('venin-rond', a.x, a.y, g.cell * (1.14 + 0.04 * Math.sin(now / 170)), Math.sin(now / 700) * 0.2, 0.92); if (!mini && Math.random() < 0.16) parts.push({x: a.x + (Math.random() - 0.5) * g.cell * 0.5, y: a.y, vx: 0, vy: -30, l: 0.6, m: 0.6, z: 2.6, c: '#9be06a', g: -15}); }
    if (u.bn > 0 && !mini && !lifted) { const b = 3 * Math.sin(now / 220); cx.fillStyle = '#7a4a1c'; cx.beginPath(); cx.ellipse(a.x - g.cell * 0.32, a.y - g.ch * 0.3 + b, 8, 6.4, 0, 0, 7); cx.fill(); cx.fillStyle = '#f2b35a'; cx.beginPath(); cx.ellipse(a.x - g.cell * 0.32, a.y - g.ch * 0.3 + b, 6.4, 4.9, 0, 0, 7); cx.fill(); cx.fillStyle = '#ffe2a8'; cx.beginPath(); cx.ellipse(a.x - g.cell * 0.34, a.y - g.ch * 0.33 + b, 2.6, 1.6, 0, 0, 7); cx.fill(); }
    if (u.weak && !lifted && !mini) { cx.font = '400 ' + Math.max(9, Math.round(g.cell * 0.16)) + 'px Lilita,system-ui,sans-serif'; cx.textAlign = 'center'; const tx = '−' + Math.round((1 - Garde.WEAK) * 100) + ' %', tw = cx.measureText(tx).width + 8, bx = a.x - g.cell * 0.5 + tw / 2 + 3, by = a.y - g.ch * 0.5 + 9; cx.fillStyle = 'rgba(8,10,16,.82)'; rr(cx, bx - tw / 2, by - 8, tw, 15, 7); cx.fill(); cx.fillStyle = '#9aa7b8'; cx.fillText(tx, bx, by + 3.5); }
    if (u.sleep > 0) vif(1, a.x, a.y, g.cell * 0.56, g.ch * 0.56, (i % 7) / 7) || etat('glace', a.x, a.y - g.cell * 0.04, g.cell * 1.16, 0, 0.94);
    if (st.hold && st.wave >= Garde.DU.dur && (u.sleep > 0 || u.sick > 0)) { const k = u.sleep > 0 ? u.sleep / Garde.DU.dodoT : u.sick / Garde.SICK_T, c = u.sleep > 0 ? '#9fd8ff' : '#9be06a'; cx.strokeStyle = '#120c33'; cx.lineWidth = 8.5; cx.beginPath(); cx.arc(a.x, a.y, g.cell * 0.46, 0, 7); cx.stroke(); cx.strokeStyle = k < 0.35 ? (Math.sin(now / 60) > 0 ? '#ff4a3a' : '#ffd23e') : c; cx.lineWidth = 5; cx.beginPath(); cx.arc(a.x, a.y, g.cell * 0.46, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, k)); cx.stroke(); }   /* le temps qu'il reste avant de perdre un rang */
    if (asleep) { cx.fillStyle = '#cfe9ff'; cx.font = '700 ' + Math.round(g.cell * 0.26) + 'px system-ui,sans-serif'; cx.textAlign = 'center'; const k = (now / 900) % 1; cx.globalAlpha = 1 - k; cx.fillText('z', a.x + g.cell * 0.22 + k * 6, a.y - g.cell * 0.3 - k * 14); cx.globalAlpha = 1; }
  }
  /* Ce que la règle du familier lui donne en ce moment, en clair (pastille du plateau et fiche) */
  function ruleTx(u, i) { const rl = Garde.rule(st, i), F = Garde.FAM[u.k]; return !rl ? '' : u.k === 'panda' ? '×' + (rl + 1) : F.solo ? '+' + Math.round((1 / F.solo - 1) * 100) + ' %' : F.odd ? '×' + F.odd : F.board ? '+' + Math.round(F.board * rl * 100) + ' %' : F.eat ? '+' + Math.round(F.eat * rl * 100) + ' %' : F.root ? '+' + Math.round(F.root * rl * 100) + ' %' : F.grow ? '+' + Math.round((st.ru[u.k] === 'mue' ? 0.08 : F.grow) * rl * 100) + ' %' : F.crowd ? t('Tous', 'All') : F.parity ? (rl === 1 ? t('Zone', 'Area') : t('Vite', 'Fast')) : F.focus ? '+' + Math.round(F.focus * rl * 100) + ' %' : F.drum ? (rl === (st.ru.lapin === 'roulement' ? 2 : 3) ? t('Boum', 'Boom') : '') : F.hour ? '+' + Math.round(F.hour * rl * 100) + ' %' : F.points ? '+' + Math.round((st.ru.boussole === 'rose' ? 0.42 : F.points) * rl * 100) + ' %' : F.flock ? (rl > 1 ? '×' + rl : '') : F.hue ? t(...HUE[rl].n) : ''; }
  /* Couleurs de Pigmente (Garde : hue) */
  const HUE = {1: {n: ['Fort', 'Strong'], c: '#ff6a5a'}, 2: {n: ['Froid', 'Cold'], c: '#6ab8ff'}, 3: {n: ['Vite', 'Fast'], c: '#ffd23e'}};
  function star(x, y, r) { cx.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, q = j % 2 ? r * 0.46 : r; cx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } cx.closePath(); cx.fill(); }
  function diamond(x, y, r) { cx.beginPath(); cx.moveTo(x, y - r); cx.lineTo(x + r * 0.8, y); cx.lineTo(x, y + r); cx.lineTo(x - r * 0.8, y); cx.closePath(); cx.fill(); }
  function hexA(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${Math.max(0, Math.min(1, a))})`; }
  /* Un monstre marche sur le chemin (GardeMap.monster) ; sa vie est écrite en dessous et baisse sous les coups. Le Reflet montre plutôt ce qu'il a encaissé. */
  let tideT = 0;   /* vague de Nacrelle en cours (1 à 0) */
  function drawFoe(f, now) {
    if (f.hp <= 0) return; const g = geo, k = g.k, p = foeAt(f), im = img(GardeMap.foe(f)), h = GardeMap.size(f) * k, sol = p.y + 20 * k, w = h * 0.42;
    if (f.type === 'o') { const q = GardeMap.glow('#ffd23e'), z = w * 3; cx.save(); cx.globalAlpha *= 0.55; cx.drawImage(q, p.x - z / 2, p.y - h * 0.3 - z / 2, z, z); cx.restore(); if (!mini && Math.random() < 0.18) parts.push({x: p.x, y: p.y - h * 0.3, vx: (Math.random() - 0.5) * 30, vy: -20, l: 0.4, m: 0.4, z: 3, c: '#ffe27a', sp: 2}); }   /* un coureur doré : il brille et sème des étincelles */
    if (f.type === 'x' && !mini) { const q = GardeMap.glow('#ff4a3a'), z = w * 3; cx.save(); cx.globalAlpha *= 0.7; cx.drawImage(q, p.x - z / 2, sol - z * 0.22, z, z * 0.44); cx.restore(); }   /* envoyé par le rival : une lueur rouge sous lui */
    if (f.type === 'e') { const q = GardeMap.glow('#ffb01e'), z = w * (3.7 + 0.25 * Math.sin(now / 170)); cx.save(); cx.globalAlpha *= 0.95; cx.drawImage(q, p.x - z / 2, sol - z * 0.24, z, z * 0.48); cx.strokeStyle = '#17112e'; cx.lineWidth = 4.5; cx.beginPath(); cx.ellipse(p.x, sol, w * 0.95, w * 0.36, 0, 0, 7); cx.stroke(); cx.strokeStyle = '#ffc93e'; cx.lineWidth = 2.5; cx.stroke(); cx.restore(); }   /* un Élite se voit de loin : cercle d'or au sol */
    /* au sol, sous le monstre : la flaque de venin, la tache d'encre, la brume du froid (peintes, écrasées pour être posées à plat) */
    const plat = (n, z, a, r) => { const q = img('assets/garde/tirs/' + n + '.webp'); if (!q) return; cx.save(); cx.globalAlpha *= a; cx.translate(p.x, sol); cx.scale(1, 0.42); if (r) cx.rotate(r); cx.drawImage(q, -z / 2, -z / 2, z, z); cx.restore(); };
    if (f.psnT > 0) { const q = img('assets/garde/tirs/fx-flaque.webp'), z = w * 2.7; if (q) { cx.save(); cx.globalAlpha *= Math.min(1, f.psnT * 2) * 0.92; cx.drawImage(q, p.x - z / 2, sol - z * 0.5, z, z); cx.restore(); } }
    if (f.inkT > 0) plat('fx-encre', w * 3.1, Math.min(1, f.inkT) * 0.9, f.id);
    if (f.slowT > 0) { const q = GardeMap.glow('#bfeaff'), z = w * 3.4, pu = 0.75 + 0.15 * Math.sin(now / 300 + f.id); cx.save(); cx.globalAlpha *= pu; cx.drawImage(q, p.x - z / 2, sol - z * 0.2, z, z * 0.4); cx.restore(); }
    GardeMap.monster(cx, GardeMap.sheet(f.type === 'p' && f._h > 0.15 ? img('assets/garde/boss/reflet-2.webp') || im : im, f, k * (mapL.a.d || 2), f.type === 'p' && f._h > 0.15), f, p.x, p.y, k, calme);
    if (f.sl > 0) for (let j = 0; j < f.sl; j++) { cx.fillStyle = '#17112e'; cx.fillRect(p.x - 11 + j * 4, p.y - h - 5, 3.4, 6.4); cx.fillStyle = '#d9f08a'; cx.fillRect(p.x - 10.4 + j * 4, p.y - h - 4.4, 2.2, 5.2); }
    /* venin : un nuage peint qui respire autour du monstre, et des bulles cernées qui montent et éclatent */
    if (f.psnT > 0) { const q = img('assets/garde/tirs/fx-venin.webp'), al = Math.min(1, f.psnT * 2); if (q) for (let j = 0; j < 2; j++) { const s = now / 900 + f.id * 1.7 + j * 2.6, z = h * (0.62 + 0.07 * Math.sin(s * 1.6)), x = p.x + Math.cos(s) * h * 0.2, y = p.y + h * (0.06 - j * 0.24) + Math.sin(s * 1.3) * h * 0.05; cx.save(); cx.globalAlpha *= al * (j ? 0.42 : 0.62); cx.translate(x, y); cx.rotate(Math.sin(s * 0.7) * 0.35 + j * 2); cx.drawImage(q, -z / 2, -z / 2, z, z); cx.restore(); }
      for (let j = 0; j < 3; j++) { const s = (now / 1100 + j / 3 + f.id * 0.37) % 1, z = h * (0.035 + 0.03 * ((j * 7 + f.id) % 3)) * Math.min(1, s * 4), x = p.x + Math.sin(f.id + j * 2.4 + s * 3) * h * 0.26, y = p.y + h * 0.1 - s * h * 0.95; cx.save(); cx.globalAlpha *= al * (s > 0.85 ? (1 - s) / 0.15 : 1); cx.fillStyle = '#a6ec4e'; cx.strokeStyle = '#1f3a12'; cx.lineWidth = Math.max(1, h * 0.018); cx.beginPath(); cx.arc(x, y, z, 0, 7); cx.fill(); cx.stroke(); cx.fillStyle = 'rgba(255,255,255,.85)'; cx.beginPath(); cx.arc(x - z * 0.3, y - z * 0.35, z * 0.28, 0, 7); cx.fill(); cx.restore(); } }
    if (f.rootT > 0) { const q = img(GardeTirs.src('panda')), z = Math.max(9, h * 0.2); for (let j = 0; j < 3; j++) { const a = now / 260 + j * 2.094; cx.save(); cx.translate(p.x + Math.cos(a) * h * 0.3, p.y - h * 0.8 + Math.sin(a) * h * 0.09); cx.rotate(a); if (q) cx.drawImage(q, -z / 2, -z / 2, z, z); cx.restore(); } }
  }
  const lifeAt = [];
  /* un petit monstre : une barre, montrée dès qu'il est blessé. Neuf chiffres empilés dans un chemin étroit ne se lisaient plus (film du 31 déc. 2026) ; restent en chiffres le premier de la file, les Élites, les boss et le Reflet */
  const barAt = [];   /* une barre qui tomberait sur une autre n'est pas dessinée : celle du plus avancé gagne */
  function foeBar(f) { if (f.type === 'o' || f.hp <= 0 || f.p < 0.02 || f.hp >= f.max) return; const g = geo, k = g.k, p = foeAt(f), w = Math.max(15, 28 * k), h = Math.max(3, 5 * k); if (barAt.some(o => Math.abs(o.x - p.x) < w * 0.8 && Math.abs(o.y - p.y) < h * 3)) return; barAt.push(p); const y = p.y + 21 * k, q = Math.max(0.04, f.hp / f.max); f._b = f._b == null ? 1 : Math.max(q, f._b - 0.03);
    cx.fillStyle = '#17112e'; rr(cx, p.x - w / 2 - 1.5, y - 1.5, w + 3, h + 3, h / 2 + 1.5); cx.fill(); cx.fillStyle = '#fff3c4'; rr(cx, p.x - w / 2, y, w * f._b, h, h / 2); cx.fill(); cx.fillStyle = q > 0.5 ? '#6fdc4a' : q > 0.25 ? '#ffc23a' : '#ff5a4a'; rr(cx, p.x - w / 2, y, w * q, h, h / 2); cx.fill(); }
  function vies(L) { let n = 0; barAt.length = 0; for (const f of L) { if (f.type === 'e' || f.type === 'b' || f.type === 'p') foeLife(f); else if (f.type !== 'o' && f.hp > 0 && !n && f.p >= 0.03) { n = 1; foeLife(f); } else foeBar(f); } }
  function foeLife(f) { if (f.hp <= 0.5 || f.p < 0.03) return; const g = geo, k = g.k, p = foeAt(f), big = f.type === 'b', ref = f.type === 'p', v = ref ? st.ref || 0 : f.hp, z0 = Math.max(ref || big ? 15 : 10.5, (ref || big ? 34 : f.type === 'e' ? 25 : 21) * k), z = z0 * (1 + (f._h || 0) * 0.18); f._v = f._v == null ? v : f._v + (v - f._v) * 0.3;
    const x = Math.max(18, Math.min(W - 18, p.x)), y0 = ref ? p.y - GardeMap.size(f) * k - 4 : p.y + 27 * k, y = big && lifeAt.some(o => o.big && Math.abs(o.x - x) < 46 && Math.abs(o.y - y0) < z0) ? y0 + z0 * 0.95 : y0, im = GardeMap.text(pui(f._v), z0, ref ? '#bfe9ff' : f._h > 0.35 ? '#ffd0b0' : '#fff', '#17112e', 'Lilita,system-ui,sans-serif', '', mapL.a.d), q = z / z0, hw = im.w * q / 2; if (f.type !== 'b' && !ref) { if (lifeAt.some(o => Math.abs(o.x - x) < (o.w + hw) * 0.72 && Math.abs(o.y - y) < z0 * 0.8)) return; } lifeAt.push({x, y, w: hw, big}); cx.drawImage(im, x - im.w * q / 2, y - im.h * q / 2, im.w * q, im.h * q); }
  function drawShot(s) {
    const g = geo, gh = ghostOf(s.id), f = st.foes.find(x => x.id === s.id) || (gh && gh.f), p = f ? foeAt(f) : s.tp; if (!p) return true; s.tp = p;
    const TI = GardeTirs.T[s.k]; if (TI) { const k = Math.min(1, s.l / TI.d), q = {x: p.x, y: p.y - (f ? GardeMap.size(f) * g.k * 0.35 : 0)}; { if (s.vide == null) { const L = mini ? shotsB : shots; let n = 0; for (const q of L) if (q !== s && q.vide === false) n++; s.vide = !s.cr && n >= (mini ? 4 : 7); }   /* au plus 7 objets peints en l'air : les autres coups gardent leur traînée, sinon ils cachaient les familiers */ const io = GardeTirs.nu(s.k) ? null : img(GardeTirs.src(s.k)); if (GardeGL.ok()) { const o = GardeTirs.vol(s, q, calme ? 1 : k, g.cell * (mini ? 0.85 : 0.84 + 0.055 * (s.rk || 1)), io, mini); if (o) objs.push(o); } else { cx.save(); GardeTirs.fly(cx, s, q, calme ? 1 : k, g.cell * (mini ? 0.85 : 0.84 + 0.055 * (s.rk || 1)), io, SHOT[s.k]); cx.restore(); } } if (k >= 1 || (TI.q && k > TI.q && !s.ok)) { if (!s.ok) { s.ok = 1; land(s, f, q); if (gh) ghostHit(gh); } } return k >= 1; }
    /* la traînée : sept points, de la couleur du familier (rien de flou, donc rien de lent) */
    s.dur = Math.max(s.dur, 0.3); if (!mini) { const k0 = Math.min(1, s.l / s.dur), arc = s.k === 'lion' ? 26 : 8; cx.fillStyle = SHOT[s.k]; for (let j = 7; j > 0; j--) { const q = Math.max(0, k0 - j * 0.035); cx.globalAlpha = (1 - j / 8) * 0.75; cx.beginPath(); cx.arc(s.x + (p.x - s.x) * q, s.y + (p.y - s.y) * q - Math.sin(q * Math.PI) * arc, (1 - j / 9) * 5.5, 0, 7); cx.fill(); } cx.globalAlpha = 1; }
    const k = Math.min(1, s.l / s.dur), x = s.x + (p.x - s.x) * k, y = s.y + (p.y - s.y) * k - Math.sin(k * Math.PI) * (s.k === 'lion' ? 26 : 8);
    cx.save(); cx.globalCompositeOperation = 'lighter';
    if (s.k === 'panda') { cx.translate(x, y); cx.rotate(s.l * 20); cx.fillStyle = '#ffe07a'; cx.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? 2.2 : 7.5, a = j * Math.PI / 4; cx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } cx.fill(); }
    else if (s.k === 'renard') { const q = cx.createRadialGradient(x, y, 0, x, y, 11); q.addColorStop(0, '#fff'); q.addColorStop(0.35, '#69d7ff'); q.addColorStop(1, 'rgba(60,120,255,0)'); cx.fillStyle = q; cx.beginPath(); cx.arc(x, y, 11, 0, 7); cx.fill(); }
    else if (s.k === 'axolotl') { cx.fillStyle = '#9be06a'; for (let j = 0; j < 3; j++) { cx.beginPath(); cx.arc(x + Math.sin(s.l * 40 + j * 2) * 5, y + Math.cos(s.l * 33 + j * 2) * 5, 3, 0, 7); cx.fill(); } }
    else if (s.k === 'lion') { cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#3b1d52'; cx.beginPath(); cx.arc(x, y, 9, 0, 7); cx.fill(); cx.fillStyle = '#c07be8'; cx.beginPath(); cx.arc(x - 2.5, y - 2.5, 4, 0, 7); cx.fill(); }
    else if (s.k === 'rhino') { cx.translate(x, y); cx.rotate(Math.atan2(p.y - s.y, p.x - s.x)); cx.fillStyle = '#ff9a5a'; cx.fillRect(-9, -3, 18, 6); cx.fillStyle = '#fff1dc'; cx.fillRect(4, -2, 5, 4); }
    else { cx.fillStyle = SHOT[s.k]; cx.beginPath(); cx.arc(x, y, s.k === 'panthere' ? 5 : 3.5, 0, 7); cx.fill(); }
    cx.restore();
    if (Math.random() < 0.7) parts.push({x, y, vx: 0, vy: 0, l: 0.22, m: 0.22, z: s.k === 'lion' ? 4 : 2.2, c: s.k === 'lion' ? '#8a4fb8' : SHOT[s.k], g: 0});
    if (k >= 1) { land(s, f, p); if (gh) ghostHit(gh); return true; } return false;
  }
  /* Le vent d'un boss va pousser une rangée : une bande claire, des chevrons qui filent dans le sens de la poussée, et le temps qui reste (un toucher sur la rangée la retient) */
  function drawPush(now) {
    const g = geo, q = st.push, y = g.by + q.r * g.ch, k = Math.max(0, q.t / Garde.PUSH_T), pu = 0.5 + 0.5 * Math.sin(now / 110);
    cx.save(); rr(cx, g.bx + 2, y + 2, g.bw - 4, g.ch - 4, 10); cx.fillStyle = `rgba(150,215,255,${0.36 + 0.14 * pu})`; cx.fill(); cx.clip();
    { const z = g.ch * 1.05, sp = z * 1.05, off = (now / 3.2) % sp; if (!vif(4, g.bx + g.bw / 2, y + g.ch / 2, g.bw / 2 * q.dir, g.ch * 0.56, q.r / 3)) for (let j = -1; j < g.bw / sp + 1; j++) etat('vent', q.dir > 0 ? g.bx + j * sp + off : g.bx + g.bw - j * sp - off, y + g.ch / 2 + Math.sin(now / 160 + j) * 3, z, 0, 0.85, q.dir); }
    cx.restore(); cx.strokeStyle = '#cfe9ff'; cx.lineWidth = mini ? 1.5 : 3; rr(cx, g.bx + 2, y + 2, g.bw - 4, g.ch - 4, 10); cx.stroke();
    cx.fillStyle = '#ffe9a8'; rr(cx, g.bx + 6, y + g.ch - (mini ? 5 : 8), Math.max(4, (g.bw - 12) * k), mini ? 2 : 4, 2); cx.fill();
  }
  /* Le plateau du rival : mêmes dessins que le mien, en petit (on échange st et geo le temps de le dessiner) */
  function drawRival(now) {
    const S0 = st, G0 = geo; st = duel.b; geo = geoB; mini = true;
    try { const g = geo; vusB = new Map(st.foes.map(f => [f.id, f])); ghostDraw(now, 1 / 60, true);
      files(st.foes); st.foes.filter(f => pathAt(f.p).y < g.by + g.bh).sort((a, b) => foeAt(a).y - foeAt(b).y).forEach(f => drawFoe(f, now));
      if (st.push) drawPush(now);
      dalSol(now); for (let i = 0; i < 15; i++) { const u = st.grid[i]; if (u) drawUnit(u, i, now); } dalHaut(now); fusDraw(now); rangsDraw(now);
      st.foes.filter(f => pathAt(f.p).y >= g.by + g.bh).sort((a, b) => foeAt(a).y - foeAt(b).y).forEach(f => drawFoe(f, now)); lifeAt.length = 0; vies(st.foes.slice().sort((a, b) => b.p - a.p));
      shotsB = shotsB.filter(q => { q.l += 1 / 60; return !drawShot(q); });
    } finally { st = S0; geo = G0; mini = false; }
  }
  const pathOf = (g, p) => { const G0 = geo; geo = g; try { return pathAt(p); } finally { geo = G0; } };
  /* Coupe un texte en lignes qui tiennent dans w (police déjà réglée sur cx) */
  function wrapTx(tx, w) { const L = []; let cur = ''; String(tx).replace(/ ([:;!?])/g, '\u00a0$1').replace(/(\d) (fois|times|secondes|seconds)/g, '$1\u00a0$2').split(' ').forEach(m => { const n = cur ? cur + ' ' + m : m; if (cur && cx.measureText(n).width > w) { L.push(cur); cur = m; } else cur = n; }); if (cur) L.push(cur); return L; }
  /* Le haut du corps d'un boss dans un rond (barre du milieu, bandeau à plusieurs boss) */
  function bossFace(k, x, y, r) { const im = img(GardeMap.boss(k)); cx.save(); cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fillStyle = '#2a1216'; cx.fill(); cx.clip(); if (im) { const sc = 2.35 * r / Math.max(im.naturalWidth, im.naturalHeight); cx.drawImage(im, x - im.naturalWidth * sc / 2, y - r * 1.12, im.naturalWidth * sc, im.naturalHeight * sc); } cx.restore(); cx.strokeStyle = '#ff7a6a'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.stroke(); }
  /* Barre du milieu d'un duel. Pendant le flot : la vague, la minuterie, les boss qui viennent. Pendant le Reflet : ce que chaque camp envoie aux boss de l'autre. Pendant les boss : ceux des deux camps face à face. */
  function drawBar(now) {
    const g = geo, d = duel, A = d.a, B = d.b, q0 = g.bar / BAR, bw = Math.min(W - 158, 270) / q0, x = 0, y = 0, mid = BAR / 2; cx.save(); cx.translate((W - bw * q0) / 2, g.barY); cx.scale(q0, q0);
    /* un panneau épais cerclé de bronze, comme le reste de l'interface (avant : un rectangle gris et plat) */
    const cad = img('assets/garde/ui/ardoise.webp'); if (cad) { cx.fillStyle = '#17112e'; rr(cx, x - 6, y - 6, bw + 12, BAR + 14, 7); cx.fill(); GardeMoments.cadre(cx, cad, x - 4, y - 4, bw + 8, BAR + 9, 34, 11); cx.fillStyle = 'rgba(23,17,46,.42)'; rr(cx, x + 4, y + 4, bw - 8, BAR - 7, 5); cx.fill(); } else {
    cx.fillStyle = '#17112e'; rr(cx, x - 4, y - 4, bw + 8, BAR + 11, 17); cx.fill(); { const q = cx.createLinearGradient(0, y - 2, 0, y + BAR + 3); q.addColorStop(0, '#ffe08a'); q.addColorStop(0.45, '#c9822e'); q.addColorStop(1, '#7a4416'); cx.fillStyle = q; } rr(cx, x - 1.5, y - 1.5, bw + 3, BAR + 3, 14.5); cx.fill();
    { const q = cx.createLinearGradient(0, y, 0, y + BAR); q.addColorStop(0, '#3b3a92'); q.addColorStop(1, '#1f1d55'); cx.fillStyle = q; } rr(cx, x + 1.5, y + 1.5, bw - 3, BAR - 3, 12); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.13)'; rr(cx, x + 5, y + 4, bw - 10, 7, 4); cx.fill();
    }
    cx.textBaseline = 'middle';
    if (d.ph === 'ref') { const sh = Garde.refShare(d.wave);
      /* deux camps qui poussent : mes dégâts en bleu, les siens en rouge, et la limite qui bouge */
      const a = (A.ref + d.rest.a) * sh, b = (B.ref + d.rest.b) * sh, r = a + b > 0 ? a / (a + b) : 0.5; d.jr = d.jr == null ? 0.5 : d.jr + (r - d.jr) * 0.12; const jx = x + 10, jw = bw - 20, m = jx + jw * Math.max(0.08, Math.min(0.92, d.jr)), pu = 0.5 + 0.5 * Math.sin(now / 90);
      cx.textAlign = 'center'; cx.font = '400 13px Lilita,system-ui,sans-serif'; cx.fillStyle = '#fff'; cx.fillText(t('Reflet', 'Reflection') + ' · ' + Math.max(0, Math.ceil(d.pt)), x + bw / 2, y + 13);
      cx.font = '400 15px Lilita,system-ui,sans-serif'; cx.textAlign = 'left'; cx.fillStyle = '#7fd8ff'; cx.fillText(pui(a), jx + 2, y + 13); cx.textAlign = 'right'; cx.fillStyle = '#ff8f80'; cx.fillText(pui(b), jx + jw - 2, y + 13);
      cx.fillStyle = '#17112e'; rr(cx, jx - 2, y + 22, jw + 4, 15, 7.5); cx.fill(); cx.save(); rr(cx, jx, y + 24, jw, 11, 5.5); cx.clip(); cx.fillStyle = '#35a8ff'; cx.fillRect(jx, y + 24, m - jx, 11); cx.fillStyle = '#ff5a4a'; cx.fillRect(m, y + 24, jx + jw - m, 11); cx.fillStyle = 'rgba(255,255,255,.35)'; cx.fillRect(jx, y + 24, jw, 4); cx.restore();
      cx.fillStyle = '#fff'; rr(cx, m - 2.5 - pu, y + 20, 5 + pu * 2, 19, 3); cx.fill(); }
    else if (d.ph === 'boss' && banner && banner.kinds) { /* le bandeau d'abord, la barre ensuite : les deux textes se croisaient */ }
    else if (d.ph === 'boss') { const sum = S0 => S0.foes.reduce((n, f) => n + (f.type === 'b' ? Math.max(0, f.hp) + (f.pow === 'scission' && !f.half && f.hp > 0 ? f.max * 0.6 : 0) : 0), 0), hw = (bw - 30) / 2,   /* celui qui se dédouble compte déjà ses deux moitiés : la barre ne remonte pas d'un coup */
       sa = sum(A), sb = sum(B); bt.a = Math.max(bt.a, sa); bt.b = Math.max(bt.b, sb);
      const side = (S0, v, tot, x0, lab, right) => { const done = v <= 0, tx = done ? (S0.bossLeak ? (d.kinds.length > 1 ? t('Passés', 'Escaped') : t('Passé', 'Escaped')) : d.kinds.length > 1 ? t('Battus', 'Beaten') : t('Battu', 'Beaten')) : pui(v), k = tot > 0 ? Math.min(1, v / tot) : 0;
        const me = !right, C = me ? ['#35a8ff', '#7fd8ff'] : ['#ff5a4a', '#ff8f80']; const lg = 'l' + (me ? 'a' : 'b'); bt[lg] = bt[lg] == null || bt[lg] < k ? k : bt[lg] + (k - bt[lg]) * 0.05;
        cx.font = '400 13px Lilita,system-ui,sans-serif'; cx.fillStyle = C[1]; cx.textAlign = right ? 'right' : 'left'; cx.fillText(lab, right ? x0 + hw : x0, y + 13);
        cx.font = '400 15px Lilita,system-ui,sans-serif'; cx.fillStyle = done ? (S0.bossLeak ? '#ff8a7a' : '#8ff09a') : '#fff'; cx.textAlign = right ? 'left' : 'right'; cx.fillText(tx, right ? x0 : x0 + hw, y + 13);
        cx.fillStyle = '#17112e'; rr(cx, x0 - 2, y + 22, hw + 4, 15, 7.5); cx.fill(); cx.save(); rr(cx, x0, y + 24, hw, 11, 5.5); cx.clip(); const part = (q, c) => { cx.fillStyle = c; cx.fillRect(right ? x0 + hw - hw * q : x0, y + 24, hw * q, 11); }; part(bt[lg], '#fff3c4'); part(k, C[0]); cx.fillStyle = 'rgba(255,255,255,.32)'; cx.fillRect(x0, y + 24, hw, 4); cx.restore(); };
      side(A, sa, bt.a, x + 11, t('Toi', 'You'), false); side(B, sb, bt.b, x + bw - 11 - hw, t('Rival', 'Rival'), true); }
    else { bt.a = bt.b = 0; bt.la = bt.lb = null; const run = d.ph === 'run', K = run ? d.kinds : d.nextK;
      cx.textAlign = 'left'; cx.fillStyle = '#f1ecdf'; cx.font = '400 14px Lilita,system-ui,sans-serif'; cx.fillText(t('Vague', 'Wave') + ' ' + (run ? d.wave : d.wave + 1), x + 12, mid - (run ? 3 : 0));
      if (K.length === 1) { const nb = t(...BOSS[K[0]].n), room = bw / 2 - 68; cx.textAlign = 'right'; cx.font = '700 11px system-ui,sans-serif'; cx.fillStyle = '#ffb4a8'; if (cx.measureText(nb).width <= room) cx.fillText(nb, x + bw - 39, mid - (run ? 3 : 0)); }
      K.slice(0, 3).forEach((kd, j) => bossFace(kd, x + bw - 21 - j * 30, mid - (run ? 3 : 0), 13));
      if (run) { const sec = Math.max(0, Math.ceil(d.pt)), low = sec <= 10; cx.textAlign = 'center'; cx.font = '400 19px Lilita,system-ui,sans-serif'; cx.fillStyle = low ? '#ff8a6a' : '#ffe9a8'; cx.fillText(Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), x + bw / 2, mid - 3);
        const tl = Math.max(0, Math.min(1, d.pt / d.wt)); cx.fillStyle = 'rgba(255,255,255,.13)'; rr(cx, x + 12, y + BAR - 8, bw - 24, 4, 2); cx.fill(); if (tl > 0.01) { cx.fillStyle = low ? '#ff8a6a' : '#ffd98a'; rr(cx, x + 12, y + BAR - 8, (bw - 24) * tl, 4, 2); cx.fill(); } }
      else { cx.textAlign = 'center'; cx.font = '700 12.5px system-ui,sans-serif'; cx.fillStyle = '#9fb0c8'; cx.fillText(t('Prépare-toi', 'Get ready'), x + bw / 2, mid); } }
    cx.textBaseline = 'alphabetic'; cx.restore();
    /* le Reflet nourrit les boss d'en face : des étincelles partent de chaque Reflet vers le portail de l'autre camp */
    if (d.ph === 'ref' && now - refAt > 170) { refAt = now; const fa = A.foes.find(f => f.type === 'p'), fb = B.foes.find(f => f.type === 'p');
      if (fa && A.ref > 0) { const p = pathAt(fa.p), q = pathOf(geoB, 0); parts.push({orb: 1, x: p.x, y: p.y - g.pw * 0.5, x1: q.x, y1: q.y, l: 0.6, m: 0.6, c: '#8fe3ff'}); }
      if (fb && B.ref > 0) { const p = pathOf(geoB, fb.p), q = pathAt(0); parts.push({orb: 1, x: p.x, y: p.y, x1: q.x, y1: q.y, l: 0.6, m: 0.6, c: '#ff9a8a'}); } }
  }
  function draw(now, dt) {
    const g = geo; cx.clearRect(0, 0, W, H); cx.save(); if (shake > 0.3) { cx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.86; } else shake = 0;
    if (duel && geoB) drawRival(now);
    const from = drag && drag.on ? drag.i : sel;
    if (from >= 0 && st.grid[from]) for (let i = 0; i < 15; i++) { const mg = Garde.canMerge(st, from, i); if (!mg && !Garde.canEat(st, from, i) && !(Garde.canSwap(st, from, i) && (drag && drag.on || Garde.FAM[st.grid[from].k].swap))) continue; const a = slotXY(i), k = 0.5 + 0.5 * Math.sin(now / 130); cx.strokeStyle = mg ? `rgba(255,233,168,${0.5 + 0.5 * k})` : `rgba(140,210,255,${0.3 + 0.3 * k})`; cx.lineWidth = 3; rr(cx, a.x - g.cell / 2 + 3, a.y - g.ch / 2 + 3, g.cell - 6, g.ch - 6, 9); cx.stroke(); }
    if (sel >= 0 && st.grid[sel] && !(drag && drag.on)) { const a = slotXY(sel); cx.strokeStyle = '#fff'; cx.lineWidth = 2; rr(cx, a.x - g.cell / 2 + 3, a.y - g.ch / 2 + 3, g.cell - 6, g.ch - 6, 9); cx.stroke(); }
    if (tideT > 0) { tideT -= 1 / 60; const n = 44, h = (1 - tideT) * 1.25; for (let j = 0; j < n; j++) { const p = h - j * 0.005; if (p < 0 || p > 1) continue; const a = pathAt(1 - p), k = (1 - j / n) * Math.min(1, tideT * 4); cx.fillStyle = `rgba(${j < 5 ? '235,250,255' : '110,205,255'},${(j < 5 ? 0.3 : 0.16) * k})`; cx.beginPath(); cx.ellipse(a.x, a.y, g.pw * 0.5, g.pw * 0.36, 0, 0, 7); cx.fill(); } }
    (st.pools || []).forEach(q => { const a = pathAt(q.p), k = Math.min(1, q.t), y = a.y + g.pw * 0.12;
      if (q.trap) { const b = 0.5 + 0.5 * Math.sin(now / 160); const w = g.pw * 0.86, h = w * 0.625, r = g.pw * (0.2 + 0.05 * b); cx.globalAlpha = k; cx.drawImage(GardeFx.trou(), a.x - w / 2, y - h / 2, w, h); cx.globalAlpha = k * (0.55 + 0.45 * b); cx.drawImage(GardeFx.grain('#ffb43a'), a.x - r, y - r * 0.8, r * 2, r * 1.6); cx.globalAlpha = 1; return; }
      const w = g.pw * 1.16, h = w * 0.575, im = GardeFx.flaque(q.k === 'abeille' ? '#f5a81c' : '#c8752a'); cx.globalAlpha = 0.92 * k; cx.drawImage(im, a.x - w / 2, y - h / 2, w, h); for (let j = 0; j < 3; j++) { const u = (now / 1100 + j / 3) % 1, r = g.pw * 0.07 * Math.sin(u * Math.PI); cx.globalAlpha = k * (1 - u); cx.drawImage(q.k === 'abeille' ? GardeFx.goutte('#ffc93e') : GardeFx.nuage(3, j), a.x + (j - 1) * g.pw * 0.26 - r, y - u * g.pw * 0.3 - r, r * 2, r * 2); } cx.globalAlpha = 1; });
    vus = new Map(st.foes.map(f => [f.id, f])); ghosts = ghosts.filter(q => q.die < 0.22); ghostDraw(now, dt, false); mortsDraw(now, dt);
    files(st.foes); st.foes.filter(f => pathAt(f.p).y < g.by + g.bh).sort((a, b) => foeAt(a).y - foeAt(b).y).forEach(f => drawFoe(f, now));
    if (st.push) drawPush(now);
    dalSol(now); for (let i = 0; i < 15; i++) { const u = st.grid[i]; if (!u || (drag && drag.on && drag.i === i)) continue; /* pendant qu'on en tient un, ceux qui ne vont pas avec lui s'effacent */ const pale = drag && drag.on && st.grid[drag.i] && !Garde.canMerge(st, drag.i, i) && !Garde.canEat(st, drag.i, i) && !Garde.canSwap(st, drag.i, i); drawUnit(u, i, now); if (pale) { const a = slotXY(i); cx.fillStyle = 'rgba(38,34,62,.6)'; rr(cx, a.x - g.cell / 2 + 2, a.y - g.ch / 2 + 2, g.cell - 4, g.ch - 4, 9); cx.fill(); } }
    if (st.vd === 'panda') GardeVedette.chaine(cx, (st.ch || []).map(i => ({i, ...slotXY(i)})), g.cell, now, st.ciel);
    if (st.vd === 'panthere') { const n = st.grid.filter(u => u && u.k === 'panthere').length; if (n) GardeVedette.compte(cx, g.bx + g.bw / 2, g.by + g.bh + g.cell * 0.32, g.cell, n, st.jus, img(plSrc('panthere')), now); }
    if (st.met) { const a = slotXY(st.met.i), k = Math.max(0, st.met.t / Garde.MET_T), R0 = g.cell * 0.46; cx.fillStyle = `rgba(255,90,60,${0.2 + 0.16 * Math.sin(now / 70)})`; rr(cx, a.x - g.cell / 2 + 2, a.y - g.ch / 2 + 2, g.cell - 4, g.ch - 4, 9); cx.fill(); vif(0, a.x, a.y, g.cell * 0.68, g.ch * 0.7, (st.met.i % 7) / 7) || etat('cible', a.x, a.y, g.cell * (1.05 + 0.75 * k), now / 500 * (1.6 - k));
      cx.font = '400 ' + Math.round(g.cell * 0.3) + 'px Lilita,system-ui,sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = 'rgba(20,6,4,.9)'; const tx = Math.ceil(st.met.t) + ''; cx.strokeText(tx, a.x, a.y - g.ch * 0.5 - 3); cx.fillStyle = '#ffd0b8'; cx.fillText(tx, a.x, a.y - g.ch * 0.5 - 3); }
    st.foes.filter(f => pathAt(f.p).y >= g.by + g.bh).sort((a, b) => foeAt(a).y - foeAt(b).y).forEach(f => drawFoe(f, now));
    /* les chiffres de vie : d'abord les boss et ceux qui sont le plus avancés ; un chiffre qui tomberait sur un autre n'est pas dessiné */
    lifeAt.length = 0; vies(st.foes.slice().sort((a, b) => (b.type === 'b') - (a.type === 'b') || b.p - a.p));
    shots = shots.filter(s => { s.l += dt; return !drawShot(s); });
    if (st.vd && from >= 0 && st.grid[from] && !(st.br > 0)) { const v = Garde.starAt(st); if (v >= 0 && v !== from) for (let i = 0; i < 15; i++) if (i !== v && Garde.canMerge(st, from, i)) { const a = slotXY(i), pres = Garde.around(v).includes(i), rdy = Garde.ready(st); GardeVedette.aide(cx, a.x, a.y - g.ch * 0.42, g.cell, pres ? (rdy ? t('Embrase', 'Ignite') : '+' + Math.min(Garde.VD.max - st.fl, st.grid[i].rk + 1)) : '−' + Garde.VD.far, pres); } }
    /* au-dessus d'une fusion possible : les voisins qui recevront l'élan s'allument */
    if (duel && drag && drag.on && st.grid[drag.i]) { const j = slotAt(drag.x, drag.y); if (j >= 0 && j !== drag.i && Garde.canMerge(st, drag.i, j)) { const B = slotXY(j); Garde.around(j).forEach(v => { if (v === drag.i || !st.grid[v]) return; const a = slotXY(v); GardeFusion.promis(cx, B, a, g.cell, now); }); } }
    if (drag && drag.on && st.grid[drag.i]) drawUnit(st.grid[drag.i], drag.i, now, {x: drag.x, y: drag.y - g.ch * 0.3});
    /* mélange normal : en lumière ajoutée, tout devenait blanc sur le sable clair */
    const CG = GardeGL.ok();
    for (const p of parts) { p.l -= dt; const a = Math.max(0, p.l / p.m);
      if (p.gl) { GardeGL.q({...p.gl, k: 1 - a}); continue; }
      if (p.bou) { etat('bouclier', p.x, p.y, g.cell * (0.9 + (1 - a) * 0.7), 0, a * 1.6); continue; }
      if (p.vol) { const k = 1 - a, x = p.x + (p.x1 - p.x) * k, y = p.y + (p.y1 - p.y) * k - Math.sin(k * Math.PI) * g.cell * 0.7, k2 = Math.min(1, k + 0.05), x2 = p.x + (p.x1 - p.x) * k2, y2 = p.y + (p.y1 - p.y) * k2 - Math.sin(k2 * Math.PI) * g.cell * 0.7; if (CG) GardeGL.q({t: 'comete', x, y, w: g.cell * 1.05, h: g.cell * 0.36, r: Math.atan2(y2 - y, x2 - x), c: p.c, d: p.d, s: p.s, k: 0.2}); else { cx.fillStyle = p.c; cx.beginPath(); cx.arc(x, y, g.cell * 0.16, 0, 7); cx.fill(); } if (p.l <= 0 && CG) TIR_FX.gl({t: 'gerbe', f: 1, x: p.x1, y: p.y1, w: g.cell * 1.3, h: g.cell * 1.3, c: p.c, d: p.d, s: p.s}, 0.26); continue; }
      if (CG && !p.orb && !p.shard && !p.cer) {   /* tout le reste passe aussi par la carte graphique : souffles, fumée, éclats filants */
        if (p.ring) GardeGL.q({t: 'souffle', x: p.x, y: p.y, w: p.r * 1.12, h: p.r * 1.12, k: 1 - a, c: p.c, s: (p.r * 7 % 10) / 10, a: Math.min(0.9, 0.35 + p.w * 0.1)});
        else if (p.puf) { p.n = p.n == null ? Math.random() : p.n; const r = p.r * 2; GardeGL.q({t: 'fumee', x: p.x, y: p.y - (1 - a) * 8, w: r, h: r, k: 1 - a, c: '#efe8fa', d: '#a095c4', s: p.n}); }
        else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; if (p.sp === 2) { if (p.c !== '#ffffff') { const z = p.z * (0.9 + (1 - a) * 0.5); GardeGL.q({t: 'lueur', x: p.x, y: p.y, w: z * 2, h: z * 2, c: p.c, a}); GardeGL.q({t: 'gerbe', f: 1, x: p.x, y: p.y, w: z * 1.15, h: z * 1.15, k: 0.12 + (1 - a) * 0.5, c: '#fff6d8', d: p.c, s: 0.4}); } } else { const v = Math.hypot(p.vx, p.vy), z = p.sp === 3 ? p.z : p.z * 1.5; GardeGL.q({t: 'trait', x: p.x, y: p.y, w: z * (1.3 + Math.min(2.4, v / 90)) * (0.5 + a * 0.5), h: z * 0.85, r: Math.atan2(p.vy, p.vx), k: 1 - a, c: /^rgba\(40/.test(p.c) ? '#7a5ab0' : p.c}); } }
        continue; }
      if (p.cer) { const e = 1 - a * a * a, r = p.r * e, w = 4 + 11 * a; cx.globalAlpha = Math.min(1, a * 2.2); cx.strokeStyle = '#17112e'; cx.lineWidth = w + 4; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 7); cx.stroke(); cx.strokeStyle = p.c; cx.lineWidth = w; cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = w * 0.3; cx.stroke(); }   /* grand anneau : net, il traverse tout le plateau sans le salir */
      else if (p.ring) { const r = p.r * (1 - a * a * a) * 1.12; cx.globalAlpha = Math.min(1, a * 1.5) * Math.min(0.85, 0.3 + p.w * 0.08); cx.drawImage(GardeFx.onde(p.c), p.x - r, p.y - r, r * 2, r * 2); }
      else if (p.imp) { const r = p.r, n = (1 - a) * GardeFx.NC, im = GardeFx.choc(p.c, n); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = Math.min(1, a * 2.2); cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.drawImage(im, -r, -r, r * 2, r * 2); cx.restore();  }
      else if (p.puf) { cx.globalCompositeOperation = 'source-over'; const k = 1 - a, r = p.r * (1.25 + k * 0.75); p.n = p.n == null ? (p.x * 7 | 0) % 3 : p.n; cx.globalAlpha = Math.min(1, a * 1.8); cx.drawImage(GardeFx.nuage(k * GardeFx.NB, p.n), p.x - r, p.y - k * 9 - r, r * 2, r * 2);  }
      else if (p.orb) { const k = 1 - a, e = k * k * (3 - 2 * k), x = p.x + (p.x1 - p.x) * e, y = p.y + (p.y1 - p.y) * e - Math.sin(k * Math.PI) * 22; cx.globalAlpha = 0.95; cx.fillStyle = p.c; cx.beginPath(); cx.arc(x, y, 3.2, 0, 7); cx.fill(); cx.globalAlpha = 0.35; cx.beginPath(); cx.arc(x, y, 7.5, 0, 7); cx.fill(); }
      else if (p.shard) { const k = 1 - a, e = k * k, tx = Math.max(28, W / 2 - 172), ty = H - 112, x = k < 0.3 ? p.x + (p.sx - p.x) * (k / 0.3) : p.sx + (tx - p.sx) * ((k - 0.3) / 0.7) ** 2, y = k < 0.3 ? p.y + (p.sy - p.y) * (k / 0.3) : p.sy + (ty - p.sy) * ((k - 0.3) / 0.7) ** 2; cx.globalAlpha = 0.95; cx.fillStyle = '#8fe3ff'; diamond(x, y, 4 - e * 1.5); }
      else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; cx.globalAlpha = Math.min(1, a * 1.6); if (p.sp === 1) { const l = p.z * (3 + a * 5), w = l * 0.3; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.drawImage(GardeFx.trait(p.c), -l * 0.6, -w / 2, l, w); cx.restore(); } else if (p.sp === 2) { const r = p.z * (0.8 + a * 1.5); cx.drawImage(GardeFx.etoile(p.c), p.x - r, p.y - r, r * 2, r * 2); } else { const r = p.z * (0.9 + a * 1.3); cx.drawImage(GardeFx.grain(p.c), p.x - r, p.y - r, r * 2, r * 2); } } }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; GardeGL.pose(cx, W, H, now, Math.min(1.5, qual)); ondeDraw(now); dalHaut(now); fusDraw(now); rangsDraw(now); motsBoss(now);   /* par-dessus les attaques : le rang et le geste à faire restent toujours lisibles */ objs.forEach(o => o(cx)); objs.length = 0; parts = parts.filter(p => p.l > 0); if (parts.length > 420) parts.splice(0, parts.length - 420);
    for (const x of texts) if (x.dm) { x.l -= dt; const a = Math.max(0, x.l / x.m), z = x.z * (x.cr ? 1 + Math.max(0, a - 0.8) * 2.4 : 1), Y = x.y - (1 - a) * (x.cr ? 18 : 8), im = GardeMap.text(x.s, x.z, x.c, x.cr ? '#5a2404' : '#17112e', 'Lilita,system-ui,sans-serif', x.cr ? 'rgba(255,154,30,.5)' : '', g.d || 2), k = z / x.z, X = Math.max(im.w * k / 2 - 1, Math.min(W - im.w * k / 2 + 1, x.x)); cx.globalAlpha = Math.min(1, a * 2.6); cx.drawImage(im, X - im.w * k / 2, Y - im.b * k, im.w * k, im.h * k); }
    for (const x of texts) { if (x.dm) continue; x.l -= dt; const a = Math.max(0, x.l / x.m), y = x.y - (1 - a) * 26, sc = a > 0.85 ? 1 + (a - 0.85) * 3 : 1; cx.globalAlpha = Math.min(1, a * 6); cx.font = `400 ${Math.round(x.z * sc * Math.min(1, 0.4 + a * 4))}px Lilita,system-ui,sans-serif`; cx.textAlign = 'center'; if (x.pil) { const w = cx.measureText(x.s).width + 14, h = x.z + 7; cx.fillStyle = '#17112e'; rr(cx, x.x - w / 2 - 2, y - x.z * 0.82 - 5, w + 4, h + 4, h / 2 + 2); cx.fill(); cx.fillStyle = x.pil; rr(cx, x.x - w / 2, y - x.z * 0.82 - 3, w, h, h / 2); cx.fill(); } cx.lineWidth = 3; cx.strokeStyle = 'rgba(0,0,0,.75)'; if (!x.pil) cx.strokeText(x.s, x.x, y); cx.fillStyle = x.c; cx.fillText(x.s, x.x, y); }
    cx.globalAlpha = 1; texts = texts.filter(x => x.l > 0);
    forts = forts.filter(f => { const q = (now - f.t) / 850; if (q >= 1) return false; if (q >= 0) { const a = slotXY(f.i); GardeMoments.plus(cx, a.x, a.y, g.cell, q, f.mot && GardeMap.text(t('Plus fort!', 'Power up!'), Math.round(g.cell * 0.3), '#fff', '#a0480a', 'Lilita,system-ui,sans-serif', '', g.d || 2)); } return true; });
    if (fin && !fin.nul && duel) GardeMoments.verdict(cx, W / 2, g.barY + g.bar / 2, (now - fin.t) / 1000, fin.c === 'b', W, H, (s, z) => GardeMap.text(s, z, '#fff', '#17112e', 'Lilita,system-ui,sans-serif', '', mapL.a.d), fin.c === 'b' ? t('Victoire!', 'Victory!') : t('Défaite', 'Defeat'), img('assets/garde/ui/ruban-' + (fin.c === 'b' ? 'v' : 'd') + '.webp'));
    if (fin && !fin.nul) { const G = fin.c === 'b' ? geoB : g; GardeMoments.portail(cx, G.bx + G.bw / 2, G.by - G.cell * 0.1, G.cell, (now - fin.t) / 1000); }
    if (bub && st.grid[bub.i]) { bub.l -= dt; const a = {x: W - 52, y: g.by + g.bh + g.ch * 1.62}, al = Math.min(1, bub.l * 3, (2.2 - bub.l) * 6);   /* sous le plateau, du côté du héros : jamais sur une case */ cx.globalAlpha = Math.max(0, al); cx.font = '700 12.5px system-ui,sans-serif'; const w = cx.measureText(bub.s).width + 18, x = Math.max(6, Math.min(W - w - 6, a.x - w / 2)), y = a.y - g.ch * 0.95;
      cx.fillStyle = '#fff'; rr(cx, x, y - 13, w, 26, 11); cx.fill(); cx.beginPath(); cx.moveTo(a.x - 6, y + 12); cx.lineTo(a.x, y + 20); cx.lineTo(a.x + 6, y + 12); cx.fill(); cx.fillStyle = '#1b2130'; cx.textAlign = 'left'; cx.textBaseline = 'middle'; cx.fillText(bub.s, x + 9, y + 0.5); cx.textBaseline = 'alphabetic'; cx.globalAlpha = 1; if (bub.l <= 0) bub = null; } else bub = null;
    if (duel && geoB && !(fin && !fin.nul) && !(banner && banner.kinds && banner.l / banner.m > 0.12)) drawBar(now);
    if (duel && !fin && (duel.ph === 'pre' || duel.ph === 'next') && geoB && !vsT && duel.nextK.length && !pop) GardeMoments.boule(cx, W / 2, g.barY + g.bar / 2, duel.wt - duel.pt, duel.wt, Object.keys(BOSS), duel.nextK, bossFace, (s, z) => GardeMap.text(s, z, '#fff', '#17112e', 'Lilita,system-ui,sans-serif', '', g.d || 2), k => t(...BOSS[k].n));
    if (banner) { banner.l -= dt; const k = banner.l / banner.m, a = Math.min(1, k * 5, (1 - k) * 7), y = geoB ? g.barY + g.bar / 2 : Math.max(110, g.top * 0.55);   /* en duel : sur la barre du milieu, entre les deux chemins, pour ne cacher aucun familier */ cx.globalAlpha = Math.max(0, a);
      const K = banner.kinds || (banner.boss ? [banner.boss] : null), band = h => { const cb = img('assets/garde/ui/ardoise.webp'); if (cb) { const bw = Math.min(W - 10, 460), bx = (W - bw) / 2; cx.fillStyle = '#17112e'; rr(cx, bx - 2, y - h / 2 - 3, bw + 4, h + 8, 6); cx.fill(); GardeMoments.cadre(cx, cb, bx, y - h / 2 - 1, bw, h + 3, 34, 15); cx.fillStyle = 'rgba(74,14,26,.74)'; rr(cx, bx + 9, y - h / 2 + 8, bw - 18, h - 15, 5); cx.fill(); return; } cx.fillStyle = 'rgba(30,6,10,.9)'; cx.fillRect(0, y - h / 2, W, h); cx.fillStyle = '#ff5a5a'; cx.fillRect(0, y - h / 2, W, 2); cx.fillRect(0, y + h / 2 - 2, W, 2); };
      const more = banner.add > 0 ? '+' + pui(banner.add) + ' ' + t('de vie, par le Reflet de ton rival', 'health, from your rival’s Reflection') : '';
      if (K && K.length === 1) { const B = BOSS[K[0]], im = img(GardeMap.boss(K[0])), h = geoB ? 76 : 92; band(h);   /* le nom et quoi faire, rien d'autre : trois lignes ne se lisaient pas en plein combat */
        const iw = h * 1.45, tx = iw + 12, tw = W - tx - 24, nmB = t(...B.n), gB = t(...B.g); if (im) cx.drawImage(im, 4 + (1 - Math.min(1, (1 - k) * 5)) * -90, y - iw * 0.56, iw, iw);
        const ecr = (tx2, z, c, yy) => { cx.font = '400 ' + z + 'px Lilita,system-ui,sans-serif'; const w = cx.measureText(tx2).width; if (w > tw) cx.font = '400 ' + (z * tw / w).toFixed(1) + 'px Lilita,system-ui,sans-serif'; cx.textAlign = 'left'; cx.lineJoin = 'round'; cx.lineWidth = 4; cx.strokeStyle = '#17112e'; cx.strokeText(tx2, tx, yy); cx.fillStyle = c; cx.fillText(tx2, tx, yy); };
        ecr(nmB, 23, '#fff', y - 3); ecr(gB, 18, '#ffd23e', y + 22); }
      else if (K) { cx.font = '700 11.5px system-ui,sans-serif'; const up = !!more && cx.measureText(more).width < W - 84, rh = K.length > 2 ? 36 : 39, h = 26 + K.length * rh + (more && !up ? 18 : 2), top = y - h / 2; band(h); cx.textBaseline = 'middle';   /* la vie ajoutée par le Reflet du rival : sur la ligne du titre si elle y tient */
        if (up) { cx.textAlign = 'right'; cx.fillStyle = '#8fe3ff'; cx.fillText(more, W - 12, top + 15); }
        cx.textAlign = 'left'; cx.fillStyle = '#ffb4a8'; cx.font = '700 12px system-ui,sans-serif'; cx.fillText(K.length + ' ' + t('boss', 'bosses'), 14, top + 15);
        K.forEach((kd, j) => { const B = BOSS[kd], yy = top + 25 + j * rh + rh / 2, sl = Math.min(0, (1 - Math.min(1, (1 - k) * 5 - j * 0.35)) * -60); bossFace(kd, 30 + sl, yy, 15);
          cx.textAlign = 'left'; cx.font = '400 14.5px Lilita,system-ui,sans-serif'; cx.fillStyle = '#fff'; cx.fillText(t(...B.n), 54, yy - 8); cx.font = '600 12px system-ui,sans-serif'; cx.fillStyle = '#ffd9d2'; cx.fillText(t(...B.g), 54, yy + 9); });
        if (more && !up) { cx.textAlign = 'center'; cx.fillStyle = '#8fe3ff'; cx.font = '700 11.5px system-ui,sans-serif'; cx.fillText(more, W / 2, top + h - 12); } cx.textBaseline = 'alphabetic'; }
      else { cx.font = '400 26px Lilita,system-ui,sans-serif'; cx.textAlign = 'center'; cx.lineWidth = 5; cx.strokeStyle = 'rgba(0,0,0,.7)'; cx.strokeText(banner.s, W / 2, y + (geoB ? 9 : 0)); cx.fillStyle = '#ffe9a8'; cx.fillText(banner.s, W / 2, y + (geoB ? 9 : 0)); }
      cx.globalAlpha = 1; if (banner.l <= 0) banner = null; }
    const boss = st.foes.find(f => f.type === 'b'); if (boss && !duel && !(banner && banner.boss)) { const B = BOSS[boss.pow || boss.look || 'meute'], bw = Math.min(W - 28, 380), x = (W - bw) / 2, y = Math.max(76, g.top - 74); cx.fillStyle = 'rgba(8,10,14,.78)'; rr(cx, x - 6, y - 6, bw + 12, 40, 12); cx.fill();
      cx.font = '400 13px Lilita,system-ui,sans-serif'; cx.textAlign = 'left'; cx.fillStyle = '#fff'; cx.fillText(t(...B.n), x, y + 8); cx.textAlign = 'right'; cx.fillStyle = '#ffb4a8'; cx.font = '700 12px system-ui,sans-serif'; cx.fillText(pui(boss.hp), x + bw, y + 8);
      cx.fillStyle = '#3a1418'; rr(cx, x, y + 15, bw, 10, 5); cx.fill(); cx.fillStyle = '#ff5a5a'; rr(cx, x, y + 15, Math.max(8, bw * boss.hp / boss.max), 10, 5); cx.fill(); }
    if (tipK && !pop && !(duel && duel.ph === 'boss') && !(banner && (banner.boss || banner.kinds))) { cx.font = '400 15px Lilita,system-ui,sans-serif'; const mw = Math.min(W - 24, Math.max(230, g.bw + 40), 350), L = wrapTx(t(...TIPS[tipK]), mw - 20).slice(0, 3), tw = Math.max(...L.map(l => cx.measureText(l).width)) + 22, th = 14 + L.length * 17, x = (W - tw) / 2, y = Math.max(6, (geoB ? g.barY - 6 : g.top - 12) - th), k = 0.5 + 0.5 * Math.sin(now / 260);   /* seul : dans le ciel, au-dessus de mon chemin ; en duel : juste au-dessus de la barre du milieu */
      cx.fillStyle = '#17112e'; rr(cx, x - 3, y - 3, tw + 6, th + 7, 16); cx.fill(); cx.fillStyle = '#4b46b8'; rr(cx, x, y, tw, th, 13); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.14)'; rr(cx, x + 3, y + 3, tw - 6, 8, 5); cx.fill(); cx.strokeStyle = `rgba(255,217,110,${0.55 + 0.45 * k})`; cx.lineWidth = 2; rr(cx, x, y, tw, th, 13); cx.stroke();
      cx.fillStyle = '#fff'; cx.textAlign = 'center'; L.forEach((l, j) => cx.fillText(l, W / 2, y + 20 + j * 17));
      if (tipK === 'm' && tipPair && !(drag && drag.on)) { const a = slotXY(tipPair[0]), b = slotXY(tipPair[1]), u = (now / 900) % 1, e = u * u * (3 - 2 * u); cx.strokeStyle = `rgba(255,217,138,${0.5 + 0.45 * k})`; cx.lineWidth = 2.5; cx.setLineDash([6, 5]); [a, b].forEach(q => { rr(cx, q.x - g.cell / 2 + 3, q.y - g.ch / 2 + 3, g.cell - 6, g.ch - 6, 9); cx.stroke(); }); cx.setLineDash([]);
        cx.fillStyle = '#ffe9a8'; cx.globalAlpha = 1 - u * 0.6; cx.beginPath(); cx.arc(a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, 5.5, 0, 7); cx.fill(); cx.globalAlpha = 1; } }
    if (duel && !fin && !calme) { const m = st.foes.reduce((x, f) => f.type === 'p' ? x : Math.max(x, f.p), 0); alerte += ((m > 0.62 ? Math.min(1, (m - 0.62) / 0.25) : 0) - alerte) * 0.08; if (alerte > 0.3 && scr === 'play') GardeSons.danger(); if (alerte > 0.03) { const v = alerte * (0.2 + 0.16 * Math.sin(now / 95)), q = cx.createRadialGradient(W / 2, g.by + g.bh / 2, H * 0.16, W / 2, g.by + g.bh / 2, H * 0.5); q.addColorStop(0, 'rgba(255,30,30,0)'); q.addColorStop(1, `rgba(255,30,30,${v})`); cx.fillStyle = q; cx.fillRect(0, g.barY || 0, W, H); } }   /* un monstre approche de la porte : le bord rougit et bat */
    { const q = (performance.now() - entree) / 1000; if (q >= 0 && q < 1.5) { const v = q < 0.15 ? q / 0.15 : 1 - (q - 0.15) / 1.35, w = cx.createRadialGradient(W / 2, H / 2, H * 0.12, W / 2, H / 2, H * 0.62); w.addColorStop(0, `rgba(30,4,30,${0.12 * v})`); w.addColorStop(1, `rgba(60,4,24,${0.72 * v})`); cx.fillStyle = w; cx.fillRect(0, 0, W, H); } }
    if (white > 0) { white -= dt; cx.fillStyle = `rgba(255,244,214,${Math.max(0, white) * 0.7})`; cx.fillRect(0, 0, W, H); }
    if (redFlash > 0) { redFlash -= dt; const q = cx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.75); q.addColorStop(0, 'rgba(255,0,0,0)'); q.addColorStop(1, `rgba(255,40,40,${Math.max(0, redFlash)})`); cx.fillStyle = q; cx.fillRect(0, 0, W, H); }
    cx.restore();
  }
  function hudSync() {
    const q = s => el.querySelector(s), c = Garde.cost(st), h = {w: st.wave, l: st.lives, s: st.shards, c, f: Garde.free(st).length, sp: speed, lv: st.deck.map(k => Garde.lvOf(st, k) + (st.sur && st.sur[k] > 0 ? 'f' : '')).join() + (st.surN || 0), n: st.left.length + st.foes.length};
    if (duel) { const l2 = Math.max(0, duel.b.lives), rl = rival.deck.map(k => Garde.lvOf(duel.b, k)), rc = Math.round(Math.min(1, duel.b.hc || 0) * 50) * 2; if (rl.join() !== hud.rl) el.querySelectorAll('.gx-rd u').forEach((u, i) => { const m = Garde.lvCost(duel.b, rival.deck[i]) == null; u.textContent = m ? 'M' : rl[i]; u.classList.toggle('m', m); }); h.rl = rl.join(); if (rc !== hud.rc) q('.gd-ra').style.setProperty('--p', rc + '%'); h.rc = rc;
      if (hud.l2 != null && l2 < hud.l2) rvEmo(['pleure', 'surpris', 'fache', 3], 0.7); if (hud.l != null && h.l < hud.l) rvEmo(['rire', 'pouce'], 0.45); if (l2 !== hud.l2) q('.gd-hearts.rv').innerHTML = [0, 1, 2].map(i => `<i class="${i < l2 ? 'on' : ''}">${icon('heart', 15)}</i>`).join(''); h.l2 = l2; }
    else if (h.w !== hud.w || h.n !== hud.n) q('.gd-wave').innerHTML = h.w ? `${t('Vague', 'Wave')} ${h.w}<i>${h.n ? h.n + ' ' + (h.n > 1 ? t('monstres', 'monsters') : t('monstre', 'monster')) : t('Vague nettoyée', 'Wave cleared')}</i>` : t('Prépare-toi', 'Get ready');
    if (h.l !== hud.l) q(duel ? '.gd-hearts.me' : '.gd-hearts').innerHTML = [0, 1, 2].map(i => `<i class="${i < st.lives ? 'on' : ''}">${icon('heart', duel ? 15 : 18)}</i>`).join('');
    if (h.s !== hud.s) { const b = q('.gd-sh b'); b.textContent = fmt(h.s); if (hud.s != null && h.s > hud.s) { b.classList.remove('gd-bump'); void b.offsetWidth; b.classList.add('gd-bump'); } }
    if (h.s !== hud.s || h.c !== hud.c || h.f !== hud.f) { const b = q('.gd-inv'); b.querySelector('b').textContent = h.f ? c : t('Plein', 'Full'); b.classList.toggle('plein', !h.f); b.classList.toggle('no', !h.f || st.shards < c); }
    /* la carte qui rapporterait le plus, parmi celles qu'on peut payer : elle bat (31 déc. 2026, deux testeurs : « il ne renforce jamais ») */
    if (h.s !== hud.s || h.lv !== hud.lv || !(tm % 1 > 0.1)) { let bk = '', bv = 5; st.deck.forEach(k => { const lc = Garde.lvCost(st, k); if (lc == null || st.shards < lc) return; const v = st.grid.reduce((n, u) => n + (u && u.k === k ? u.rk : 0), 0) * (Garde.FAM[k].d > 3 ? 1 : 0.5); if (v > bv) { bv = v; bk = k; } }); if (bk !== h.bk) h.bk = bk; el.querySelectorAll('.gd-up').forEach(b => b.classList.toggle('bon', b.dataset.k === bk)); }
    if (h.s !== hud.s || h.lv !== hud.lv) el.querySelectorAll('.gd-up').forEach(b => { const k = b.dataset.k, lc = Garde.lvCost(st, k), mx = lc == null, feu = mx && st.sur && st.sur[k] > 0, pr = mx ? Garde.surCost(st) : lc; b.querySelector('i').textContent = mx ? 'MAX' : t('Niv.', 'Lv.') + ' ' + Garde.lvOf(st, k); b.querySelector('b').textContent = pr; b.classList.toggle('no', !feu && st.shards < pr); b.classList.toggle('max', mx); b.classList.toggle('feu', !!feu); if (mx) b.setAttribute('aria-label', t('Déchaîner', 'Unleash') + ' ' + nm(k)); });
    if (h.sp !== hud.sp && !duel) q('.gd-spd').textContent = '×' + speed;
    { const hb = q('.gd-hb'), pc = Math.round(st.hc * 100); if (hb && pc !== hud.hc) { hb.style.setProperty('--p', pc + '%'); hb.classList.toggle('ok', st.hc >= 1); hb.querySelector('em').textContent = st.hc >= 1 ? t('Prêt', 'Ready') : pc + t('\u00a0%', '%'); h.hc = pc; } else h.hc = hud.hc; }
    hud = h;
  }
  function loop(now) {
    if (!st || !cv) return; raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); if (!vsT && now - t00 > 4000) lagWatch(now - last); last = now; if (document.hidden || !geo) return;
    if (slowmo > 0) slowmo -= dt;
    const fini = () => duel ? duel.over : st.over;
    if (!fini() && (!pop || duel) && !vsT) { acc += dt * speed * (slowmo > 0 ? 0.25 : 1); let n = 0; while (acc >= 1 / 60 && n++ < 8) { if (duel) Garde.duelStep(duel, 1 / 60); else Garde.step(st, 1 / 60); acc -= 1 / 60; events(); if (fini()) break; } }
    if (duel && !st.over && duel.ph === 'run' && duel.pt < 5) { const n = Math.ceil(duel.pt); if (n !== sndAt.bat && n > 0) { sndAt.bat = n; GardeSons.fin(n); } }
    if (!pop && (tipT -= dt) <= 0) { tipT = 0.35; const k = tipPick(); if (k !== tipK) { tipK = k; tipFor = 0; tipSync(); if (k === 'e') setTimeout(() => tutDone('e'), 7000); if (k === 'c') setTimeout(() => tutDone('c'), 9000); } else if (k === 'u') tipSync(); }
    if ((tipK === 'i' || tipK === 'd' || tipK === 'r' || tipK === 'w') && !pop && (tipFor += dt) > (tipK === 'r' ? 6 : 9)) tutDone(tipK);   /* ces trois-là s'effacent après quelques secondes de lecture */
    draw(now, dt); hudSync(); { const m = el.querySelector('.gw-mid'); if (m) m.classList.toggle('off', !!(banner && banner.kinds)); }
    if (fini() && scr === 'play') { const won = !!duel && duel.win === 'a'; st.over = true; scr = 'end'; clearTimeout(holdT); drag = null; popClose(); { const p = el.querySelector('.gx-emo'); if (p) p.remove(); } rvEmoAt = 0; rvEmo(won ? [1, 'pleure', 'pouce'] : [1, 'pouce'], 0.8, 1600); { fin = {t: now, c: !duel ? 'a' : won ? 'b' : 'a', nul: calme || (!!duel && duel.win === 'draw')}; banner = null; const vide = (S0, G) => { const G0 = geo; geo = G; S0.foes.forEach(f => { const p = pathAt(f.p); poussiere(p.x, p.y, geo.cell * 0.8, 3); }); S0.foes = []; geo = G0; }; vide(st, geo); if (duel && geoB) vide(duel.b, geoB); ghosts = []; shots = []; shotsB = []; el.classList.add('gw-fin'); if (won) sauts(90); finT = setTimeout(end, fin.nul ? 900 : GardeMoments.FIN); } sfx(won ? 'win' : 'lose'); music(won ? 'victory' : 'calm'); }
  }
  /* Écran de fin : ce que chaque familier du groupe a infligé pendant la partie (et le héros, s'il a frappé) */
  function dmgTable(S0) {
    const L = S0.deck.map(k => [k, S0.dm[k] || 0]); if (S0.dm.hero > 0) L.push(['hero', S0.dm.hero]); L.sort((a, b) => b[1] - a[1]); const mx = Math.max(1, L[0][1]);
    return `<div class="gd-dmg"><small>${t('Dégâts de tes familiers', 'Your familiars’ damage')}</small>${L.map(([k, v]) => `<div class="gd-dl"><span class="gd-di">${k === 'hero' ? heroIc(S0.hero, 16) : `<img src="${plSrc(k)}" alt="">`}</span><b>${E(k === 'hero' ? t('Héros', 'Hero') : nm(k))}</b><i><u style="width:${v > 0 ? Math.max(4, Math.round(100 * v / mx)) : 0}%;background:${k === 'hero' ? '#ffd98a' : col(k)}"></u></i><em>${fmt(v)}</em></div>`).join('')}</div>`;
  }
  function end() {
    clearTimeout(finT); if (!st || !el || el.querySelector('.gd-end')) return; el.classList.remove('gw-fin');
    if (duel) { const o = ls(), R = duelRec(), win = duel.win === 'a', nul = duel.win === 'draw', lv2 = essai ? R.lv : Math.max(0, Math.min(10, R.lv + (win ? (duel.a.lives >= Garde.LIVES ? 2 : 1) : nul ? 0 : -1))), w = Math.max(1, st.wave), A = duel.a, B = duel.b;
      if (essai) o.duel = {...R}; else o.duel = {lv: lv2, w: R.w + (win ? 1 : 0), l: R.l + (win || nul ? 0 : 1)}; lsPut(o);
      const gain = essai ? null : gfPlay({res: win ? 'win' : nul ? 'draw' : 'loss', wave: w, deck: A.deck, wins: o.duel.w}), pts = essai ? 0 : gpasPlay({res: win ? 'win' : nul ? 'draw' : 'loss', wave: w}); if (gain || pts) save();
      const B0 = win || nul || essai ? null : GardeBilan.dire(A, B, nm), cons = B0 ? `<div class="gx-cons">${B0.presque ? `<b>${E(t(...B0.presque))}</b>` : ''}<p>${icon('bulb', 24)}<span>${E(t(...B0.fait))}</span></p></div>` : '';
      const line = (lab, x, y) => `<div class="gd-vsl"><b>${x}</b><span>${lab}</span><b>${y}</b></div>`;
      el.insertAdjacentHTML('beforeend', `<div class="gd-pop gd-end${win ? ' win' : nul ? '' : ' lose'}"><div class="gd-sheet">${campRv(k => Garde.lvOf(B, k))}<div class="gx-rib"><span><img src="emb/${win ? 'cup' : 'tower'}.webp" alt=""></span><h3>${win ? t('Victoire!', 'Victory!') : nul ? t('Égalité', 'Draw') : t('Défaite', 'Defeat')}</h3></div>${campMe(k => Garde.lvOf(A, k))}
        <p class="gd-role">${win ? t('Le Refuge de ton rival est tombé à la vague', 'Your rival’s Refuge fell on wave') : nul ? t('Les deux Refuges sont tombés à la vague', 'Both Refuges fell on wave') : t('Ton Refuge est tombé à la vague', 'Your Refuge fell on wave')} ${w}.</p>${cons}
        ${essai ? `<p class="gd-role">${t('Partie d’essai : pas de récompense, et ton rang ne bouge pas.', 'Trial battle: no reward, and your rank stays the same.')}</p>` : gainBox(gain, pts, win ? o.duel.w : 0)}
        ${dmgTable(A)}
        <div class="gd-vs"><div class="gd-vsh"><b>${t('Toi', 'You')}</b><span></span><b>${E(t(...RIVAL[rival.sty].n))}</b></div>${line(t('Monstres battus', 'Monsters beaten'), A.kills, B.kills)}${line(t('Monstres envoyés', 'Monsters sent'), duel.sent.a, duel.sent.b)}${line(t('Vies restantes', 'Lives left'), Math.max(0, A.lives), Math.max(0, B.lives))}</div>
        <p class="gd-next"><small>${lv2 > R.lv ? t('Ton prochain rival est plus fort', 'Your next rival is stronger') : lv2 < R.lv ? t('Ton prochain rival est plus facile', 'Your next rival is easier') : t('Ton prochain rival', 'Your next rival')}</small><b>${E(rivalNm(rivalSty(o.duel.w), lv2))}</b></p>
        <div class="gd-acts"><button class="gd-go" data-g="duel">${essai ? t('Réessayer', 'Try again') : win ? t('Rival suivant', 'Next rival') : t('Revanche', 'Rematch')}</button><button class="gd-sec" data-g="home">${t('Revenir à mon groupe', 'Back to my party')}</button></div></div></div>`); if (gain && gain.chest) chestShow(gain);
      return; }
    const w = Math.max(0, st.wave - 1), o = ls(), rec = w > (+o.best || 0); if (rec) { o.best = w; lsPut(o); }
    const gain = gfPlay({res: 'solo', wave: w, deck: st.deck}), pts = gpasPlay({res: 'solo', wave: w}); if (gain || pts) save();
    el.insertAdjacentHTML('beforeend', `<div class="gd-pop gd-end"><div class="gd-sheet"><h3>${t('Le Refuge est tombé', 'The Refuge has fallen')}</h3><p class="gd-big">${t('Tu as tenu', 'You held for')} <b>${w}</b> ${w > 1 ? t('vagues', 'waves') : t('vague', 'wave')}</p>
      <p class="gd-role">${rec ? t('Nouveau record!', 'New best!') : t('Record : vague', 'Best: wave') + ' ' + (+o.best || 0)} · ${st.kills} ${t('monstres battus', 'monsters beaten')}</p>
      ${gainBox(gain, pts)}
      ${dmgTable(st)}
      <div class="gd-acts"><button class="gd-go" data-g="play">${t('Rejouer', 'Play again')}</button><button class="gd-sec" data-g="home">${t('Changer mes Runes', 'Change my Runes')}</button></div></div></div>`);
  }

  /* ---------- Doigt ---------- */
  const pt = e => { const r = cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
  function down(e) { const em = el.querySelector('.gx-emo'); if (em) { em.remove(); return; } if (fin && scr === 'end' && performance.now() - fin.t > 500) return end(); if (!st || st.over) return; const p = pt(e), i = slotAt(p.x, p.y); if (i >= 0 && Garde.hold(st, i)) { sel = -1; return; } if (i >= 0 && !st.grid[i] && sel >= 0 && doSwap(sel, i)) return; if (i < 0 || !st.grid[i]) { sel = -1; return; } if (Garde.wake(st, i)) { sel = -1; return; } try { cv.setPointerCapture(e.pointerId); } catch (x) {} drag = {i, x: p.x, y: p.y, x0: p.x, y0: p.y, on: false};
    clearTimeout(holdT); }
  function move(e) { if (!drag) return; const p = pt(e); drag.x = p.x; drag.y = p.y; if (!drag.on && Math.hypot(p.x - drag.x0, p.y - drag.y0) > 9) { drag.on = true; clearTimeout(holdT); } }
  function doMerge(a, b) {
    if (!Garde.canMerge(st, a, b)) return false; const r0 = st.grid[b].rk, two = !!st.grid[a]; Garde.merge(st, a, b); if (st.grid[a] && st.grid[b] && two && st.grid[b].rk === r0) { sfx('reroll'); buzz(14); sel = -1; return true; } const p = slotXY(b), u = st.grid[b]; fus['a' + b] = performance.now(); if (calme) ringFx(p.x, p.y, geo.cell * 1.1, '#ffe9a8', 5); if (u.rk >= 4 || calme) float(t('Rang', 'Rank') + ' ' + u.rk + (u.rk >= 5 ? '!' : ''), p.x, p.y - geo.ch * 0.82, '#ffe9a8', u.rk >= 5 ? 18 : 15); buzz(u.rk >= 5 ? [15, 30, 25] : 14); if (u.rk >= 3) shake = Math.max(shake, u.rk >= 5 ? 5 : 2);
    sel = -1; tutDone('m'); if (u.rk >= 4 && Math.random() < 0.4) say(b, 'merge'); return true;
  }
  function doSwap(a, b) {
    if (!Garde.canSwap(st, a, b)) return false; const ua = st.grid[a], ub = st.grid[b]; Garde.swap(st, a, b); [ua, ub].forEach(u => { if (u) { const an = anim.get(u); if (an) an.born = performance.now() - 120; } });
    [a, b].forEach(i => { const p = slotXY(i); ringFx(p.x, p.y, geo.cell * 0.7, '#8cd2ff', 3); }); sfx('card'); buzz(10); sel = -1; return true;
  }
  function doEat(a, b) { if (!Garde.canEat(st, a, b)) return false; Garde.eat(st, a, b); sfx('slam'); buzz(16); sel = -1; return true; }
  function up(e) {
    clearTimeout(holdT); if (!drag) return; const d = drag, p = pt(e), i = slotAt(p.x, p.y); drag = null; if (!st || st.over) return;
    /* celui qu'on tient décide (Garde.drop) ; sur une case vide, seul le Rouillard se déplace */
    const go = (a, b) => { const w = st.grid[b] ? Garde.drop(st, a, b) : 'swap'; return w === 'merge' ? doMerge(a, b) : w === 'eat' ? doEat(a, b) : w === 'swap' ? doSwap(a, b) : false; };
    if (d.on) { if (i >= 0 && i !== d.i && !go(d.i, i)) sfx('tick'); return; }
    if (sel >= 0 && sel !== d.i) { if (!st.grid[sel] || !go(sel, d.i)) sel = d.i; } else sel = sel === d.i ? -1 : d.i;
  }
  /* Appui long sur une carte du bas (là où on renforce) : la fiche du familier et son talent, en lecture seule ; la partie attend. Demande du propriétaire, 28 déc. 2026 : pas sur le plateau, où le doigt sert à glisser. */
  let heldAt = 0;
  function upDown(e) { const b = e.target.closest && e.target.closest('.gd-up'); clearTimeout(holdT); if (!b || scr !== 'play' || !st || st.over || pop) return; const k = b.dataset.k;
    holdT = setTimeout(() => { if (scr !== 'play' || !st || st.over || pop) return; let i = -1; st.grid.forEach((u, j) => { if (u && u.k === k && (i < 0 || u.rk > st.grid[i].rk)) i = j; }); heldAt = Date.now(); sel = -1; buzz(12); sfx('card'); tutDone('i'); tree(k, {i}); }, 480); }
  const upEnd = () => clearTimeout(holdT);
  function click(e) {
    const b = e.target.closest('[data-g]'); if (!el) return; if (el.querySelector('.gd-fam.menu') && !e.target.closest('.gd-fam.menu')) { famMenuX(); if (!b) return; } if (!b) return; const a = b.dataset.g;
    if (a === 'up' && Date.now() - heldAt < 900) return;   /* le doigt qui se relève après l'appui long ne renforce pas */
    if (a === 'pop-x') { if (e.target === b || b.classList.contains('gd-px')) popClose(); return; }
    if (a === 'vs-x') return vsHide();
    if (a === 'cof-o') return chestOpen();
    if (a === 'cof-x') { sfx('coin'); const c = el.querySelector('.gx-cofre'); if (c) c.remove(); return; }
    if (a === 'pause') return st && !st.over ? pauseShow() : home();
    if (a === 'give0') { if (vsT) return vsHide(); return st && !st.over ? giveShow() : home(); }
    if (a === 'give') { popClose(); if (duel && !duel.over) { duel.a.over = true; } return; }
    if (a === 'resume') { sfx('card'); return popClose(); }
    if (a === 'rival') { if (duel && st && !st.over && !vsT) rivalShow(); return; }
    if (a === 'emo-p') return emoPanel();
    if (a === 'mute') { const o = ls(); o.mute = o.mute ? 0 : 1; lsPut(o); emoPanel(); emoPanel(); return; }
    if (a === 'emo') { const p = el.querySelector('.gx-emo'); if (p) p.remove(); const n = performance.now(); if (n - emoAt < 2500) return; emoAt = n; const k = b.dataset.e || '', m = +b.dataset.m || 0; emoSay('me', k, m); rvEmo(k === 'pouce' || k === 'coeur' ? ['pouce', 'coeur', 2] : k === 'rire' ? ['fache', 'rire'] : k === 'fache' ? ['rire', 'surpris'] : k ? ['rire', 'pouce', 'coeur'] : [m, 'pouce'], 0.65, 1300); return; }
    if (a === 'close') return close();
    if (a === 'maison') { close(); setRoot('village'); render(); Village.open('house'); hSync(); return; }
    if (a === 'quit' || a === 'home') return home();
    if (a === 'essai') return essaiShow(b.dataset.k);
    if (a === 'essai-go') { popClose(); return play(true, b.dataset.k || 'renard'); }
    if (a === 'play' || a === 'duel') { if (!st && (pickSet || []).length !== 5) { sfx('tick'); return; } return play(a === 'duel', a === 'duel' && !!st && essai); }
    if (a === 'fam') return famMenu(b);
    if (a === 'feedq') { const k = b.dataset.k, r = gfFeed(k); if (!r) return sfx('tick'); save(); sfx(r.up ? 'levelup' : 'coin'); keepList(home); const c = el.querySelector(`.gd-fam [data-g="fam"][data-k="${k}"]`); famMenu(c, true); if (r.up) c.insertAdjacentHTML('beforeend', `<strong class="gb-plus">${t('Niv.', 'Lv.')} ${r.lv}</strong>`); return; }
    if (a === 'pick') { const k = b.dataset.k, i = pickSet.indexOf(k), inPop = !!b.closest('.gd-pop'); if (i < 0 && pickSet.length > 4) return choixGo(k);
      if (i >= 0) pickSet.splice(i, 1); else pickSet.push(k);
      if (pickSet.length === 5) deckSave(); sfx('lock'); popClose(); keepList(home); if (inPop) tree(k); return; }
    if (a === 'repl') { const k = b.dataset.k, o = b.dataset.o; if (pickSet.includes(o) && !pickSet.includes(k)) return choixVole(k, o); return choixFin(); }
    if (a === 'choix-non') { sfx('card'); return choixFin(); }
    if (a === 'tree') { if (b.classList.contains('gm-ar')) sfx('card'); return tree(b.dataset.k); }
    if (a === 'tab') { const O = ['shop', 'fam', 'combat', 'hero'], d = Math.sign(O.indexOf(b.dataset.t) - O.indexOf(tab)); tab = b.dataset.t; choix = null; sfx('card'); return tabGo(d); }
    if (a === 'stab') { stab = b.dataset.t; sfx('card'); return tree(b.dataset.k, liveAt); }
    if (a === 'pass') { sfx('card'); return passShow(); }
    if (a === 'passg') { const n = +b.dataset.n, o = gpasTake(n), y = el.querySelector('.gp-l').scrollTop; if (!o) return sfx('tick'); sfx('coin'); buzz(15); home(); passShow(y); const c = el.querySelector(`.gp-c.jeu[data-n="${n}"]`); if (c) c.insertAdjacentHTML('beforeend', `<strong class="gb-plus">${o.food.length ? gfImg(o.food[0][0], 22) + ' +' + o.food[0][1] : goldIc(22) + ' +' + o.gold}</strong>`); return; }
    if (a === 'passe') { const o = gpasEgg(+b.dataset.n), y = el.querySelector('.gp-l').scrollTop; if (!o) return sfx('tick'); sfx('coin'); if (o.egg) return eggHatch(o.egg); home(); passShow(y); return; }
    if (a === 'egg') { sfx('card'); return eggAsk(+b.dataset.i); }
    if (a === 'eggbuy') { const k = bqHatch(+b.dataset.i); if (!k) return sfx('tick'); sfx('coin'); return eggHatch(k); }
    if (a === 'hatch') return eggTap(b);
    if (a === 'bqgift' || a === 'bqfood') { const r = a === 'bqgift' ? bqGift() : bqFood(); if (!r) return sfx('tick'); sfx('coin'); buzz(15); const y = el.querySelector('.gb-in').scrollTop; home(); el.querySelector('.gb-in').scrollTop = y; if (a === 'bqgift') return chestShow({food: [r], gold: 0}, t('Cadeau du jour', 'Daily gift')); const c = el.querySelector(`[data-g="${a}"]`); if (c) c.insertAdjacentHTML('beforeend', `<em class="gb-plus">${gfImg(r[0], 22)} +${r[1]}</em>`); return; }
    if (a === 'bqad') { bqRefresh().then(ok => { if (ok && el && tab === 'shop') { sfx('reroll'); home(); } }); return; }
    if (a === 'food') { sfx('card'); return foodPop(b.dataset.f); }
    if (a === 'swapf') { if (gfSwap(b.dataset.f)) { sfx('coin'); save(); keepList(home); foodPop(b.dataset.f); } else sfx('tick'); return; }
    if (a === 'feed') { const k = b.dataset.k, r = gfFeed(k); if (!r) { sfx('tick'); return; } save(); sfx(r.up ? 'levelup' : 'coin'); if (r.up) buzz([20, 30, 40]); keepList(home); const sh = el.querySelector('.gd-pop .gd-sheet'), y = sh ? sh.scrollTop : 0; popClose(); tree(k); const s2 = el.querySelector('.gd-pop .gd-sheet'); if (s2) { s2.scrollTop = y; if (r.up) s2.querySelector('.gd-feed').classList.add('gd-lvup'); } feedFx(k, r.up); return; }
    if (a === 'deck') { const o = ls(); o.di = +b.dataset.i || 0; lsPut(o); pickSet = null; sfx('card'); if (choix && deck().includes(choix)) return choixFin(); return home(); }
    /* toucher une Rune montre son effet ; si son étage est ouvert, elle est aussi gravée */
    if (a === 'rune') { const k = b.dataset.k, x = b.dataset.r, sh = el.querySelector('.gd-pop .gd-sheet'), y = sh ? sh.scrollTop : 0, back = () => { const z = el.querySelector('.gd-pop .gd-sheet'); if (z) z.scrollTop = y; }; runeV = x; if (scr === 'play' || liveAt || locked(k)) { sfx('card'); tree(k, liveAt); return back(); }
      const o = ls(), m = /(5|10)([ab])$/.exec(x), n = Garde.RUNES[k].includes(x) ? 0 : m ? (m[1] === '5' ? 1 : 2) : 3;
      if (n === 3 || famLvl(k) < TLV[n]) { sfx('card'); tree(k); return back(); }
      if (n) { const c = trOf(k); c[n - 1] = m[2]; o.tr = {...(o.tr || {}), [k]: c.join('')}; } else { const ru = runes(); ru[k] = x; o.ru = ru; }
      lsPut(o); sfx('lock'); keepList(home); tree(k); return back(); }
    if (!st || st.over) return;
    if (a === 'hero') { if (st && Garde.heroCast(st)) { buzz([20, 30, 40]); tutDone('h'); } else sfx('tick'); return; }
    if (a === 'spawn') { const i = Garde.spawn(st); if (i >= 0) { GardeSons.appel(); if (st.grid.filter(Boolean).length >= 2) tutDone('s'); } else sfx('tick'); }
    else if (a === 'up' && Garde.lvCost(st, b.dataset.k) == null) { if (Garde.surge(st, b.dataset.k)) { sfx('xmult', 2); buzz([20, 30, 40]); } else sfx('tick'); }
    else if (a === 'up') { if (Garde.upgrade(st, b.dataset.k)) { GardeSons.renforce(); tutDone('u'); const haut = st.grid.reduce((m, u, i) => u && u.k === b.dataset.k && (m < 0 || u.rk > st.grid[m].rk) ? i : m, -1); st.grid.forEach((u, i) => { if (u && u.k === b.dataset.k) { const p = slotXY(i); ringFx(p.x, p.y, geo.cell * 0.55, '#ffd23e', 3); forts.push({i, mot: false, t: performance.now()}); const an = anim.get(u); if (an) an.hop = performance.now(); } }); buzz(15); } else sfx('tick'); }
    else if (a === 'speed' && !duel) speed = speed === 1 ? 2 : 1;
  }
  function open() {
    if (el || typeof Garde === 'undefined') return; el = document.createElement('div'); el.id = 'garde'; el.className = 'gd'; document.body.appendChild(el); document.body.classList.add('gd-on');
    pickSet = null; el.addEventListener('click', click); el.addEventListener('pointerdown', upDown); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => el.addEventListener(n, upEnd)); el.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.gd-up')) e.preventDefault(); }); window.addEventListener('resize', fit); img('assets/village/lieux/pres-summer-night.webp'); tab = 'combat'; stab = 'pow'; choix = null; home();
  }
  function close() { stop(); try { FamMove.clear(); } catch (e) {} music(null); window.removeEventListener('resize', fit); if (el) el.remove(); el = null; document.body.classList.remove('gd-on'); }
  return {open, close, RUNE, _state: () => ({st, geo, scr, slotXY, speed, duel, geoB, rival, tip: tipK})};
})();
