/* Moteur commun au navigateur et aux tests Node. Les entrées ne sont jamais modifiées. */
const RaidEngine = (() => {
  const config = typeof module !== 'undefined'
    ? require('./runelift-config.js')
    : {CURRENT_RAID_RULES_VERSION, TIER_HP_CONFIG};
  const {CURRENT_RAID_RULES_VERSION: current, TIER_HP_CONFIG: tiers} = config;
  const tactics = typeof module !== 'undefined' ? require('./raid-tactics.js')
    : typeof RaidTactics === 'undefined' ? null : RaidTactics;
  const lootThreshold = 750;
  /* Runelift 2.0, phase 1 : une seule version de règles (la base active). Un raid enregistré sous une autre version n'est plus lu. */
  const rulesVersion = (week, stored) => stored || current;
  const supported = stored => !stored || stored === current;
  const tierHP = tier => tiers[Math.min(tiers.length, tier) - 1];
  const isEnraged = state => state.tier > 1 || state.hp <= tierHP(1) * (state.bossId === 5 ? .7 : .5);
  const getGuardInterval = (bossId, enraged) => bossId === 0 ? 2 : enraged ? 3 : 4;
  const scaleDamage = ({nominal, damagePerEnergy, multiplier, team, party, trap, personal, elixir, curse}) =>
    nominal * damagePerEnergy * multiplier * (1 + team + party) * (1 + trap)
      * (1 + personal) * (1 + elixir) * (1 - curse);

  function createRaid(week, bossId, endsAt, stored) {
    return {week, bossId, endsAt, rulesVersion: rulesVersion(week, stored), tier: 1, hp: tierHP(1),
      resonanceQueue: [], guardHitCounter: 0, isGuardActive: false, guardDisabledUntil: null,
      players: {}, pending: [], healedDays: [], finisher: null, updatedAt: 0, revision: 0,
      activeElementalMark: null, nextHitGuaranteedCrit: false, nextHitCritChance: null,
      comboLog: [], breachUntil: null, overheatUntil: null, lastFireAt: null, lastAttackPlayerId: null, nextAllyBoosts: [],
      infestationUntil: null, dispelledCurseDay: null, tacticalDay: null};
  }

  function player(state, id) {
    if (!Object.hasOwn(state.players, id)) {
      Object.defineProperty(state.players, id, {enumerable: true, value: {
        directDamage: 0, resonanceTriggeredByOthers: 0, spent: 0, received: 0,
        weaponDay: '', meditationDay: '', buffs: [], days: [], hits: []
      }});
    }
    return state.players[id];
  }

  function applyDamage(state, amount) {
    while (amount >= state.hp) {
      amount -= state.hp;
      state.tier += 1;
      state.hp = tierHP(state.tier);
    }
    state.hp -= amount;
  }

  function creditDamage(state, amount, attackerId, sourceId) {
    if (amount <= 0) return;
    const first = state.tier === 1 && amount >= state.hp;
    applyDamage(state, amount);
    const contributor = player(state, sourceId || attackerId);
    if (sourceId) contributor.resonanceTriggeredByOthers += amount;
    else contributor.directDamage += amount;
    if (first) state.finisher = {attackerId, sourceId: sourceId || null};
  }

  function advanceRaid(previous, now, healDays = []) {
    const state = JSON.parse(JSON.stringify(previous));
    const events = state.pending.map(hit => ({...hit, delayed: true}));
    for (const day of healDays) {
      if (state.healedDays.includes(day.key)) continue;
      events.push({t: day.at, day: day.key});
    }
    state.pending = [];
    for (const event of events.sort((a, b) => a.t - b.t)) {
      if (event.t > now) {
        if (event.delayed) {
          const {delayed, ...pending} = event;
          state.pending.push(pending);
        }
      } else if (event.delayed) {
        const fire = event.kind === 'ember' && state.bossId === 4;
        if (fire) state.lastFireAt = Math.max(state.lastFireAt || 0, event.t);
        const amount = fire ? Math.round(event.amount * 1.30) : event.amount;
        creditDamage(state, amount, event.playerId);
        if (event.kind === 'ember' && event.resonance) {
          state.resonanceQueue.push({playerId: event.playerId, amount: Math.round(amount * .5)});
        }
      } else if (state.healedDays.length < 5) {
        state.healedDays.push(event.day);
        const maximum = tierHP(state.tier);
        const healed = Math.min(maximum - state.hp, Math.round(.06 * maximum));
        state.hp += healed;
        state.healedHP = (state.healedHP || 0) + healed;
      }
    }
    return state;
  }

  function resolveAttack(previous, attack, rng = Math.random) {
    if (!tactics || !supported(previous.rulesVersion)) throw Error('raid-update-required');
    return tactics.resolveAttack(previous, attack, rng, {tierHP, isEnraged, scaleDamage, advanceRaid, player, creditDamage});
  }

  function rewards(state, playerId, now) {
    const p = state.players[playerId], first = state.finisher;
    const hasEnded = now >= state.endsAt;
    const gold = first?.sourceId
      ? (playerId === first.attackerId || playerId === first.sourceId ? 10 : 0)
      : first?.attackerId === playerId ? 15 : 0;
    const completed = state.tier - 1;
    const chests = hasEnded && completed > 0 && p?.directDamage >= lootThreshold
      ? Array.from({length: completed}, (_, i) => [1, 2, 3][i] || 1) : [];
    return {gold, chests};
  }

  return {rulesVersion, supported, tierHP, isEnraged, getGuardInterval, scaleDamage, createRaid, lootThreshold,
    advanceRaid, resolveAttack, rewards};
})();

if (typeof module !== 'undefined') module.exports = RaidEngine;
