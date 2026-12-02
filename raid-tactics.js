/* Règles pures v10.1. Les primitives de dégâts et de paliers sont partagées avec la v10.0. */
const RaidTactics = (() => {
  const DAY = 86400000;
  const elements = {wpf: 'feu', wpl: 'foudre', wpt: 'terre', wpg: 'glace', wpv: 'vent'};
  const fireKeys = ['m1', 'm2', 'gm', 'gm3', 'wpf'];
  const specialtyKeys = ['g2', 'g3', 'r2', 'r3', 'm2', 's2', 's3', 'gm3', 'gs3', 'gr3', 'mr3', 'rs3', 'gm', 'gs', 'gr', 'mr', 'rs', 'ms'];
  const isSupport = effect => ['team', 'trap', 'gift', 'pure'].includes(effect);
  const activeMark = (state, now) => state.activeElementalMark?.expiresAt > now ? state.activeElementalMark : null;
  const isUnderground = (state, day) => state.bossId === 2
    && [2, 4, 6].includes((Date.parse(day) - Date.parse(state.week)) / DAY + 1);
  const isCold = (state, now) => state.bossId === 4 && now >= (state.lastFireAt ?? state.endsAt - 7 * DAY) + DAY;
  const guardInterval = (state, now, enraged) => state.bossId === 0 || isCold(state, now) ? 2 : enraged ? 3 : 4;
  const permittedElement = element => Object.values(elements).includes(element);
  const capPersonal = value => Math.min(1, value <= .6 ? value : .6 + (value - .6) / 2);

  function reactionFor(a, b) {
    const pair = [a, b].sort().join('/');
    if (pair === 'feu/vent') return 'ignition';
    if (pair === 'foudre/glace') return 'overload';
    if (pair === 'feu/terre' || pair === 'glace/terre') return 'fracture';
    return '';
  }

  function actionTerms(attack) {
    const talents = new Set(attack.talents || []);
    let value = attack.value;
    let cost = attack.cost;
    if (attack.effect === 'med' && talents.has('activeMeditation')) cost = -(value = 3);
    if (attack.effect === 'gift' && talents.has('wellspring')) value = 12;
    if (attack.key !== 'rf' && ((attack.weapon && talents.has('grandmaster'))
        || (isSupport(attack.effect) && talents.has('tacticalHarvest')))) cost = Math.max(0, cost - 2);
    return {cost, value};
  }

  function log(state, attack, summary, tags = []) {
    state.comboLog = [...state.comboLog.slice(-9), {timestamp: attack.now, playerId: attack.attackerId, summary, tags}];
  }

  function detonate(state, attack, type, power, event) {
    const factor = power * (state.bossId === 3 ? 1.25 : 1);
    let damage = 0;
    state.activeElementalMark = null;
    if (type === 'ignition') damage = Math.round(200 * factor);
    if (type === 'overload') {
      if (power === 1) {
        state.nextHitGuaranteedCrit = true;
        state.nextHitCritChance = null;
      } else if (!state.nextHitGuaranteedCrit) {
        state.nextHitCritChance = power;
      }
    }
    if (type === 'fracture') {
      const bleed = state.pending.at(-1);
      if (bleed) {
        bleed.amount += Math.round(bleed.amount * .5 * factor);
        event('fractureBleed', [String(Math.round(50 * factor))]);
      } else {
        damage = Math.round(150 * factor);
      }
    }
    if (state.bossId === 1) {
      state.overheatUntil = attack.now + DAY;
      event('overheat');
    }
    if (type === 'overload' && power < 1) event('companionOverload');
    else if (type !== 'fracture' || damage > 0) event(type, damage ? [String(damage)] : []);
    return damage;
  }

  function placeMark(state, attack, element, duration, event) {
    state.activeElementalMark = {element, appliedByPlayerId: attack.attackerId, expiresAt: attack.now + duration};
    event('mark', [element]);
  }

  function resonanceBuff(state, now) {
    const active = new Set(Object.values(state.players).flatMap(p => p.buffs).filter(b => b.until > now).map(b => b.kind));
    return (active.has('resonanceTeam') ? .10 : 0) + (active.has('resonanceTrap') ? .10 : 0);
  }

  function tacticalDamage(state, attack, fmt, talent, triggers, boostValue, breaks) {
    const {nominal, attackerId} = attack;
    let extra = 0;
    if (talent('heavyGrip') && nominal >= 15) extra += .08;
    if (breaks && talent('shieldBreaker')) extra += .15;
    if (talent('execution') && (state.tier > 1 || state.hp < fmt.tierHP(state.tier) * .3)) extra += .15;
    if (talent('colossus') && !triggers) extra += .05;
    if (talent('eliteHunter') && (attack.trap > 0 || activeMark(state, attack.now))) extra += .08;
    if (talent('innerFlow') && state.lastAttackPlayerId && state.lastAttackPlayerId !== attackerId) extra += .08;
    if (talent('constancy') && attack.recentDays >= 3) extra += .10;
    const base = attack.rawPersonal === undefined ? attack.damage * (1 + capPersonal(extra)) * (1 + Math.min(.25, boostValue)) : fmt.scaleDamage({
      ...attack.scale, personal: capPersonal(attack.rawPersonal + extra), team: Math.min(.25, attack.scale.team + boostValue)
    });
    return base;
  }

  function consumeQueue(state, attackerId, limit, efficiency, fmt) {
    let spent = 0, total = 0;
    const donors = new Set();
    state.resonanceQueue = state.resonanceQueue.flatMap(block => {
      if (limit <= 0 || block.playerId === attackerId) return [block];
      const consumed = Math.min(block.amount, limit);
      limit -= consumed;
      spent += consumed;
      const nextTotal = Math.round(spent * efficiency);
      fmt.creditDamage(state, nextTotal - total, attackerId, block.playerId);
      total = nextTotal;
      donors.add(block.playerId);
      return consumed < block.amount ? [{...block, amount: block.amount - consumed}] : [];
    });
    return {total, donors};
  }

  function addBoost(state, attack, value) {
    const current = state.nextAllyBoosts.find(b => b.playerId === attack.attackerId);
    if (current) current.value = Math.min(.25, current.value + value);
    else state.nextAllyBoosts.push({playerId: attack.attackerId, value});
  }

  function finishEffects(state, attack, contributor, talents, hasReaction, donors, result, fmt) {
    const {now, effect, key, day, attackerId} = attack;
    const {cost, value} = actionTerms(attack);
    const guarded = result.hits.some(hit => hit.guarded);
    const energyCost = cost + (state.bossId === 3 && guarded ? 1 : 0);
    contributor.spent += energyCost;
    if (attack.weapon) contributor.weaponDay = day;
    if (effect === 'med') contributor.meditationDay = day;
    if (effect === 'gift' && attack.targetId) fmt.player(state, attack.targetId).received += value;
    if (hasReaction && talents.has('legendaryWeapon')) contributor.received += 3;
    for (const id of donors) {
      const source = fmt.player(state, id);
      if (source.resonantMonk && (source.resonanceEnergy || 0) < 3) {
        source.resonanceEnergy = (source.resonanceEnergy || 0) + 1;
        source.received++;
      }
    }
    contributor.blessing = talents.has('blessing');
    contributor.resonantMonk = talents.has('resonantMonk');
    contributor.buffs = contributor.buffs.filter(buff => buff.until > now);
    const buff = (kind, amount, duration) => contributor.buffs.push({kind, value: amount, until: now + duration, rally: key === 'rf'});
    if (effect === 'team' || effect === 'trap') {
      const duration = effect === 'team' && key !== 'rf' && talents.has('guardian') ? DAY * 1.5 : DAY;
      buff(effect, value, duration);
      for (const [kind, active] of [['resonanceTeam', effect === 'team' && key !== 'rf' && talents.has('amplifiedCry')],
        ['resonanceTrap', effect === 'trap' && talents.has('tracker')]]) {
        if (!active) continue;
        contributor.buffs = contributor.buffs.filter(b => b.kind !== kind);
        buff(kind, .10, duration);
      }
    }
    if (!contributor.days.includes(day)) contributor.days.push(day);
    contributor.name = attack.name;
    contributor.classId = attack.classId || '';
    contributor.hits = [...contributor.hits.slice(-3), {k: key, t: now, d: result.directDamage,
      cr: result.hits.some(hit => hit.critical), bl: guarded}];
    if (result.hits.length) state.lastAttackPlayerId = attackerId;
    state.updatedAt = now;
    state.revision++;
    return energyCost;
  }

  function resolve(previous, attack, rolls, fmt, blessing) {
    const {attackerId, effect, key, now, day} = attack;
    const state = fmt.advanceRaid(previous, now, attack.healDays);
    state.activeElementalMark = activeMark(state, now);
    const contributor = fmt.player(state, attackerId);
    const talents = new Set(attack.talents || []);
    const has = id => talents.has(id);
    const events = [];
    const event = (summary, tags = []) => events.push(tags.length ? summary + ':' + tags[0] : summary);
    const breach = () => {
      if (state.bossId !== 0) return;
      state.breachUntil = now + DAY;
      event('breach');
    };
    const hits = [], nominal = attack.nominal ?? attack.cost;
    const act = {...attack, nominal};
    const treatsAsFire = fireKeys.includes(key);
    const underground = isUnderground(state, day);
    const interval = () => guardInterval(state, now, fmt.isEnraged(state));
    const prime = () => {
      if (state.guardDisabledUntil > now || state.isGuardActive || state.guardHitCounter < interval()) return;
      state.isGuardActive = true;
      state.guardHitCounter = 0;
    };
    if (effect === 'pure') {
      if (state.isGuardActive) event('guardBroken');
      state.guardDisabledUntil = now + DAY;
      state.isGuardActive = false;
      state.guardHitCounter = 0;
      breach();
    }
    if (treatsAsFire && state.bossId === 4) state.lastFireAt = now;
    prime();

    let directDamage = 0;
    const damaging = attack.damage > 0;
    const canConsume = damaging && state.resonanceQueue.some(b => b.playerId !== attackerId && b.amount > 0);
    const boostValue = damaging ? state.nextAllyBoosts.reduce((sum, b) => sum + (b.playerId !== attackerId ? b.value : 0), 0) : 0;
    if (damaging) state.nextAllyBoosts = state.nextAllyBoosts.filter(b => b.playerId === attackerId);
    const eligiblePreparation = (id, protect = true) => {
      const token = attack.preparations?.[id];
      const stored = contributor.preparations?.[id];
      return damaging && has(id) && token && (!stored || token > stored) && (!protect || !has('secondWind') || nominal > 5);
    };
    const heavyLoad = eligiblePreparation('heavyLoad');
    const wolfStride = eligiblePreparation('wolfStride');
    const harmony = eligiblePreparation('harmony', false);
    for (const [id, token] of Object.entries({heavyLoad, wolfStride, harmony})) {
      if (token) (contributor.preparations ||= {})[id] = token;
    }
    const stretch = damaging && state.bossId === 3 && attack.stretchSeconds >= 600 && contributor.stretchGuardDay !== day;
    if (stretch) contributor.stretchGuardDay = day;
    const opening = has('openingShot') && ['r1', 'mr1'].includes(key);
    const rhythm = has('rhythmBreaker') && attack.streak >= 3 && ['m2', 'gm3', 'mr'].includes(key);
    const forge = attack.weapon && attack.forgeLevel >= 5;
    const element = elements[key];
    let forgeTick = forge && (state.guardHitCounter > 0 || !element) && !state.isGuardActive;
    const longerMark = has('weaponMaster') || (forge && !forgeTick);
    const expired = !activeMark(state, now);
    const guarantee = effect === 'wcrit';
    const baseCrit = attack.baseCrit ?? attack.critChance ?? .1;
    const bonusCrit = (attack.critBonus || 0) + (has('quickArrow') && nominal <= 5 ? .10 : 0)
      + (has('warSmith') && attack.weapon ? .10 : 0) + (blessing ? .10 : 0)
      + (state.bossId === 1 && nominal >= 15 && state.overheatUntil > now ? .15 : 0);
    const chance = (baseCrit + Math.min(.25, bonusCrit)) * (state.bossId === 5 ? 1.5 : 1);
    if (damaging) {
      const count = effect === 'dual' ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const paused = state.guardDisabledUntil > now;
        const active = !paused && state.isGuardActive;
        const stretchBypass = stretch && active;
        const breaks = active && (effect === 'unblk' || effect === 'pierce' || opening || rhythm || has('shieldBreaker'));
        const guarded = active && !breaks && !stretchBypass;
        if (active) {
          state.isGuardActive = false;
          state.guardHitCounter = 0;
          if (breaks) {
            event('guardBroken');
            breach();
          } else if (stretchBypass) {
            event('stretch');
          }
        } else if (!paused) {
          state.guardHitCounter = Math.max(0, state.guardHitCounter + 1 - (has('shieldBreaker') ? 2 : 0) - (forgeTick ? 1 : 0));
          forgeTick = false;
        }
        const critical = !guarded && (state.nextHitGuaranteedCrit || guarantee || rolls[i] < Math.max(chance, state.nextHitCritChance || 0));
        if (!guarded) {
          state.nextHitGuaranteedCrit = false;
          state.nextHitCritChance = null;
        }
        let trait = 1;
        if (state.bossId === 0 && state.breachUntil > now) trait *= 1.25;
        if (state.bossId === 1) trait *= nominal >= 15 ? 1.25 : nominal <= 5 && effect !== 'pierce' ? .75 : 1;
        if (underground && effect !== 'pierce') trait *= .5;
        if (state.bossId === 3 && (critical || effect === 'trap')) trait *= 1.25;
        if (state.bossId === 4 && treatsAsFire) trait *= 1.30;
        if (key === 'wpn' && expired) trait *= 1.15;
        const attackDamage = tacticalDamage(state, act, fmt, has, canConsume, boostValue, breaks);
        const amount = Math.round(attackDamage * trait * (critical ? 2 : 1) * (guarded ? has('ironBlood') ? .7 : .5 : 1));
        fmt.creditDamage(state, amount, attackerId);
        directDamage += amount;
        hits.push({amount, critical, guarded});
        prime();
      }
    }
    if (effect === 'bleed' && hits[0] && !hits[0].guarded) {
      state.pending.push({t: Math.min(now + DAY, state.endsAt - 1), playerId: attackerId, amount: hits[0].amount});
    }
    const mark = state.activeElementalMark;
    const alliedMark = mark && mark.appliedByPlayerId !== attackerId;
    const weaponReaction = alliedMark && reactionFor(mark.element, element);
    const companionReaction = alliedMark && damaging && has('deepBond') && permittedElement(attack.companionElement)
      && reactionFor(mark.element, attack.companionElement);
    const markElement = element || (has('keenEye') && hits.some(h => h.critical) && permittedElement(attack.weaponElement) ? attack.weaponElement : '');
    const reaction = key !== 'wpn' && (weaponReaction || companionReaction);
    let reactionDamage = 0;
    if (key === 'wpn' && !expired) {
      state.activeElementalMark.expiresAt += DAY;
      event('extended', [state.activeElementalMark.element]);
    } else if (reaction) {
      reactionDamage = detonate(state, act, reaction, weaponReaction ? 1 : .75, event);
    } else if (markElement) {
      placeMark(state, act, markElement, DAY * (longerMark ? 2 : 1), event);
    }
    if (!reaction && damaging && !state.activeElementalMark && has('wildBond')
        && permittedElement(attack.companionElement) && attack.companionElement === attack.bossWeakness && contributor.wildMarkDay !== day) {
      placeMark(state, act, attack.companionElement, DAY, event);
      contributor.wildMarkDay = day;
    }
    directDamage += reactionDamage;
    fmt.creditDamage(state, reactionDamage, attackerId);
    const {total: resonanceTriggered, donors} = consumeQueue(state, attackerId, directDamage, wolfStride ? 1.25 : 1, fmt);
    prime();

    const baseRate = Math.max(.25, (attack.weapon && attack.forgeLevel >= 10) || (has('tireless') && nominal <= 5) ? .5 : 0,
      has('lightMending') && isSupport(effect) && key !== 'rf' ? 1 : 0);
    const extraRate = resonanceBuff(state, now) + (has('beastFriend') ? attack.companionBond || 0 : 0);
    const rate = base => (base + extraRate) * (underground ? 2 : 1) * (heavyLoad ? 1.2 : 1)
      * (has('enlightenment') && attack.recentDays >= 3 && (attack.weapon || specialtyKeys.includes(key)) ? 2 : 1);
    const generated = hits.reduce((sum, hit) => {
      const base = Math.max(baseRate, hit.critical && has('clearMind') ? .35 : 0);
      return sum + hit.amount * (rate(base) + (state.bossId === 5 && hit.critical ? .15 : 0));
    }, reactionDamage * rate(baseRate));
    const amount = Math.round(generated) + (reaction && has('catalyst') ? 150 : 0);
    if (amount > 0) state.resonanceQueue.push({playerId: attackerId, amount});
    if (harmony) addBoost(state, act, .10);
    if (effect === 'pure' && has('clarity')) addBoost(state, act, .15);
    log(state, attack, key, events);
    const result = {state, directDamage, resonanceTriggered, hits};
    result.energyCost = finishEffects(state, act, contributor, talents, !!reaction, donors, result, fmt);
    return {result, usedBlessing: [...donors].some(id => previous.players[id]?.blessing)};
  }

  function resolveAttack(previous, attack, rng, fmt) {
    const rolls = Array.from({length: attack.effect === 'dual' ? 2 : 1}, rng);
    const blessing = previous.resonanceQueue.some(b => b.playerId !== attack.attackerId && previous.players[b.playerId]?.blessing);
    const {result, usedBlessing} = resolve(previous, attack, rolls, fmt, blessing);
    return blessing && !usedBlessing ? resolve(previous, attack, rolls, fmt, false).result : result;
  }

  return {elements, activeMark, isUnderground, isCold, guardInterval, reactionFor, actionTerms, resolveAttack};
})();

if (typeof module !== 'undefined') module.exports = RaidTactics;
