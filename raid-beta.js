/* Adaptation du moteur de raid à l'état de l'appli et aux raids partagés. */
const raidBetaCache = new Map(), raidBetaReads = new Map();
let raidBetaWatch = null, raidBetaBusy = false;

function raidBetaContext(week) {
  const saved = S.raidBetaSessions?.[week];
  if (!RaidEngine.usesBeta(week, S.raidW?.[week]?.rulesVersion)) return null;
  if (!saved && S.raidW?.[week]?.log?.length) return null;
  if (saved) return saved;
  const uid = fbMe()?.uid || (fbIs(FRS().file || '') ? FRS().file.slice(3) : '');
  if (S.guild) return {week, guildId: S.guild.id, id: week, playerId: uid || S.guild.me || ''};
  if (!uid) return {week, id: 'local-' + week, playerId: 'local', local: true};

  /* Le raid entre amis est partagé par les comptes dont le groupe de participants coïncide. */
  const friends = FRS().list.map(f => f.c || '').filter(f => fbIs(f) && /^[\w-]{1,64}$/.test(f.slice(3))).map(f => f.slice(3));
  const participants = [...new Set([uid, ...friends])].sort();
  const roster = JSON.stringify(participants);
  const fingerprint = [hashStr(roster), hashStr('raid' + roster), hashStr([...roster].reverse().join(''))].join('~');
  return {week, id: week + '~' + fingerprint, playerId: uid, participants};
}

const raidBetaKey = c => c.guildId ? c.guildId + '/' + c.id : c.id;
const raidBetaDoc = c => c.guildId
  ? fbDb().collection('guilds').doc(c.guildId).collection('raidWeeks').doc(c.id)
  : fbDb().collection('friendRaidWeeks').doc(c.id);
const raidBetaStored = c => c.local ? S.raidBetaSolo?.[c.week] : raidBetaCache.get(raidBetaKey(c));
function raidBetaEmpty(c) {
  const end = new Date(c.week + 'T00:00:00');
  end.setDate(end.getDate() + 7);
  return RaidEngine.createRaid(c.week, raBossIdx(c.week), +end);
}

function raidBetaRemember(c) {
  const sessions = S.raidBetaSessions = S.raidBetaSessions || {};
  sessions[c.week] = c;
}

