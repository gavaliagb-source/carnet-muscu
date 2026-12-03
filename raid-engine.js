/* Moteur commun au navigateur et aux tests Node. Les entrées ne sont jamais modifiées. */
const RaidEngine = (() => {
  const config = typeof module !== 'undefined'
    ? require('./runelift-config.js')
    : {CURRENT_RAID_RULES_VERSION, RAID_BETA_START_WEEK, RAID_EARLY_WINDOW, TIER_HP_CONFIG,
      RAID_RULES_V10_0: typeof RAID_RULES_V10_0 === 'undefined' ? 'v10_0_beta' : RAID_RULES_V10_0,
      RAID_RULES_V10_1: typeof RAID_RULES_V10_1 === 'undefined' ? 'v10_1_beta' : RAID_RULES_V10_1,
      RAID_RULES_V10_2: typeof RAID_RULES_V10_2 === 'undefined' ? 'v10_2_beta' : RAID_RULES_V10_2};
  const {CURRENT_RAID_RULES_VERSION: current, RAID_BETA_START_WEEK: startWeek, RAID_EARLY_WINDOW: early, TIER_HP_CONFIG: tiers,
    RAID_RULES_V10_0: v10, RAID_RULES_V10_1: v11, RAID_RULES_V10_2: v12} = config;
  const tactics = typeof module !== 'undefined' ? require('./raid-tactics.js')
    : typeof RaidTactics === 'undefined' ? null : RaidTactics;
  const hour = 3600000;
  const lootThreshold = 750;
  const raidWeekKey = (day, calendarWeek, inGuild) => inGuild && day >= early.week && day < early.end ? early.week : calendarWeek;
  const rulesVersion = (week, stored) => stored || (week === early.week ? v12 : week >= startWeek ? current : week >= '2026-12-07' ? 'v9_233' : 'legacy');
  const raidEndsAt = (week, ordinaryEnd) => week === early.week ? +new Date(early.end + 'T00:00:00') : ordinaryEnd;
  const usesBeta = (week, stored) => [v10, v11, v12].includes(rulesVersion(week, stored));
  const usesFamiliars = state => state.rulesVersion === v12;
  const usesTactics = state => state.rulesVersion === v11 || usesFamiliars(state);
  const tierHP = tier => tiers[Math.min(tiers.length, tier) - 1];
  const isEnraged = state => state.tier > 1 || state.hp <= tierHP(1) * (state.bossId === 5 ? .7 : .5);
  const getGuardInterval = (bossId, enraged) => bossId === 0 ? 2 : enraged ? 3 : 4;
  const scaleDamage = ({nominal, damagePerEnergy, multiplier, team, party, trap, personal, elixir, curse}) =>
    nominal * damagePerEnergy * multiplier * (1 + team + party) * (1 + trap)
      * (1 + personal) * (1 + elixir) * (1 - curse);

  function createRaid(week, bossId, endsAt, stored) {
    const state = {week, bossId, endsAt: raidEndsAt(week, endsAt), rulesVersion: rulesVersion(week, stored), tier: 1, hp: tierHP(1),
      resonanceQueue: [], guardHitCounter: 0, isGuardActive: false, guardDisabledUntil: null,
      players: {}, pending: [], healedDays: [], finisher: null, updatedAt: 0, revision: 0};
    if (usesTactics(state)) Object.assign(state, {activeElementalMark: null, nextHitGuaranteedCrit: false, nextHitCritChance: null,
      comboLog: [], breachUntil: null, overheatUntil: null, lastFireAt: null, lastAttackPlayerId: null, nextAllyBoosts: []});
    if (usesFamiliars(state)) Object.assign(state, {infestationUntil: null, dispelledCurseDay: null, tacticalDay: null});
    return state;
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

  function guardHit(state, attack, now) {
    if (state.guardDisabledUntil > now) return false;
    if (state.isGuardActive) {
      state.isGuardActive = false;
      state.guardHitCounter = 0;
      return attack.effect !== 'unblk' && attack.effect !== 'pierce';
    }
    state.guardHitCounter++;
    return false;
  }

  function primeGuard(state, now) {
    if (state.guardDisabledUntil > now || state.isGuardActive) return;
    if (state.guardHitCounter >= getGuardInterval(state.bossId, isEnraged(state))) {
      state.isGuardActive = true;
      state.guardHitCounter = 0;
    }
  }

  function resolveHit(state, attack, now, rng) {
    const guarded = guardHit(state, attack, now);
    const critical = !guarded && (attack.effect === 'wcrit' || rng() < attack.critChance);
    const trait = critical ? attack.criticalTrait : attack.trait;
    const amount = Math.round(attack.damage * trait * (critical ? 2 : 1) * (guarded ? .5 : 1));
    return {amount, critical, guarded};
  }

  function triggerResonance(state, attackerId, limit) {
    let triggered = 0;
    const queue = [];
    for (const block of state.resonanceQueue) {
      const amount = block.playerId !== attackerId ? Math.min(block.amount, limit) : 0;
      if (amount) creditDamage(state, amount, attackerId, block.playerId);
      limit -= amount;
      triggered += amount;
      if (block.amount > amount) queue.push({...block, amount: block.amount - amount});
    }
    state.resonanceQueue = queue;
    return triggered;
  }

  function addResonance(state, attackerId, direct) {
    const amount = Math.round(direct * .25);
    if (!amount) return;
    state.resonanceQueue.push({playerId: attackerId, amount});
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
        const fire = usesFamiliars(state) && event.kind === 'ember' && state.bossId === 4;
        if (fire) state.lastFireAt = Math.max(state.lastFireAt || 0, event.t);
        const amount = fire ? Math.round(event.amount * 1.30) : event.amount;
        creditDamage(state, amount, event.playerId);
        if (usesFamiliars(state) && event.kind === 'ember' && event.resonance) {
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
    if (usesTactics(previous)) {
      if (!tactics) throw Error('raid-update-required');
      return tactics.resolveAttack(previous, attack, rng, {tierHP, isEnraged, scaleDamage, advanceRaid, player, creditDamage, usesFamiliars});
    }
    const {attackerId, effect, now} = attack;
    const state = advanceRaid(previous, now, attack.healDays);
    const contributor = player(state, attackerId);
    if (effect === 'pure') {
      state.guardDisabledUntil = now + 24 * hour;
      state.isGuardActive = false;
      state.guardHitCounter = 0;
    }
    const hits = [];
    let directDamage = 0;
    if (attack.damage > 0) {
      const count = effect === 'dual' ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const hit = resolveHit(state, attack, now, rng);
        creditDamage(state, hit.amount, attackerId);
        primeGuard(state, now);
        directDamage += hit.amount;
        hits.push(hit);
      }
    }
    const resonanceTriggered = triggerResonance(state, attackerId, directDamage);
    primeGuard(state, now);
    addResonance(state, attackerId, directDamage);
    const guarded = hits.some(hit => hit.guarded);
    const energyCost = attack.cost + (state.bossId === 3 && guarded ? 1 : 0);
    contributor.spent += energyCost;
    if (attack.weapon) contributor.weaponDay = attack.day;
    if (effect === 'med') contributor.meditationDay = attack.day;
    if (effect === 'gift' && attack.targetId) player(state, attack.targetId).received += attack.value;
    if (effect === 'team' || effect === 'trap') {
      contributor.buffs = contributor.buffs.filter(buff => buff.until > now);
      contributor.buffs.push({kind: effect, value: attack.value, until: now + 24 * hour, rally: attack.key === 'rf'});
    }
    if (effect === 'bleed' && hits.length && !guarded) {
      state.pending.push({t: Math.min(now + 24 * hour, state.endsAt - 1), playerId: attackerId, amount: hits[0].amount});
    }
    if (!contributor.days.includes(attack.day)) contributor.days.push(attack.day);
    contributor.name = attack.name;
    contributor.classId = attack.classId || '';
    contributor.hits = [...contributor.hits.slice(-3), {k: attack.key, t: now, d: directDamage,
      cr: hits.some(hit => hit.critical), bl: guarded}];
    state.updatedAt = now;
    state.revision++;
    return {state, directDamage, resonanceTriggered, energyCost, hits};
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

  return {raidWeekKey, rulesVersion, raidEndsAt, usesBeta, usesTactics, usesFamiliars, tierHP, isEnraged, getGuardInterval, scaleDamage, createRaid, lootThreshold,
    advanceRaid, resolveAttack, rewards};
})();

if (typeof module !== 'undefined') module.exports = RaidEngine;
