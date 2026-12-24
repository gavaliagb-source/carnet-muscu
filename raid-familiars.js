/* Profils des familiers, consommables et récompenses propres aux règles v10.2. */
const RaidFamiliars = (() => {
  const DAY = 86400000;
  const species = {
    panda: ['feu', ['La première attaque du jour programme 60 dégâts de Braise après 24 h si le raid est encore ouvert.', 'Your first attack of the day schedules 60 Ember damage after 24 h if the raid is still open.'], ['Braise passe à 110 dégâts et en place 50 % en Résonance.', 'Ember deals 110 damage and queues 50% as Resonance.']],
    rhino: ['terre', ['Une fois par jour, une attaque retire un cran de Garde.', 'Once a day, an attack removes a Guard tick.'], ['Brise la Garde, ignore sa réduction et ajoute 15 % de dégâts sur ce coup.', 'Breaks Guard, bypasses its reduction and adds 15% damage to that hit.']],
    renard: ['vent', ['Les attaques à 5 énergie ou moins génèrent 50 % de Résonance.', 'Attacks costing 5 energy or less generate 50% Resonance.'], ['La première petite attaque du jour rend 1 énergie et retire la Garde.', 'The first low-cost attack of the day restores 1 energy and removes Guard.']],
    axolotl: ['glace', ['La Résonance alliée consommée inflige 15 % de dégâts en plus.', 'Consumed allied Resonance deals 15% more damage.'], ['Le bonus passe à 25 % et 10 % de la Résonance consommée retourne dans la file.', 'The bonus rises to 25%, and 10% of consumed Resonance returns to the queue.']],
    lion: ['foudre', ['Une attaque de soutien ou un Renfort donne +10 % de dégâts au prochain allié.', 'A support attack or Rally gives the next ally +10% damage.'], ['Le bonus passe à +15 % de dégâts et +10 points de critique.', 'The next ally gains +15% damage and 10 crit chance points.']],
    pegase: ['lumiere', ['Une fois par semaine, le premier coup après du cardio ou des étirements gagne 15 % de dégâts.', 'Once a week, the first strike after cardio or stretching gains 15% damage.'], ['Deux fois par semaine. La première attaque du jour dissipe une Malédiction active.', 'Twice a week. The first attack of the day dispels an active Curse.']],
    sanglier: ['feu', ['Les attaques à 15 énergie ou plus gagnent 10 % de dégâts.', 'Attacks costing 15 energy or more gain 10% damage.'], ['Le bonus passe à 15 %. Les coups bloqués infligent 75 % de leurs dégâts.', 'The bonus rises to 15%. Guarded hits deal 75% of their damage.']],
    panthere: ['vent', ['+5 points de critique contre un boss marqué ou piégé.', '+5 crit chance points against a marked or trapped boss.'], ['+10 points contre un boss marqué ou piégé, et chaque critique ajoute 50 de Résonance.', '+10 points against a marked or trapped boss, and every crit queues 50 Resonance.']],
    ours: ['terre', ['+1 énergie sur la première séance de la semaine. Les ripostes coûtent 1 énergie de moins.', '+1 energy on the first workout of the week. Counterattacks cost 1 less energy.'], ['Bonus sur les deux premières séances. Chaque séance couvre aussi un jour sans activité pour le soin du boss.', 'Gain the bonus on your first two workouts. Each workout also covers an idle day for boss healing.']],
    tortue: ['glace', ['Les Réactions élémentaires ont 25 % d’efficacité en plus.', 'Elemental Reactions are 25% stronger.'], ['L’efficacité passe à +40 %. Les bonus d’équipe de 24 h durent 30 h.', 'Reactions are 40% stronger. Team buffs that last 24h now last 30h.']],
    fantome: ['spectral', ['Traverse la Garde et les réductions de phase une fois par semaine. Impatient compte comme Repos.', 'Bypasses Guard and phase reductions once per week. Eager counts as Resting.'], ['Deux traversées par semaine et absorbe la première riposte d’inactivité.', 'Two bypasses per week and absorbs the first inactivity counterattack.'], ['Embuscade spectrale · +20 % sur la première attaque après un jour sans attaque avec de l’énergie restante, une fois par semaine.', 'Spectral Ambush · +20% on the first strike after a day ended with energy and no attack, once per week.']],
    parasite: ['siphon', ['Siphonne 1 énergie en frappant un boss enragé ou sous Garde, deux fois par semaine.', 'Siphon 1 energy when hitting an enraged or guarding boss, twice per week.'], ['Trois siphons par semaine. Une fois par jour, une Garde levée ou un soin ajoute 80 de Résonance.', 'Three siphons per week. Once per day, rising Guard or healing queues 80 Resonance.'], ['Infestation · une attaque d’arme par semaine ajoute 15 points de Résonance à l’équipe pendant 24 h.', 'Infestation · one weapon attack per week adds 15 points of team Resonance generation for 24h.']]
  };
  const items = {
    oil: {price: 50, recipe: 2, n: ['Huile élémentaire', 'Elemental oil'], d: ['Ta prochaine attaque de classe pose la Marque de ton arme ou de ton familier.', 'Your next class attack applies your weapon or familiar’s Mark.'], img: ['luck', 'hue-rotate(190deg)'], lore: ['Une goutte sur tes gants. Barnabé garde le bouchon à l’écart du feu.', 'One drop on your gloves. Barnaby keeps the cork away from the fire.']},
    breach: {price: 50, recipe: 2, n: ['Philtre de brèche', 'Breach draught'], d: ['Ta prochaine attaque ignore la Garde.', 'Your next attack bypasses Guard.'], img: ['garde', 'hue-rotate(135deg)'], lore: ['Cette fiole tinte comme une armure fendue quand on la secoue.', 'Shake the vial and it rings like a cracked suit of armor.']},
    horn: {price: 60, n: ['Cor de résonance', 'Resonance horn'], d: ['Ta prochaine attaque génère deux fois plus de Résonance.', 'Your next attack generates twice as much Resonance.'], img: ['big', 'hue-rotate(285deg)'], lore: ['Un seul souffle suffit pour que toute l’escouade réponde.', 'One note is enough for the whole squad to answer.']}
  };
  const hasSpecies = id => Object.hasOwn(species, id);
  const hasItem = id => Object.hasOwn(items, id);
  const element = id => hasSpecies(id) ? species[id][0] : '';
  const validMark = element => ['feu', 'foudre', 'terre', 'glace', 'vent', 'lumiere'].includes(element);
  const bondBonus = [0, .03, .05, .07, .09, .12];

  function profile({id = '', stage = 0, mood = 'sleep', modifier = 0, weakness = ''} = {}) {
    if (!hasSpecies(id) || stage < 1) return {id: '', rank: 0, ultimate: false, bond: 0, affinity: 0, element: ''};
    const rest = mood === 'sleep' || (id === 'fantome' && mood === 'idle');
    const factor = mood === 'sad' ? 0 : mood === 'idle' && !rest ? .5 : 1;
    const rank = stage < 2 || factor !== 1 ? 0 : rest || stage < 4 ? 1 : 2;
    const el = element(id);
    return {id, rank, ultimate: rank === 2 && stage === 5, bond: bondBonus[stage] * (1 + modifier) * factor,
      affinity: stage >= 3 && el === weakness && !['spectral', 'siphon'].includes(el) ? .10 * factor : 0, element: el};
  }

  function actionError(player, attack) {
    const pet = player?.familiar;
    if (pet && pet.id !== (attack.familiar?.id || '') && pet.swaps >= 1) return 'familiar-locked';
    if (!attack.consumable) return '';
    if (!hasItem(attack.consumable) || !(attack.damage > 0)) return 'consumable-unavailable';
    if (player?.tacticalUses?.[attack.day]) return 'consumable-used';
    if (attack.consumable === 'oil' && (attack.weapon || !validMark(attack.oilElement))) return 'oil-unavailable';
    return '';
  }

  function begin(player, attack) {
    const id = attack.familiar?.id || '';
    const previous = player.familiar;
    player.familiar = {id, swaps: (previous?.swaps || 0) + (previous && previous.id !== id ? 1 : 0)};
    player.familiarUses ||= {};
    player.familiarDays ||= {};
    player.tacticalUses ||= {};
    if (attack.consumable) player.tacticalUses[attack.day] = attack.consumable;
    return attack.familiar || profile();
  }

  function prepare(state, player, attack) {
    const pet = begin(player, attack);
    const rank = id => pet.id === id ? pet.rank : 0;
    const daily = key => player.familiarDays[key] !== attack.day;
    const weekly = (key, limit) => (player.familiarUses[key] || 0) < limit;
    const useDay = key => { player.familiarDays[key] = attack.day; };
    const useWeek = key => { player.familiarUses[key] = (player.familiarUses[key] || 0) + 1; };
    const damaging = attack.damage > 0;
    const cheap = attack.nominal <= 5;
    const spectral = damaging && rank('fantome') && attack.spectralUseful && weekly('spectral', pet.rank);
    const fox = damaging && cheap && rank('renard') === 2 && daily('fox');
    const rhino = damaging && rank('rhino') && daily('rhino');
    const pegasus = damaging && rank('pegase') && attack.cardioToken && attack.cardioToken > (player.pegasusToken || '')
      && weekly('pegasus', pet.rank);
    const ambush = damaging && rank('fantome') && pet.ultimate && attack.ambushEnergy > 0
      && player.lastStrikeDay !== attack.day && !player.activityDays?.includes(attack.yesterday) && weekly('ambush', 1);
    const curse = damaging && rank('pegase') === 2 && player.lastStrikeDay !== attack.day && attack.curseDay
      && state.dispelledCurseDay !== attack.curseDay && daily('pegasusCurse');
    const panda = damaging && rank('panda') && daily('ember') ? (pet.rank === 2 ? 110 : 60) : 0;
    if (spectral) useWeek('spectral');
    if (fox) { useDay('fox'); player.received++; }
    if (pegasus) { useWeek('pegasus'); player.pegasusToken = attack.cardioToken; }
    if (ambush) useWeek('ambush');
    if (curse) { useDay('pegasusCurse'); state.dispelledCurseDay = attack.curseDay; }
    if (panda) useDay('ember');
    if (damaging && rank('parasite') && pet.ultimate && attack.weapon && weekly('infestation', 1)) {
      useWeek('infestation');
      state.infestationUntil = Math.max(state.infestationUntil || 0, attack.now + DAY);
    }
    return {pet, rank, daily, weekly, useDay, useWeek, spectral, fox, rhino, pegasus, ambush, curse, panda};
  }

  function strikeProtection(saved, events, fromPotion, pet) {
    const shield = {...saved};
    let blocked = Object.values(shield).includes('ghost');
    for (const day of events) {
      if (Object.hasOwn(shield, day)) continue;
      if (fromPotion(day)) shield[day] = 'potion';
      else if (!blocked && pet?.id === 'fantome' && pet.rank >= 2) {
        shield[day] = 'ghost';
        blocked = true;
      } else shield[day] = pet?.id === 'ours' && pet.rank ? 'bear' : 'none';
    }
    return shield;
  }

  const strikeLoss = (protection, loss) => protection === 'bear' ? loss - 1 : protection === 'none' ? loss : 0;

  function rollChest(rarity, rng = Math.random) {
    const tactical = Object.keys(items);
    const choose = options => options[Math.floor(rng() * options.length)];
    if (rarity === 1) {
      const r = rng();
      return r < .10 ? {shards: 4} : r < .20 ? {item: choose(tactical)} : {};
    }
    if (rarity === 2) return {shards: 8, ...(rng() < .35 ? {item: choose(['scroll', ...tactical])} : {})};
    return rarity === 3 ? {shards: 16, gold: 100, energy: 2} : {};
  }

  function craft(id, vials, inventory, max) {
    const recipe = hasItem(id) && items[id].recipe;
    if (!recipe || vials < recipe || (inventory[id] || 0) >= max) return null;
    return {vials: vials - recipe, inventory: {...inventory, [id]: (inventory[id] || 0) + 1}};
  }

  return {species, items, hasItem, validMark, profile, actionError, prepare, strikeProtection, strikeLoss, rollChest, craft};
})();

if (typeof module !== 'undefined') module.exports = RaidFamiliars;
