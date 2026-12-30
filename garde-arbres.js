/* Runelift, la Garde du Refuge : l'arbre de Runes de chaque familier (30 déc. 2026, demande du propriétaire : « dans le même style, pour tous les persos »).
   Niveau 1 : les deux Runes de garde-ui.js (RUNE). Ici, dans l'ordre : niveau 5 (a, b), niveau 10 (a, b), niveau 15 (finale, sans choix).
   Chaque ligne : [nom, name, effet, effect]. Nom interne : espèce + '5a', '5b', '10a', '10b', '15' ; l'effet est dans garde-engine.js (cherche on(st, 'panda5a')). Image : assets/garde/runes/<nom interne>.webp.
   RÈGLE : une Rune change la façon dont LE POUVOIR du familier joue, avec ses vrais chiffres ; un chiffre changé ici se change aussi dans le moteur. */
const GardeArbres = (() => {
  const LV = [1, 5, 10, 15], IDS = ['5a', '5b', '10a', '10b', '15'];
  const T = {
    panda: [
      ['Chef de meute', 'Pack leader', 'Collé à 3 Renuits ou plus, il frappe 60 % plus fort.', 'Next to 3 or more Duskfoxes, it hits 60% harder.'],
      ['Flair', 'Keen nose', 'Il compte aussi les Renuits à deux cases sur sa rangée.', 'It also counts Duskfoxes two tiles away in its row.'],
      ['Même proie', 'Same prey', 'S’il manque de monstres pour toutes ses cibles, ses tirs en trop vont au premier, à 40 % de sa force.', 'With fewer monsters than targets, its spare shots hit the first one at 40% strength.'],
      ['Hurlement', 'Howl', 'Quand tu fusionnes un Renuit, tous les Renuits tirent aussitôt, 2 fois plus fort.', 'When you merge a Duskfox, every Duskfox fires at once, twice as hard.'],
      ['Nuit étoilée', 'Starry night', 'Tous les 120 tirs de tes Renuits, une pluie d’étoiles frappe tout le chemin.', 'Every 120 shots from your Duskfoxes, a rain of stars hits the whole path.']],
    renard: [
      ['Braises', 'Embers', 'Son explosion laisse du feu sur le chemin pendant 3 secondes.', 'Its explosion leaves fire on the path for 3 seconds.'],
      ['Feu qui couve', 'Smoldering fire', 'Il frappe 70 % plus fort un monstre encore en pleine santé.', 'It hits a monster still at full health 70% harder.'],
      ['Réaction en chaîne', 'Chain reaction', 'Un monstre qu’il bat explose à son tour : 25 % de sa vie à ses voisins.', 'A monster it beats explodes too: 25% of its health to those nearby.'],
      ['Emballement', 'Frenzy', 'Sans Follet à côté, chaque tir l’accélère de 3 %, jusqu’à 45 %.', 'With no Wisp beside it, each shot speeds it up by 3%, up to 45%.'],
      ['Double flamme', 'Twin flame', 'Sans Follet à côté, il se dédouble : un second tir à 60 % sur le monstre suivant.', 'With no Wisp beside it, it splits in two: a second shot at 60% on the next monster.']],
    axolotl: [
      ['Sève neuve', 'Fresh sap', 'Le familier qu’il fait monter attaque 2 fois plus vite pendant 6 secondes.', 'The familiar it ranks up attacks twice as fast for 6 seconds.'],
      ['Tapis de mousse', 'Moss carpet', 'Il ralentit aussi les monstres à côté de sa cible.', 'It also slows the monsters next to its target.'],
      ['Racines', 'Roots', 'Un monstre déjà ralenti a 12 % de chances d’être figé 0,8 seconde.', 'A monster already slowed has a 12% chance to freeze for 0.8 seconds.'],
      ['Spores', 'Spores', 'Le monstre qu’il ralentit subit 15 % de dégâts de plus de tout le monde.', 'The monster it slows takes 15% more damage from everyone.'],
      ['Forêt vive', 'Living forest', 'Toutes les 4 greffes, un autre familier au hasard gagne un rang.', 'Every 4 grafts, another random familiar gains a rank.']],
    lion: [
      ['Brèche', 'Breach', 'Sa cible subit 20 % de dégâts de plus de tout le monde pendant 4 secondes.', 'Its target takes 20% more damage from everyone for 4 seconds.'],
      ['Équipage', 'Crew', 'Chaque autre Épavine compte pour 4 rangs de plus.', 'Each other Wreckling counts as 4 more ranks.'],
      ['Lame de fond', 'Ground swell', 'Un coup sur 4 touche aussi tout ce qui entoure sa cible.', 'One hit in 4 also strikes everything around its target.'],
      ['À l’abordage', 'All aboard', 'À chaque fusion sur ton plateau, toutes les Épavines frappent aussitôt, 50 % plus fort.', 'With each merge on your board, every Wreckling hits at once, 50% harder.'],
      ['Canon de bronze', 'Bronze cannon', 'À 45 rangs et plus, chaque coup enlève aussi 3 % de la vie restante (0,8 % pour un boss).', 'At 45 ranks or more, each hit also removes 3% of remaining health (0.8% for a boss).']],
    tortue: [
      ['Intérêts', 'Interest', 'Chaque don monte de 1 Éclat par tranche de 40 que tu gardes, jusqu’à 8.', 'Each gift grows by 1 Shard for every 40 you hold, up to 8.'],
      ['Rabais', 'Discount', 'Chaque Reliquaire baisse le prix d’une invocation de 5 %, jusqu’à 20 %.', 'Each Reliquary lowers the summon price by 5%, up to 20%.'],
      ['Part du boss', 'Boss’s share', 'Un boss battu donne 12 Éclats par rang de tes Reliquaires, jusqu’à 120.', 'A beaten boss gives 12 Shards per rank of your Reliquaries, up to 120.'],
      ['Pièce trouvée', 'Lucky coin', 'Une invocation sur 7 est remboursée.', 'One summon in 7 is paid back.'],
      ['Coffre-fort', 'Vault', 'À chaque nouvelle vague, tu gagnes 25 % des Éclats que tu gardes, jusqu’à 100.', 'With each new wave, you gain 25% of the Shards you hold, up to 100.']],
    panthere: [
      ['Dose qui monte', 'Rising dose', 'Chaque coup sur un monstre empoisonné renforce son poison de 8 %, jusqu’à 80 %.', 'Each hit on a poisoned monster strengthens its poison by 8%, up to 80%.'],
      ['Attente', 'Waiting game', 'Tant qu’ils ne sont pas au bon nombre, ils attaquent 35 % plus vite.', 'While their number isn’t right, they attack 35% faster.'],
      ['Rechute', 'Relapse', 'Quand tu fusionnes un Suiron, tous les monstres empoisonnés subissent d’un coup 3 secondes de poison.', 'When you merge a Sootling, every poisoned monster takes 3 seconds of poison at once.'],
      ['Sang lourd', 'Heavy blood', 'Un monstre empoisonné avance 15 % moins vite.', 'A poisoned monster moves 15% slower.'],
      ['Trop-plein', 'Overflow', 'Au 8e coup d’un Suiron, le monstre éclate : 2,5 secondes de poison d’un coup, à lui et à ses voisins.', 'On the 8th hit from a Sootling, the monster bursts: 2.5 seconds of poison at once, for it and those nearby.']],
    pegase: [
      ['Vol à deux', 'Paired flight', 'Un familier voisin de 2 Phalènes frappe encore 20 % plus fort.', 'A familiar next to 2 Ash moths hits another 20% harder.'],
      ['Cendre vive', 'Live ash', 'Ses voisins ont 10 % de chances de plus de faire un coup critique.', 'Its neighbours are 10% more likely to land a critical hit.'],
      ['Poudre d’aile', 'Wing dust', 'Le monstre qu’elle touche subit 12 % de dégâts de plus pendant 3 secondes.', 'The monster it hits takes 12% more damage for 3 seconds.'],
      ['Riposte', 'Retaliation', 'Quand un boss se sert de son pouvoir, ses voisins attaquent aussitôt, 2 fois plus fort.', 'When a boss uses its power, its neighbours attack at once, twice as hard.'],
      ['Métamorphose', 'Metamorphosis', 'Quand un boss arrive, ses voisins attaquent 2 fois plus vite pendant 6 secondes.', 'When a boss arrives, its neighbours attack twice as fast for 6 seconds.']],
    rhino: [
      ['Marteau lourd', 'Heavy hammer', 'Il frappe 60 % plus fort un monstre étourdi.', 'It hits a stunned monster 60% harder.'],
      ['Ronflement', 'Snoring', 'Pendant 3 secondes après un échange, ses voisins frappent 40 % plus fort.', 'For 3 seconds after a swap, its neighbours hit 40% harder.'],
      ['Onde', 'Shockwave', 'Quand il étourdit, les monstres d’à côté le sont aussi.', 'When it stuns, nearby monsters are stunned too.'],
      ['Relève', 'Changing of the guard', 'Le familier qu’il déplace frappe 2 fois plus fort pour ses 6 prochains coups.', 'The familiar it moves hits twice as hard for its next 6 hits.'],
      ['Séisme', 'Earthquake', 'Chaque échange étourdit tout le chemin 1 seconde, une fois toutes les 6 secondes.', 'Each swap stuns the whole path for 1 second, once every 6 seconds.']],
    sanglier: [
      ['Grande gueule', 'Big mouth', 'Il touche un monstre de plus tous les 8 rangs mangés, jusqu’à 3, à moitié force.', 'It hits one more monster for every 8 ranks eaten, up to 3, at half strength.'],
      ['Coup de fouet', 'Sugar rush', 'Après un repas, il attaque 2 fois plus vite pendant 6 secondes.', 'After a meal, it attacks twice as fast for 6 seconds.'],
      ['Grosse bouchée', 'Big bite', 'Il peut manger un familier d’un rang plus haut que lui.', 'It can eat a familiar one rank higher than itself.'],
      ['Restes', 'Leftovers', 'Un repas sur 3 laisse un familier de rang 1 sur la case.', 'One meal in 3 leaves a rank 1 familiar on the tile.'],
      ['Ogre de fer', 'Iron ogre', 'À 15 rangs mangés, chaque coup touche aussi tout ce qui entoure sa cible.', 'At 15 ranks eaten, each hit also strikes everything around its target.']],
    ours: [
      ['Jeunes pousses', 'Young shoots', 'Plus il grandit, plus il attaque vite : jusqu’à 40 % de plus.', 'The more it grows, the faster it attacks: up to 40% more.'],
      ['Racines profondes', 'Deep roots', 'Il peut grandir plus longtemps : jusqu’à quadrupler ses dégâts.', 'It can keep growing: up to four times its damage.'],
      ['Ombrage', 'Shade', 'Quand il a fini de grandir, ses voisins frappent 15 % plus fort.', 'Once fully grown, its neighbours hit 15% harder.'],
      ['Ronces', 'Brambles', 'Toutes les 10 secondes sans bouger, il fige le premier monstre 1 seconde.', 'Every 10 seconds without moving, it freezes the first monster for 1 second.'],
      ['Vieux chêne', 'Old oak', 'Quand il a fini de grandir, il frappe un deuxième monstre à pleine force.', 'Once fully grown, it hits a second monster at full strength.']],
    fantome: [
      ['Appétit', 'Appetite', 'Chaque monstre achevé lui donne 2 % de dégâts, jusqu’à 60 %.', 'Each monster it finishes gives it 2% damage, up to 60%.'],
      ['Cendres d’or', 'Golden ashes', 'Chaque monstre achevé te donne 2 Éclats de plus.', 'Each monster it finishes gives you 2 more Shards.'],
      ['Marque au fer', 'Branding iron', 'Elle achève Élites et boss à 13 % de vie au lieu de 9 %.', 'It finishes Elites and bosses at 13% health instead of 9%.'],
      ['Tentacules', 'Tentacles', 'Elle touche deux monstres à la fois, et peut achever les deux.', 'It hits two monsters at once and can finish both.'],
      ['Marée de braise', 'Ember tide', 'Tous les 20 monstres achevés, tout le chemin perd 20 % de sa vie restante (5 % pour un boss).', 'Every 20 monsters finished, the whole path loses 20% of its remaining health (5% for a boss).']],
    parasite: [
      ['Mue rapide', 'Quick molt', 'Fusionner deux Larves compte pour 3 fusions.', 'Merging two Rust grubs counts as 3 merges.'],
      ['Rouille contagieuse', 'Spreading rust', 'À 15 fusions, ses coups touchent aussi les monstres d’à côté.', 'At 15 merges, its hits also strike nearby monsters.'],
      ['Mâchoires', 'Mandibles', 'Elle grandit jusqu’à 60 fusions au lieu de 40.', 'It keeps growing up to 60 merges instead of 40.'],
      ['Fringale', 'Craving', 'À chaque fusion, toutes les Larves attaquent aussitôt.', 'With each merge, every Rust grub attacks at once.'],
      ['Reine de rouille', 'Rust queen', 'Toutes les 8 fusions, un essaim ronge tout le chemin pendant 4 secondes.', 'Every 8 merges, a swarm gnaws at the whole path for 4 seconds.']],
    lutin: [
      ['Beau costume', 'Fine costume', 'Ses copies ont 80 % de la force de l’original au lieu de 60 %.', 'Its copies have 80% of the original’s strength instead of 60%.'],
      ['Farceur', 'Prankster', 'Après une copie, les deux familiers attaquent 2 fois plus vite pendant 6 secondes.', 'After a copy, both familiars attack twice as fast for 6 seconds.'],
      ['Deux pour un', 'Two for one', 'Une copie sur 4 fait venir un autre Lutin de rang 1 sur une case vide.', 'One copy in 4 brings another rank 1 Dust sprite onto an empty tile.'],
      ['Tour de passe-passe', 'Sleight of hand', 'Après une copie, ta prochaine invocation coûte 30 % de moins.', 'After a copy, your next summon costs 30% less.'],
      ['Grand carnaval', 'Grand carnival', 'Chaque copie fait attaquer tout ton plateau aussitôt, 50 % plus fort.', 'Each copy makes your whole board attack at once, 50% harder.']],
    globelin: [
      ['Veillée', 'Night watch', 'Quand il y a trop peu de monstres pour sa tempête, il frappe 60 % plus fort.', 'With too few monsters for its storm, it hits 60% harder.'],
      ['Coup de vent', 'Squall', 'Sa tempête repousse un peu chaque monstre (jamais un boss).', 'Its storm pushes each monster back a little (never a boss).'],
      ['Avalanche', 'Avalanche', 'Sa tempête gagne 3 % de force par monstre sur le chemin, jusqu’à 45 %.', 'Its storm gains 3% strength per monster on the path, up to 45%.'],
      ['Cœur de givre', 'Frozen heart', 'Sa tempête frappe 35 % plus fort les monstres ralentis.', 'Its storm hits slowed monsters 35% harder.'],
      ['Grand phare', 'Great lighthouse', 'Toutes les 12 secondes, son phare balaie le chemin : il blesse tous les monstres et les ralentit de 40 % pendant 3 secondes.', 'Every 12 seconds, its lighthouse sweeps the path: it hurts every monster and slows them by 40% for 3 seconds.']],
    herisson: [
      ['Grande théière', 'Big teapot', 'Ses flaques sont 60 % plus larges.', 'Its puddles are 60% wider.'],
      ['Infusion lente', 'Slow brew', 'Une flaque brûle 25 % plus fort à chaque seconde qui passe.', 'A puddle burns 25% harder with each passing second.'],
      ['Deuxième tasse', 'Second cup', 'Elle verse une deuxième flaque plus loin sur le chemin, à 60 % de sa force.', 'It pours a second puddle farther along the path at 60% strength.'],
      ['Vapeur', 'Steam', 'Quand une flaque sèche, elle éclate et blesse les monstres autour.', 'When a puddle dries up, it bursts and hurts nearby monsters.'],
      ['L’heure du thé', 'Tea time', 'Une flaque sur 4 déborde et couvre un tiers du chemin.', 'One puddle in 4 overflows and covers a third of the path.']],
    chauve: [
      ['Prisme', 'Prism', 'En nombre impair, un coup sur 4 est critique.', 'When their number is odd, one hit in 4 is critical.'],
      ['Vol serré', 'Tight flight', 'En nombre pair, elle touche aussi le deuxième monstre, à 40 %.', 'When their number is even, it also hits the second monster at 40%.'],
      ['Changement de lumière', 'Shift of light', 'Quand leur nombre change, toutes attaquent 2 fois plus vite pendant 4 secondes.', 'When their number changes, all of them attack twice as fast for 4 seconds.'],
      ['Rosaces jumelles', 'Twin panes', 'Chaque autre Vitrelle sur le plateau lui donne 7 % de dégâts.', 'Each other Glasswing on the board gives it 7% damage.'],
      ['Cathédrale', 'Cathedral', 'Quand leur nombre change, un rayon traverse tout le chemin : 2 fois la force de toutes tes Vitrelles.', 'When their number changes, a ray crosses the whole path: twice the strength of all your Glasswings.']],
    araignee: [
      ['Patience', 'Patience', 'Chaque coup sans renvoi ajoute 2 % de chances, jusqu’au prochain renvoi.', 'Each hit without sending back adds a 2% chance, until the next one does.'],
      ['Soie coupante', 'Cutting silk', 'Un monstre renvoyé perd 20 % de sa vie.', 'A monster sent back loses 20% of its health.'],
      ['Nid', 'Nest', 'Chaque Filandre voisine ajoute 3 % de chances de renvoyer.', 'Each Threadling next to it adds a 3% chance to send back.'],
      ['Piège à Élites', 'Elite trap', 'Elle vise d’abord les Élites, et les renvoie aussi souvent que les autres.', 'It targets Elites first and sends them back as often as the others.'],
      ['Grande toile', 'Great web', 'Toutes les 20 secondes, elle renvoie au départ le premier monstre et ceux qui l’entourent (jamais un boss).', 'Every 20 seconds, it sends the first monster and those around it back to the start (never a boss).']],
    salamandre: [
      ['Flamme vive', 'Bright flame', 'Chaque coup sur la même cible l’accélère aussi de 2 %, jusqu’à 40 %.', 'Each hit on the same target also speeds it up by 2%, up to 40%.'],
      ['Cire brûlante', 'Hot wax', 'Tous les 5 coups sur la même cible, elle la brûle pendant 4 secondes.', 'Every 5 hits on the same target, it burns it for 4 seconds.'],
      ['Deux mèches', 'Two wicks', 'À 8 coups sur la même cible, elle touche aussi le monstre suivant, à 60 %.', 'At 8 hits on the same target, it also hits the next monster at 60%.'],
      ['Dernier éclat', 'Last flare', 'Un monstre qu’elle bat éclate : 2 fois la force du dernier coup, à ses voisins.', 'A monster it beats bursts: twice the strength of the last hit, to those nearby.'],
      ['Point de fusion', 'Melting point', 'Après 10 coups sur la même cible, chaque coup enlève aussi 1,5 % de sa vie totale (0,3 % pour un boss).', 'After 10 hits on the same target, each hit also removes 1.5% of its total health (0.3% for a boss).']],
    corbeau: [
      ['Encre lourde', 'Heavy ink', 'Un monstre taché avance 18 % moins vite.', 'An inked monster moves 18% slower.'],
      ['Encre tenace', 'Lasting ink', 'La tache dure 9 secondes au lieu de 5.', 'The ink lasts 9 seconds instead of 5.'],
      ['Encre acide', 'Acid ink', 'Un monstre taché subit 40 % de plus du poison, du feu et des flaques.', 'An inked monster takes 40% more from poison, fire and puddles.'],
      ['Signature', 'Signature', 'Sur un boss, la tache ajoute 20 % de dégâts de plus.', 'On a boss, the ink adds another 20% damage.'],
      ['Page noire', 'Black page', 'Toutes les 12 secondes, il tache tous les monstres du chemin.', 'Every 12 seconds, it inks every monster on the path.']],
    souris: [
      ['Grande aiguille', 'Long hand', 'Après un arrêt, les monstres repartent 30 % moins vite pendant 2 secondes.', 'After a stop, monsters set off 30% slower for 2 seconds.'],
      ['Coup de midi', 'Stroke of noon', 'Chaque arrêt blesse aussi tous les monstres.', 'Each stop also hurts every monster.'],
      ['Remontoir', 'Winding key', 'À chaque arrêt, ses voisins attaquent aussitôt.', 'With each stop, its neighbours attack at once.'],
      ['Horloge de boss', 'Boss clock', 'Un boss s’arrête 2 fois plus longtemps.', 'A boss stops for twice as long.'],
      ['Treizième coup', 'Thirteenth stroke', 'Un arrêt sur 3 dure 2 fois plus longtemps.', 'One stop in 3 lasts twice as long.']],
    grenouille: [
      ['Nénuphar', 'Lily pad', 'Sa cible avance 20 % moins vite.', 'Its target moves 20% slower.'],
      ['Grand saut', 'Great leap', 'Un coup sur 4 touche aussi le premier monstre, à pleine force.', 'One hit in 4 also strikes the first monster at full strength.'],
      ['Ricochet', 'Ricochet', 'Dans le premier tiers du chemin, son tir rebondit sur 2 monstres d’à côté, à moitié force.', 'In the first third of the path, its shot bounces to 2 nearby monsters at half strength.'],
      ['Chœur de mare', 'Pond choir', 'Chaque autre Lanterelle l’accélère de 7 %.', 'Each other Lampling speeds it up by 7%.'],
      ['Pleine lune', 'Full moon', 'Quand elle bat un monstre, toutes les Lanterelles attaquent aussitôt, une fois par seconde au plus.', 'When it beats a monster, every Lampling attacks at once, up to once per second.']],
    lapin: [
      ['Marche', 'March', 'Quand il résonne, ses voisins attaquent 25 % plus vite pendant 2 secondes.', 'When it booms, its neighbours attack 25% faster for 2 seconds.'],
      ['Contretemps', 'Off-beat', 'Quand il résonne, sa cible est étourdie 0,5 seconde (jamais un boss).', 'When it booms, its target is stunned for 0.5 seconds (never a boss).'],
      ['Crescendo', 'Crescendo', 'Chaque résonance est 6 % plus forte que la précédente, jusqu’à 60 %.', 'Each boom is 6% stronger than the last, up to 60%.'],
      ['Écho', 'Echo', 'Chaque résonance frappe une deuxième fois, à 40 %.', 'Each boom hits a second time at 40%.'],
      ['Fanfare', 'Marching band', 'Quand l’un résonne, tous les autres Tambourins avancent d’un temps.', 'When one booms, every other Drumbun moves one beat ahead.']],
    loutre: [
      ['Sable chaud', 'Hot sand', 'À pleine vitesse, elle frappe 30 % plus fort.', 'At full speed, it hits 30% harder.'],
      ['Goulot large', 'Wide neck', 'Elle accélère toutes les 1,4 seconde au lieu de 2.', 'It speeds up every 1.4 seconds instead of 2.'],
      ['Dune', 'Dune', 'Un coup sur 5 touche aussi les monstres d’à côté.', 'One hit in 5 also strikes nearby monsters.'],
      ['Dernier grain', 'Last grain', 'Elle frappe 25 % plus fort le Reflet et les boss.', 'It hits the Reflection and bosses 25% harder.'],
      ['Temps suspendu', 'Suspended time', 'À pleine vitesse, elle frappe aussi le deuxième monstre, à 60 %.', 'At full speed, it also hits the second monster at 60%.']],
    chevre: [
      ['Souffle coupé', 'Out of breath', 'Un monstre repoussé subit 18 % de dégâts de plus pendant 2 secondes.', 'A pushed monster takes 18% more damage for 2 seconds.'],
      ['Souffle froid', 'Cold breath', 'Sa cible avance aussi 20 % moins vite.', 'Its target also moves 20% slower.'],
      ['Dos au mur', 'Back to the wall', 'Plus sa cible est proche du Refuge, plus elle la repousse : jusqu’à 2 fois plus loin.', 'The closer its target is to the Refuge, the farther it pushes: up to twice as far.'],
      ['Carambolage', 'Pile-up', 'Un monstre repoussé étourdit ceux qu’il heurte pendant 0,4 seconde (jamais un boss).', 'A pushed monster stuns those it bumps into for 0.4 seconds (never a boss).'],
      ['Ouragan', 'Hurricane', 'Toutes les 15 secondes, elle repousse tout le chemin d’un coup (jamais un boss).', 'Every 15 seconds, it pushes the whole path back at once (never a boss).']],
    raton: [
      ['Gros coup', 'Big score', 'Un Élite ou un boss qu’il achève rapporte 2 fois plus.', 'An Elite or boss it finishes pays twice as much.'],
      ['Poches vides', 'Empty pockets', 'Quand tu as moins de 60 Éclats, il attaque 30 % plus vite.', 'When you have fewer than 60 Shards, it attacks 30% faster.'],
      ['Doigts agiles', 'Nimble fingers', 'Il vise le monstre le plus faible, et le frappe 25 % plus fort.', 'It targets the weakest monster and hits it 25% harder.'],
      ['Cachette', 'Stash', 'Tous les 12 monstres qu’il achève, il te donne 25 Éclats.', 'Every 12 monsters it finishes, it gives you 25 Shards.'],
      ['Roi des voleurs', 'King of thieves', 'Tous les 20 monstres qu’il achève, ta prochaine invocation ne coûte rien.', 'Every 20 monsters it finishes, your next summon costs nothing.']],
    ecureuil: [
      ['Rosée', 'Dew', 'Les coups de ses voisins ralentissent un peu : 12 %.', 'Its neighbours’ hits slow a little: 12%.'],
      ['Engrais', 'Fertilizer', 'Ce que ses voisins font de temps en temps (brioche, vague, flaque, arrêt…) revient 20 % plus vite.', 'What its neighbours do from time to time (bun, tide, puddle, stop…) comes back 20% faster.'],
      ['Jardin mêlé', 'Mixed garden', 'Il accélère ses voisins de 4 % de plus par espèce différente autour de lui.', 'It speeds its neighbours up by another 4% per different species around it.'],
      ['Grand arrosage', 'Deep watering', 'Toutes les 10 secondes, ses voisins attaquent 2 fois plus vite pendant 2 secondes.', 'Every 10 seconds, its neighbours attack twice as fast for 2 seconds.'],
      ['Floraison', 'Bloom', 'Toutes les 40 secondes, son voisin le plus petit gagne un rang, jusqu’au rang 4.', 'Every 40 seconds, its smallest neighbour gains a rank, up to rank 4.']],
    ourson: [
      ['Double beurre', 'Extra butter', 'Un coup nourri a 30 % de chances de plus d’être critique.', 'A fed hit is 30% more likely to be critical.'],
      ['Livraison', 'Delivery', 'Il peut aussi nourrir un familier à deux cases, et choisit le plus haut en rang.', 'It can also feed a familiar two tiles away, and picks the highest rank.'],
      ['Miettes', 'Crumbs', 'Un coup nourri touche aussi les monstres d’à côté, à 40 %.', 'A fed hit also strikes nearby monsters at 40%.'],
      ['Levain', 'Sourdough', 'Un familier nourri attaque aussi 25 % plus vite.', 'A fed familiar also attacks 25% faster.'],
      ['Banquet', 'Banquet', 'Une fournée sur 4 nourrit tout le plateau.', 'One in 4 bakes feeds the whole board.']],
    phoque: [
      ['Glace mince', 'Thin ice', 'Il frappe 35 % plus fort un monstre déjà ralenti.', 'It hits an already slowed monster 35% harder.'],
      ['Banquise', 'Ice floe', 'Son froid dure 4 secondes au lieu de 2.', 'Its cold lasts 4 seconds instead of 2.'],
      ['Stalactites', 'Icicles', 'Il frappe 2 fois plus fort un monstre figé.', 'It hits a frozen monster twice as hard.'],
      ['Doigts gelés', 'Frozen fingers', 'Un boss ralenti se sert de son pouvoir 30 % moins souvent.', 'A slowed boss uses its power 30% less often.'],
      ['Bloc de glace', 'Block of ice', 'Au 8e coup d’un Givrelin, le monstre est figé 1,5 seconde (0,4 pour un boss).', 'On the 8th hit from a Frostpup, the monster freezes for 1.5 seconds (0.4 for a boss).']],
    roux: [
      ['Queue de cerf-volant', 'Kite tail', 'Le dernier monstre reçoit 50 % de dégâts de plus.', 'The last monster takes 50% more damage.'],
      ['Vent de face', 'Headwind', 'Le premier monstre recule un peu à chaque coup (jamais un boss).', 'The first monster is pushed back a little with each hit (never a boss).'],
      ['Ficelle tendue', 'Taut string', 'Tous les monstres entre le premier et le dernier reçoivent 15 % du coup.', 'Every monster between the first and the last takes 15% of the hit.'],
      ['Grand vent', 'Strong wind', 'Avec 6 monstres ou plus sur le chemin, il attaque 30 % plus vite.', 'With 6 or more monsters on the path, it attacks 30% faster.'],
      ['Dragon de papier', 'Paper dragon', 'Un coup sur 10 balaie tous les monstres, à pleine force.', 'One hit in 10 sweeps every monster at full strength.']],
    serpent: [
      ['Encre gluante', 'Sticky ink', 'L’explosion ralentit de 35 % pendant 2 secondes.', 'The explosion slows by 35% for 2 seconds.'],
      ['Grand rouleau', 'Long scroll', 'L’explosion frappe 7 fois sa force au lieu de 5.', 'The explosion hits for 7 times its strength instead of 5.'],
      ['Sceaux légués', 'Passed-on seals', 'Un monstre qui tombe laisse ses sceaux au monstre suivant.', 'A monster that falls passes its seals to the next one.'],
      ['Grand format', 'Large format', 'L’explosion est 2 fois plus large.', 'The explosion is twice as wide.'],
      ['Édit royal', 'Royal decree', 'Une explosion sur 6 touche tout le chemin.', 'One explosion in 6 hits the whole path.']],
    abeille: [
      ['Deux pots', 'Two pots', 'Elle verse deux flaques de miel, chacune à 70 % de sa durée.', 'It pours two honey puddles, each lasting 70% as long.'],
      ['Dard', 'Stinger', 'Le miel pique : ses flaques blessent 3 fois plus.', 'The honey stings: its puddles hurt 3 times more.'],
      ['Miel épais', 'Thick honey', 'Ses flaques ralentissent encore plus : 12 % de plus.', 'Its puddles slow even more: another 12%.'],
      ['Gardienne', 'Guard bee', 'Toutes les 8 secondes, une abeille pique le premier monstre pris dans le miel, 6 fois plus fort.', 'Every 8 seconds, a bee stings the first monster stuck in honey, 6 times as hard.'],
      ['Reine des ruches', 'Hive queen', 'Un monstre qui entre dans le miel reste collé 0,8 seconde, une fois par flaque.', 'A monster that enters the honey sticks for 0.8 seconds, once per puddle.']],
    blaireau: [
      ['Fer rouge', 'Red-hot iron', 'Un coup d’enclume brûle sa cible pendant 3 secondes.', 'An anvil hit burns its target for 3 seconds.'],
      ['Bras lourd', 'Heavy arm', 'Chaque coup ordinaire ajoute 5 % de chances au prochain coup d’enclume.', 'Each ordinary hit adds a 5% chance to the next anvil hit.'],
      ['Onde de forge', 'Forge wave', 'Un coup d’enclume touche aussi les monstres d’à côté, à moitié force.', 'An anvil hit also strikes nearby monsters at half strength.'],
      ['Sonné', 'Dazed', 'Un coup d’enclume étourdit 0,8 seconde (0,25 pour un boss).', 'An anvil hit stuns for 0.8 seconds (0.25 for a boss).'],
      ['Chef-d’œuvre', 'Masterpiece', 'Le coup d’enclume tombe toujours sur le monstre le plus costaud, 60 % plus fort.', 'The anvil hit always lands on the toughest monster, 60% harder.']],
    hippocampe: [
      ['Corde d’argent', 'Silver string', 'Sa note renforce 2 coups au lieu d’un.', 'Its note strengthens 2 hits instead of one.'],
      ['Note claire', 'Clear note', 'Le coup porté par sa note est toujours critique.', 'The hit carried by its note is always critical.'],
      ['Berceuse', 'Lullaby', 'Chaque note ralentit tout le chemin de 20 % pendant 2 secondes.', 'Each note slows the whole path by 20% for 2 seconds.'],
      ['Chant du héros', 'Hero’s song', 'Chaque note recharge le pouvoir de ton héros de 2 %.', 'Each note recharges your hero’s power by 2%.'],
      ['Symphonie', 'Symphony', 'Une note sur 3 est entendue par tout le plateau.', 'One note in 3 is heard by the whole board.']],
    cygne: [
      ['Pli pointu', 'Sharp fold', 'Chaque oiseau de papier touche aussi le monstre juste derrière, à 30 %.', 'Each paper bird also hits the monster just behind at 30%.'],
      ['Papier coupant', 'Paper cut', 'Ses cibles saignent pendant 3 secondes.', 'Its targets bleed for 3 seconds.'],
      ['Grand pliage', 'Giant fold', 'Le premier monstre reçoit 45 % de dégâts de plus.', 'The first monster takes 45% more damage.'],
      ['Envolée', 'Take-off', 'Elle attaque 5 % plus vite par rang.', 'It attacks 5% faster per rank.'],
      ['Mille grues', 'Thousand cranes', 'Un coup sur 12 envoie une nuée sur tout le chemin.', 'One hit in 12 sends a flock over the whole path.']],
    taupe: [
      ['Grande pelle', 'Big shovel', 'Ses pièges sautent sur une zone 60 % plus large.', 'Its traps blow over an area 60% wider.'],
      ['Mèche lente', 'Slow fuse', 'Un piège gagne 10 % de force par seconde d’attente, jusqu’à 100 %.', 'A trap gains 10% strength per second it waits, up to 100%.'],
      ['Éboulis', 'Rockslide', 'Les monstres touchés avancent 40 % moins vite pendant 3 secondes.', 'Monsters caught move 40% slower for 3 seconds.'],
      ['Grosse prise', 'Big catch', 'Ses pièges frappent 80 % plus fort les Élites et les boss.', 'Its traps hit Elites and bosses 80% harder.'],
      ['Champ de mines', 'Minefield', 'Un creusage sur 4 pose 4 pièges d’un coup.', 'One dig in 4 lays 4 traps at once.']],
    dragon: [
      ['Étiquettes', 'Labels', 'Ses potions viennent dans l’ordre, jamais deux fois la même, et sont 25 % plus fortes.', 'Its potions come in order, never the same twice, and are 25% stronger.'],
      ['Fioles légères', 'Light vials', 'Il lance ses potions 18 % plus vite.', 'It throws its potions 18% faster.'],
      ['Mélange instable', 'Unstable mix', 'Il frappe 45 % plus fort un monstre à la fois ralenti et rongé par l’acide.', 'It hits a monster that is both slowed and eaten by acid 45% harder.'],
      ['Grande fiole', 'Large vial', 'Le givre et l’acide touchent aussi les monstres d’à côté.', 'Frost and acid also reach nearby monsters.'],
      ['Pierre philosophale', 'Philosopher’s stone', 'Un lancer sur 8 contient les trois potions, 2 fois plus fortes.', 'One throw in 8 holds all three potions, twice as strong.']],
    carpe: [
      ['Perle', 'Pearl', 'Chaque vague est 6 % plus forte que la précédente, jusqu’à 60 %.', 'Each tide is 6% stronger than the last, up to 60%.'],
      ['Reflux', 'Backwash', 'La vague repasse aussitôt, à 35 % de sa force.', 'The tide washes back at once at 35% strength.'],
      ['Courant fort', 'Strong current', 'Sa vague repousse 2 fois plus loin (jamais un boss).', 'Its tide pushes twice as far (never a boss).'],
      ['Écailles', 'Scales', 'Un monstre touché par la vague subit 15 % de dégâts de plus pendant 3 secondes.', 'A monster hit by the tide takes 15% more damage for 3 seconds.'],
      ['Déferlante', 'Breaker', 'Une vague sur 4 est 3 fois plus forte.', 'One tide in 4 is 3 times stronger.']],
    boussole: [
      ['Bord de carte', 'Edge of the map', 'Au bord du plateau, chaque côté sans case compte pour une espèce de plus.', 'At the edge of the board, each side with no tile counts as one more species.'],
      ['Aiguille folle', 'Wild needle', 'Elle compte aussi les espèces en diagonale.', 'It also counts species diagonally.'],
      ['Cap franc', 'True course', 'Avec 4 espèces autour d’elle, elle attaque 30 % plus vite.', 'With 4 species around it, it attacks 30% faster.'],
      ['Éclaireuse', 'Scout', 'Ses voisins d’une autre espèce frappent 10 % plus fort.', 'Its neighbours of another species hit 10% harder.'],
      ['Tour d’horizon', 'All around', 'Avec 4 espèces autour d’elle, elle touche 4 monstres : les trois autres à 40 %.', 'With 4 species around it, it hits 4 monsters: the other three at 40%.']],
    paon: [
      ['Palais des glaces', 'Hall of mirrors', 'Chaque autre Miroitin lui donne 6 % de dégâts.', 'Each other Mirrorplume gives it 6% damage.'],
      ['Coup d’œil', 'Side glance', 'Il peut aussi copier un familier en diagonale.', 'It can also copy a familiar diagonally.'],
      ['Éblouir', 'Dazzle', 'Un coup sur 8 étourdit sa cible 0,5 seconde (jamais un boss).', 'One hit in 8 stuns its target for 0.5 seconds (never a boss).'],
      ['Second reflet', 'Second reflection', 'Il touche aussi le deuxième monstre, à 40 %.', 'It also hits the second monster at 40%.'],
      ['Miroir parfait', 'Perfect mirror', 'Il dépasse son modèle : 25 % plus fort.', 'It outdoes its model: 25% stronger.']],
    cameleon: [
      ['Couche fraîche', 'Fresh coat', 'Pendant 2 secondes après un changement de couleur, il frappe 60 % plus fort.', 'For 2 seconds after changing color, it hits 60% harder.'],
      ['Ton sur ton', 'Tone on tone', 'Chaque autre Pigmente de la même couleur lui donne 15 % de dégâts.', 'Each other Paintscale of the same color gives it 15% damage.'],
      ['Rouge vif', 'Bright red', 'En rouge, ses coups touchent aussi les monstres d’à côté, à moitié force.', 'While red, its hits also strike nearby monsters at half strength.'],
      ['Bleu nuit', 'Midnight blue', 'En bleu, un coup sur 6 fige sa cible 0,8 seconde (jamais un boss).', 'While blue, one hit in 6 freezes its target for 0.8 seconds (never a boss).'],
      ['Toile de maître', 'Masterwork', 'Après chaque tour des trois couleurs, il les a toutes pendant 5 secondes.', 'After each round of the three colors, it wears them all for 5 seconds.']]
  };
  const ALL = Object.keys(T).flatMap(k => IDS.map(s => k + s));
  const get = id => { const m = /^(.*?)(5a|5b|10a|10b|15)$/.exec(id); return m && T[m[1]] ? T[m[1]][IDS.indexOf(m[2])] : null; };
  /* niveau où s'ouvre une rangée : 0 = niveau 1, 1 = 5, 2 = 10, 3 = 15 */
  return {LV, IDS, T, ALL, get};
})();
if (typeof window !== 'undefined') window.GardeArbres = GardeArbres;
if (typeof module !== 'undefined') module.exports = GardeArbres;