function raidBetaRows(c, state) {
  const guild = S.guild?.id === c.guildId ? S.guild : null;
  const names = new Map((guild?.mem || []).map(m => [m.uid, m.n]));
  for (const f of FRS().list) if (fbIs(f.c || '')) names.set(f.c.slice(3), frData[f.c]?.d?.name || f.n);
  const ids = new Set([c.playerId, ...Object.keys(state.players), ...(guild?.mem || []).map(m => m.uid), ...(c.participants || [])]);
  return [...ids].filter(Boolean).map(id => {
    const p = Object.hasOwn(state.players, id) ? state.players[id] : null;
    const me = id === c.playerId, direct = p?.directDamage || 0, resonance = p?.resonanceTriggeredByOthers || 0;
    const member = guild?.mem?.find(m => m.uid === id);
    const friend = frData['fb:' + id]?.d;
    const activity = me ? raDays(c.week) : member?.ra?.wk === c.week ? member.ra.ds : cardRa(friend, c.week)?.ds;
    return {id, me, n: me ? T('Moi', 'Me') : names.get(id) || p?.name || T('Aventurier', 'Adventurer'),
      r: direct, e: direct + resonance, resonance, cl: me ? clsCur() : p?.classId || member?.cl,
      ra: {ds: [...new Set([...(activity || []), ...(p?.days || [])])], h: p?.hits || []}};
  }).sort((a, b) => b.e - a.e || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function raidBetaSnapshot(c, base = raidBetaStored(c) || raidBetaEmpty(c), now = Date.now()) {
  const activity = raidBetaRows(c, base);
  const newHeal = raHeal(c.week, activity, 3000).days.map(key => {
    const end = new Date(key + 'T00:00:00');
    end.setDate(end.getDate() + 1);
    return {key, at: +end};
  });
  const state = RaidEngine.advanceRaid(base, Math.min(now, base.endsAt), newHeal);
  const rows = raidBetaRows(c, state);
  const buffs = Object.values(state.players).flatMap(p => p.buffs).filter(b => b.until > now);
  const sum = (kind, max) => Math.min(max, buffs.filter(b => b.kind === kind).reduce((n, b) => n + b.value, 0));
  const bacts = raBossActs(c.week, rows);
  const curse = bacts.some(b => b.k === 'curse' && b.d === dkey(new Date(now - 864e5))) ? .1 : 0;
  const killers = state.finisher ? [state.finisher.attackerId, state.finisher.sourceId] : [];
  const cap = RaidEngine.tierHP(state.tier);
  return {context: c, state, rows, goal: cap, tot: cap - state.hp, done: state.tier > 1,
    act: rows.filter(r => r.r > 0).length, guild: S.guild?.id === c.guildId ? S.guild : null,
    team: sum('team', .25), trap: sum('trap', .3), pure: state.guardDisabledUntil > now,
    party: new Set(rows.filter(r => r.r > 0 && r.cl).map(r => r.cl)).size >= 3 ? .1 : 0,
    heal: {hp: state.healedHP || 0, days: state.healedDays}, bacts, curse,
    killer: rows.find(r => killers.includes(r.id)), killers};
}

function raidBetaEnergy(st) {
  const {week, playerId} = st.context, p = st.state.players[playerId];
  const bonus = S.raBon?.wk === week ? +S.raBon.n || 0 : 0;
  const penalty = Object.entries(S.raHitD || {}).filter(([key, value]) => key.startsWith(week + ':') && value === 'h').length * RA_STRIKE;
  return Math.max(0, raEarn(week) + bonus + (p?.received || 0) - penalty - (p?.spent || 0));
}

function raidBetaAction(st, key, now) {
  const {state, context} = st, {playerId} = context, atk = RA_ATK[key], p = state.players[playerId];
  const day = dkey(new Date(now)), weapon = key.startsWith('wp');
  const rallyCount = (p?.buffs || []).filter(b => b.rally && b.until > now).length;
  if (!atk || !(raList(clsCur()).includes(key) || (weapon && key === wpAtkK()) ||
      (key === 'rf' && p?.directDamage >= RAID_SOLO_CAP && rallyCount < 3))) return null;
  if (now >= state.endsAt || (weapon && p?.weaponDay === day)) return null;
  const effect = atk[4], value = atk[5];
  if (effect === 'med' && (p?.meditationDay === day || !S.history.some(h => dkey(h.date) === day))) return null;
  const target = effect === 'gift' && st.rows.filter(r => !r.me).sort((a, b) => a.e - b.e)[0];
  if (effect === 'gift' && !target) return null;
  const bi = state.bossId, nominal = atk[2], cost = effect === 'med' ? -value : effect === 'refund' ? nominal - value : nominal;
  const targetId = target?.id || '';
  const trait = bi === 1 ? (nominal >= 15 ? 1.2 : nominal <= 5 ? .8 : 1)
    : bi === 2 && raUnder() ? .5 : bi === 3 && effect === 'trap' ? 1.25
    : bi === 4 && ['m1', 'm2', 'gm', 'gm3'].includes(key) ? 1.3 : 1;
  const personal = raBon(attrB.dmg() + (eqCur()?.bon || 0) + compRaidB() + compElB(bi));
  const damage = RaidEngine.scaleDamage({nominal, damagePerEnergy: RA_PT, multiplier: raMult(key), team: st.team,
    party: st.party, trap: st.trap, personal, elixir: forceB(), curse: st.curse});
  const critChance = ((effect === 'crit' ? value : clsCur() === 'mr' ? .2 : .1)
    + Math.min(.25, attrB.crit())) * raCritMult(bi, context.week);
  return {key, attackerId: playerId, classId: clsCur(), name: myNm().slice(0, 24), day, now, weapon,
    cost, effect, value, targetId, damage, critChance, trait: effect === 'pierce' ? Math.max(1, trait) : trait,
    criticalTrait: bi === 3 ? 1.25 : effect === 'pierce' ? Math.max(1, trait) : trait};
}

function raidBetaPreview(c, key) {
  const now = Date.now(), st = raidBetaSnapshot(c, undefined, now), attack = raidBetaAction(st, key, now);
  if (!attack) return null;
  const rolls = attack.effect === 'dual' ? [[0, 0], [0, 1], [1, 0], [1, 1]] : [[0], [1]];
  const outcomes = rolls.map(sequence => {
    let i = 0;
    return RaidEngine.resolveAttack(st.state, attack, () => sequence[i++]);
  });
  const limits = key => {
    const values = outcomes.map(result => result[key]);
    return [Math.min(...values), Math.max(...values)];
  };
  const cost = limits('energyCost');
  return {direct: limits('directDamage'), resonance: limits('resonanceTriggered'), cost, attack,
    guard: outcomes.some(r => r.hits.some(hit => hit.guarded)), enough: raidBetaEnergy(st) >= cost[1]};
}

function raidBetaAsk(key) {
  const c = raidBetaContext(wkKey(new Date())), preview = c && raidBetaPreview(c, key);
  if (!preview) { toast(T('Cette attaque est indisponible.', 'This attack is unavailable.')); return; }
  const {direct, resonance, cost, guard, attack, enough} = preview;
  if (!enough) { toast(T('Pas assez d’énergie de raid.', 'Not enough raid energy.')); return; }
  const range = ([a, b]) => a === b ? a.toLocaleString(LOC()) : `${a.toLocaleString(LOC())}–${b.toLocaleString(LOC())}`;
  const text = T(`Dégâts estimés ${range(direct)} · Résonance ${range(resonance)}.`,
    `Estimated damage ${range(direct)} · Resonance ${range(resonance)}.`);
  const warning = guard ? T(' La Garde peut réduire un coup de moitié.', ' Guard can halve one hit.')
    : attack.effect === 'pure' ? T(' Désactive la Garde pendant 24 h.', ' Disables Guard for 24 h.')
    : raidBetaSnapshot(c).state.isGuardActive && ['unblk', 'pierce'].includes(attack.effect)
      ? T(' Cette attaque brise la Garde.', ' This attack breaks Guard.') : '';
  const spend = range(cost);
  const price = cost[0] > 0 ? T(` Coût de ${spend} en énergie.`, ` Costs ${spend} energy.`) : '';
  askConfirm(text + warning + price, raName(key)).then(ok => { if (ok) raidBetaAttack(c, key); });
}

async function raidBetaAttack(c, key) {
  if (raidBetaBusy || c.week !== wkKey(new Date())) return;
  raidBetaBusy = true;
  try {
    const rolls = [Math.random(), Math.random()];
    const play = base => {
      if (base.rulesVersion !== CURRENT_RAID_RULES_VERSION) return null;
      const now = Math.max(Date.now(), base.updatedAt);
      const st = raidBetaSnapshot(c, base, now), attack = raidBetaAction(st, key, now);
      if (!attack) return null;
      let roll = 0;
      const result = RaidEngine.resolveAttack(st.state, attack, () => rolls[roll++]);
      return raidBetaEnergy(st) >= result.energyCost ? result : null;
    };
    let result;
    if (c.local) {
      result = play(raidBetaStored(c) || raidBetaEmpty(c));
      if (result) (S.raidBetaSolo = S.raidBetaSolo || {})[c.week] = result.state;
    } else {
      const account = await fbSignIn(false);
      if (!account || account.uid !== c.playerId) throw Error('raid-auth');
      const ref = raidBetaDoc(c);
      result = await fbDb().runTransaction(async tx => {
        const doc = await tx.get(ref);
        const next = play(doc.exists ? doc.data().state : raidBetaEmpty(c));
        if (!next) return null;
        tx.set(ref, {state: next.state, lastActor: c.playerId, ...(c.participants ? {participants: c.participants} : {})});
        return next;
      });
      if (result) raidBetaAccept(c, result.state);
    }
    if (!result) {
      if (cur().v === 'graid') raRefresh();
      toast(T('Le raid a changé. Vérifie l’énergie et la Garde avant de réessayer.', 'The raid changed. Check energy and Guard before trying again.'));
      return;
    }
    raidBetaRemember(c);
    save();
    raidBetaReward(c, result.state);
    if (cur().v === 'graid') raRefresh();
    const {directDamage, resonanceTriggered, hits} = result;
    const hit = document.querySelector('#app .rdart');
    raFx(hit, key, hits.some(h => h.guarded));
    if (hits.length) sfx(hits.some(h => h.guarded) ? 'block' : RA_SND[key] || 'slash');
    if (directDamage) toast(T(`${directDamage} dégâts directs · ${resonanceTriggered} de Résonance déclenchée`, `${directDamage} direct damage · ${resonanceTriggered} Resonance triggered`));
    else if (key === 'rf') toast(T('Renfort actif · +5 % de dégâts pendant 24 h', 'Rally active · +5% damage for 24 h'));
    else if (result.energyCost < 0) toast(T('+2 énergie de raid', '+2 raid energy'));
    raShare();
  } catch (error) {
    toast(error?.message === 'raid-auth'
      ? T('Connecte-toi avec Google pour attaquer dans ce raid partagé.', 'Sign in with Google to attack in this shared raid.')
      : T('Le raid partagé est indisponible. Réessaie une fois connecté.', 'The shared raid is unavailable. Try again once connected.'));
  } finally {
    raidBetaBusy = false;
  }
}

function raidBetaReward(c, raw) {
  if (!raw || raw.rulesVersion !== CURRENT_RAID_RULES_VERSION) return;
  const st = raidBetaSnapshot(c, raw);
  const {gold, chests} = RaidEngine.rewards(st.state, c.playerId, Date.now());
  if (gold) giveGold('rkill', c.week, gold, gold === 15 ? T('Coup de grâce · +15 Or', 'Finishing blow · +15 Gold') : T('Coup de grâce combiné · +10 Or', 'Combined finishing blow · +10 Gold'));
  if (!chests.length) return;
  giveGold('raid', c.week, GOLD2.raid, T('Raid réussi · +50 Or', 'Raid cleared · +50 Gold'));
  if (st.guild) {
    const bosses = (S.gRaid = S.gRaid || {})[st.guild.id] ||= [];
    if (!bosses.includes(st.state.bossId)) bosses.push(st.state.bossId);
  }
  raLoot(c.week, st);
  const all = S.chests = S.chests || [], given = S.raidBetaChests = S.raidBetaChests || {};
  let added = 0;
  chests.forEach((rarity, i) => {
    const id = 'raid:' + c.week + ':' + (i + 1);
    if (given[id]) return;
    if (!all.some(chest => chest.id === id)) {
      all.push(chestFill({id, t: st.state.endsAt + i, open: false, noxp: 1}, rarity));
      added++;
    }
    given[id] = true;
  });
  if (added) {
    save();
    notifAdd({type: 'reward', key: 'raid-tiers:' + c.week, name: T('Butin du raid', 'Raid loot'),
      txt: T(`${added} coffre(s) de palier dans tes coffres.`, `${added} tier chest(s) added to your chests.`)});
  }
}

function raidBetaCheck(week) {
  const c = raidBetaContext(week);
  if (!c) return;
  const key = raidBetaKey(c);
  const cached = raidBetaStored(c);
  if (cached) raidBetaReward(c, cached);
  if (c.local || raidBetaWatch?.key === key || !navigator.onLine || !fbMe() ||
      S.raidBetaSettled?.[key] || (Date.now() - (raidBetaReads.get(key) || 0)) < 60000) return;
  raidBetaReads.set(key, Date.now());
  raidBetaDoc(c).get({source: 'server'}).then(doc => {
    if (!doc.exists) return;
    const raw = doc.data().state;
    raidBetaAccept(c, raw);
    if (Date.now() >= raw.endsAt && raidBetaSnapshot(c, raw).done) {
      (S.raidBetaSettled = S.raidBetaSettled || {})[key] = true;
      save();
    }
    if (week !== wkKey(new Date()) && !raidBetaSnapshot(c, raw).done) eggCheck(week);
  }).catch(() => {});
}

function raidBetaAccept(c, raw) {
  const key = raidBetaKey(c);
  if (!raw || raw.revision < (raidBetaCache.get(key)?.revision || 0)) return;
  raidBetaCache.set(key, raw);
  raidBetaReward(c, raw);
  if (c.week === wkKey(new Date()) && cur().v === 'graid') raRefresh();
  if (c.week === wkKey(new Date()) && cur().v === 'gchat') gcRefresh();
}

function raidBetaObserve(view) {
  const c = (view === 'graid' || view === 'gchat') && raidBetaContext(wkKey(new Date()));
  const key = c && !c.local && fbMe() && document.visibilityState === 'visible' ? raidBetaKey(c) : '';
  if (raidBetaWatch?.key === key) return;
  if (raidBetaWatch) raidBetaWatch.stop();
  raidBetaWatch = null;
  if (!key) return;
  const stop = raidBetaDoc(c).onSnapshot(doc => {
    if (doc.exists) raidBetaAccept(c, doc.data().state);
  }, () => { raidBetaWatch = null; });
  raidBetaWatch = {key, stop};
}

document.addEventListener('visibilitychange', () => raidBetaObserve(cur().v));

function raidBetaTier(tier) {
  return tier === 1 ? T('Palier 1', 'Tier 1')
    : tier === 2 ? T('Palier 2 – Argent', 'Tier 2 – Silver')
    : tier === 3 ? T('Palier 3 – Or', 'Tier 3 – Gold')
    : T(`Palier ${tier} – Prestige`, `Tier ${tier} – Prestige`);
}

function raidBetaCard(st) {
  const {state, rows, context} = st;
  raBossApply(context.week, st);
  const bi = state.bossId, now = Date.now(), enraged = RaidEngine.isEnraged(state), energy = raidBetaEnergy(st), me = state.players[context.playerId];
  const fmt = n => n.toLocaleString(LOC());
  const boss = RAID_BOSS[bi], weak = EL[RA_WEAK[bi]];
  const trait = bi === 0 ? T('La Garde se prépare tous les 2 coups, même quand Murmagma est enragé.', 'Guard readies every 2 hits, even when Magmawall is enraged.')
    : bi === 3 ? T('Un coup réduit par la Garde coûte 1 énergie de plus. Les pièges et critiques réussis font +25 %.', 'A hit reduced by Guard costs 1 extra energy. Traps and successful critical hits deal +25%.')
    : bi === 5 ? T('Les critiques sont 50 % plus fréquents. Tordorage s’enrage à 70 % des PV du premier palier.', 'Critical hits are 50% more likely. Stormcoil enrages at 70% HP in Tier 1.')
    : T(RA_TRAIT[bi][2], RA_TRAIT[bi][3]);
  const untilGuard = Math.max(1, RaidEngine.getGuardInterval(bi, enraged) - state.guardHitCounter);
  const guard = st.pure ? T('Garde désactivée', 'Guard disabled')
    : state.isGuardActive ? T('Garde ACTIVE · prochain coup ×0,50', 'Guard ACTIVE · next hit ×0.50')
    : T(`Garde dans ${untilGuard} coup${untilGuard > 1 ? 's' : ''}`, `Guard in ${untilGuard} hit${untilGuard > 1 ? 's' : ''}`);
  const available = state.resonanceQueue.reduce((n, b) => n + (b.playerId !== context.playerId ? b.amount : 0), 0);
  const own = state.resonanceQueue.reduce((n, b) => n + (b.playerId === context.playerId ? b.amount : 0), 0);
  const help = T('Chaque attaque ajoute 25 % de ses dégâts à la Résonance. Les coups des coéquipiers la déclenchent, jusqu’à hauteur de leurs propres dégâts. Les attaques font avancer le raid jusqu’au dimanche soir. Il faut 750 dégâts directs pour le butin des paliers.', 'Every attack adds 25% of its damage to Resonance. Teammates trigger it with their hits, up to the damage they deal themselves. Attacks advance the raid until Sunday night. Tier loot requires 750 direct damage.');
  const atk = key => {
    const a = RA_ATK[key], valid = raidBetaAction(st, key, now);
    const cost = a[4] === 'med' ? '+2' : a[4] === 'refund' ? a[2] - a[5] : a[2];
    const ready = valid && energy >= valid.cost;
    const desc = ['pure'].includes(a[4]) ? T('Désactive la Garde pendant 24 h.', 'Disables Guard for 24 h.') : T(a[6], a[7]);
    return `<button class="rdatk${ready ? '' : ' off'}" data-act="ra-atk" data-k="${key}" ${ready ? '' : 'disabled'}><span class="rdatkt"><span class="row between"><b>${esc(raName(key))}</b><span class="rdcost">${cost} ${T('pts', 'pts')}</span></span><span class="rdatkd">${esc(desc)}</span></span></button>`;
  };
  const equipped = eqCur(), keys = [...(equipped ? [wpAtkK()] : []), ...raList(clsCur()), ...(me?.directDamage >= RAID_SOLO_CAP ? ['rf'] : [])];
  const totalResonance = own + available;
  const rewards = Array.from({length: Math.min(4, state.tier - 1)}, (_, i) => T(CHR[[1, 2, 3, 1][i]][0], CHR[[1, 2, 3, 1][i]][1]));
  return `<div class="rdhero ${enraged ? 'enr' : ''}" style="--ec:${weak[2]}">
    <div class="rdtop"><span>${st.guild ? esc(st.guild.name || '') : context.participants?.length > 1 ? T('Avec tes amis', 'With your friends') : T('Raid solo', 'Solo raid')}</span><span class="rdchip">${raidBetaTier(state.tier)}</span></div>
    <div class="rdstage"><span class="bart rdart tr${bi}${raState(bi, {...st, done: false})}"><span class="rdaura"></span><img src="boss/r${bi}.webp" alt=""></span></div>
    <div class="rdname"><b>${esc(T(...boss))}</b>${enraged ? `<span class="rdph">${T('ENRAGÉ', 'ENRAGED')}</span>` : ''}</div>
    ${raSayHtml(bi, state.hp / st.goal, false)}
    <div class="rdhpbar"><i style="width:${100 * state.hp / st.goal}%"></i><span>${fmt(state.hp)} / ${fmt(st.goal)} ${T('PV', 'HP')}</span></div>
    <div class="rdsub"><span>${T('Jusqu’au dimanche soir', 'Until Sunday night')}${ib(T('Règles du raid', 'Raid rules'), help)}</span>${loreBtn('lore-r', bi)}</div>
    ${raBackHtml(context.week, {...st, done: false}, bi)}
    ${st.heal.hp ? `<div class="rdst warn">${T(`Soin d’inactivité · +${fmt(st.heal.hp)} PV récupérés`, `Inactivity healing · +${fmt(st.heal.hp)} HP restored`)}</div>` : ''}</div>
    <div class="rdtiles"><div class="rdtile el" style="--ec:${weak[2]}"><b>${T(weak[0], weak[1])}</b><span>${T(`+50 % d’énergie · ${weak[3]}`, `+50% energy · ${weak[4]}`)}</span></div>
    <div class="rdtile"><b>${T(RA_TRAIT[bi][0], RA_TRAIT[bi][1])}</b><span>${esc(trait)}</span></div></div>
    <div class="rdst${state.isGuardActive ? ' warn' : ''}" data-raid-guard aria-live="polite">${guard}</div>
    <div class="rdtile" style="margin:8px 0"><b>${T('Résonance déclenchable', 'Available Resonance')} · ${fmt(available)}</b><div class="rdbar"><i style="width:${totalResonance ? 100 * available / totalResonance : 0}%"></i></div><small>${T(`${fmt(own)} en attente d’un coéquipier`, `${fmt(own)} waiting for a teammate`)}</small></div>
    ${rewards.length ? `<p class="small muted">${T('Coffres des paliers validés', 'Cleared tier chests')} · ${rewards.join(' · ')}${state.tier > 5 ? ` · +${state.tier - 5}` : ''}</p>` : ''}
    ${eggBanner({...st, done: st.done || context.local || (!context.guildId && context.participants?.length === 1)})}
    <div class="rden"><div class="row between"><b>${T('Tes attaques', 'Your attacks')}</b><span class="rdenpill">${T('Énergie', 'Energy')} <b>${fmt(energy)}</b></span></div>
    ${forceRow()}<div class="rdtools"><button class="rdtool eqbtn" data-act="eq-open">${equipped ? `${wpArt(equipped, 26)}<span>${esc(equipped.name)}</span>` : T('Équiper une arme', 'Equip a weapon')}</button><button class="rdtool" data-act="tal-open">${T('Talents', 'Talents')}</button></div>
    <div class="rdatks">${keys.map(atk).join('')}</div></div>
    <h4>${T('L’équipe', 'The team')}</h4><div class="rdlist">${rows.map(r => `<div class="rdm${r.me ? ' me' : ''}"><div class="row between"><b>${esc(r.n)}</b><b>${fmt(r.e)}</b></div><div class="small muted">${T(`${fmt(r.r)} dégâts directs · ${fmt(r.resonance)} de Résonance déclenchée par les alliés`, `${fmt(r.r)} direct damage · ${fmt(r.resonance)} Resonance triggered by allies`)}${st.killers.includes(r.id) ? ' · ' + T(st.killers.length > 1 ? 'Coup de grâce combiné' : 'Coup de grâce', st.killers.length > 1 ? 'Combined finishing blow' : 'Finishing blow') : ''}</div></div>`).join('')}</div>`;
}
