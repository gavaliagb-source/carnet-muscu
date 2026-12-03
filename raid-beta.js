/* Adaptation du moteur de raid à l'état de l'appli et aux raids partagés. */
const raidBetaCache = new Map(), raidBetaReads = new Map();
let raidBetaWatch = null, raidBetaBusy = false;

function raidBetaContext(week) {
  const saved = S.raidBetaSessions?.[week];
  if (!RaidEngine.usesBeta(week, S.raidW?.[week]?.rulesVersion)) return null;
  if (!saved && S.raidW?.[week]?.log?.length) return null;
  if (saved?.guildId) return {week, guildId: saved.guildId, id: week, playerId: saved.playerId};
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

const raidBetaKey = c => c.guildId ? c.guildId + '/' + c.week : c.id;
const raidBetaDoc = c => c.guildId
  ? fbDb().collection('guilds').doc(c.guildId).collection('raidWeeks').doc(c.week)
  : fbDb().collection('friendRaidWeeks').doc(c.id);
const raidBetaStored = c => c.local ? S.raidBetaSolo?.[c.week] : raidBetaCache.get(raidBetaKey(c));
const raidTacticalUpdate = state => (state.rulesVersion === 'v10_1_beta' || state.rulesVersion === 'v10_2_beta')
  && (typeof RaidTactics === 'undefined' || typeof ctSelected !== 'function' || !RaidEngine.usesTactics
    || (state.rulesVersion === 'v10_2_beta' && (typeof RaidFamiliars === 'undefined' || !RaidEngine.usesFamiliars)));
const raidTacticalDoc = (playerId, day) => fbDb().collection('raidTacticalUsers').doc(playerId).collection('days').doc(day);
/* 10.5.8 : Firestore enregistre NaN, Infinity et -0 comme décimaux, que les règles refusent. Le client les remplace avant l'écriture. */
function raidBetaClean(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? (Object.is(value, -0) ? 0 : value) : null;
  if (Array.isArray(value)) return value.map(raidBetaClean);
  if (value && typeof value === 'object') { const out = {}; for (const k in value) if (value[k] !== undefined) out[k] = raidBetaClean(value[k]); return out; }
  return value;
}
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
    const activity = me ? raDays(c.week, state.bossId === 4 && RaidEngine.usesTactics?.(state)) : member?.ra?.wk === c.week ? member.ra.ds : cardRa(friend, c.week)?.ds;
    return {id, me, n: me ? T('Moi', 'Me') : names.get(id) || p?.name || T('Aventurier', 'Adventurer'),
      r: direct, e: direct + resonance, resonance, cl: me ? clsCur() : p?.classId || member?.cl,
      ra: {ds: [...new Set([...(activity || []), ...(p?.days || [])])], h: p?.hits || []}};
  }).sort((a, b) => b.e - a.e || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function raidBetaSnapshot(c, base = raidBetaStored(c) || raidBetaEmpty(c), now = Date.now()) {
  const activity = raidBetaRows(c, base);
  const v12 = RaidEngine.usesFamiliars?.(base);
  const familiar = v12 && !raidTacticalUpdate(base) && raidFamiliarProfile(base, c.playerId, now);
  const liveBear = familiar?.id === 'ours' && familiar.rank === 2;
  const cover = v12 ? [
    ...Object.entries(base.players).flatMap(([id, p]) => liveBear && id === c.playerId ? [] : p.bearRestDays || []),
    ...raidBearDays(base, familiar, now)
  ] : [];
  const newHeal = raHeal(c.week, activity, 3000, now, cover).days.map(key => {
    const end = new Date(key + 'T00:00:00');
    end.setDate(end.getDate() + 1);
    return {key, at: +end};
  });
  const state = RaidEngine.advanceRaid(base, Math.min(now, base.endsAt), newHeal);
  const rows = raidBetaRows(c, state);
  const buffs = Object.values(state.players).flatMap(p => p.buffs).filter(b => b.until > now);
  const sum = (kind, max) => Math.min(max, buffs.filter(b => b.kind === kind).reduce((n, b) => n + b.value, 0));
  const bacts = raBossActs(c.week, rows);
  const curseDay = bacts.find(b => b.k === 'curse' && b.d === raidAdjacentDay(now, -1)
    && b.d !== state.dispelledCurseDay)?.d || '';
  const curse = curseDay ? .1 : 0;
  const killers = state.finisher ? [state.finisher.attackerId, state.finisher.sourceId] : [];
  const cap = RaidEngine.tierHP(state.tier);
  return {context: c, state, rows, goal: cap, tot: cap - state.hp, done: state.tier > 1,
    act: rows.filter(r => r.r > 0).length, guild: S.guild?.id === c.guildId ? S.guild : null,
    team: sum('team', .25), trap: sum('trap', .3), pure: state.guardDisabledUntil > now,
    party: new Set(rows.filter(r => r.r > 0 && r.cl).map(r => r.cl)).size >= 3 ? .1 : 0,
    heal: {hp: state.healedHP || 0, days: state.healedDays}, bacts, curse, curseDay,
    familiar, healAttempt: state.healedDays.length > base.healedDays.length,
    killer: rows.find(r => killers.includes(r.id)), killers};
}

function raidAdjacentDay(now, offset) {
  const date = new Date(now);
  date.setDate(date.getDate() + offset);
  return dkey(date);
}

const raidElements = {feu: 'feu', fou: 'foudre', ter: 'terre', gla: 'glace', ven: 'vent', lum: 'lumiere'};

function raidFamiliarProfile(state, playerId, now) {
  const c = compSt();
  const prior = state.players[playerId]?.familiar;
  const active = compOn() && GAME() && c.own[c.act] ? c.act : '';
  const id = prior?.swaps >= 1 ? prior.id : active;
  const owned = c.own[id];
  const stats = RaidFamiliars.profile({id, stage: owned ? bondLv(+owned.h || 0) + 1 : 0,
    mood: compRaidMood(now), modifier: attrB.beast(), weakness: raidElements[RA_WEAK[state.bossId]]});
  return {...stats, id, locked: id !== active};
}

function raidWorkouts(week, now, includeStretch = false) {
  const [start, end] = wkRange(week);
  return [...S.history, ...(includeStretch ? S.stretchLog || [] : [])].filter(h => {
    const t = +new Date(h.date);
    return t >= start && t < end && t <= now;
  });
}

function raidBearDays(state, familiar, now) {
  if (familiar?.id !== 'ours' || familiar.rank < 2) return [];
  return raidWorkouts(state.week, now, true).map(h => dkey(h.date)).sort();
}

function raidStrikeProtection(st) {
  const {state, context, familiar} = st;
  const saved = state.players[context.playerId]?.strikeProtection || {};
  const strikes = st.bacts.filter(event => event.k === 'strike' && event.tgt === context.playerId).map(event => event.d);
  return RaidFamiliars.strikeProtection(saved, strikes, day => S.raHitD?.[context.week + ':' + day] === 'g', familiar);
}

const raidBearEnergy = (st, now) => st.familiar?.id === 'ours'
  ? Math.min(st.familiar.rank, raidWorkouts(st.context.week, now, true).length) : 0;

function raidChestEnergy(week, beforeDay = '') {
  return Object.values(S.raidChestLoot || {}).filter(x => x.week === week && (!beforeDay || x.day < beforeDay))
    .reduce((total, x) => total + (x.energy || 0), 0);
}

function raidBetaEnergy(st, now = Date.now()) {
  const {week, playerId} = st.context, p = st.state.players[playerId];
  const bonus = (S.raBon?.wk === week ? +S.raBon.n || 0 : 0) + raidChestEnergy(week);
  const penalty = RaidEngine.usesFamiliars?.(st.state)
    ? Object.values(raidStrikeProtection(st)).reduce((sum, kind) => sum + RaidFamiliars.strikeLoss(kind, RA_STRIKE), 0)
    : Object.entries(S.raHitD || {}).filter(([key, value]) => key.startsWith(week + ':') && value === 'h').length * RA_STRIKE;
  const bear = Math.max(p?.bearEnergy || 0, raidBearEnergy(st, now));
  return Math.max(0, raEarn(week, !RaidEngine.usesTactics?.(st.state), undefined, bear) + bonus + (p?.received || 0) - penalty - (p?.spent || 0));
}

function raidFamiliarAttack(st, now) {
  const {state, context, familiar} = st;
  const day = dkey(now), yesterday = raidAdjacentDay(now, -1);
  const p = state.players[context.playerId];
  const midnight = +new Date(day + 'T00:00:00');
  const strikes = raidStrikeProtection(st);
  const yesterdayPenalty = Object.entries(strikes).filter(([d]) => d < yesterday)
    .reduce((sum, [, kind]) => sum + RaidFamiliars.strikeLoss(kind, RA_STRIKE), 0);
  const oldSpend = (p?.spent || 0) - (p?.received || 0) - (p?.dailyNetEnergy?.[day] || 0);
  const cardioToken = familiar.id === 'pegase' && raidWorkouts(context.week, now, true).filter(h => h.sec > 0 || h.exercises?.some(e =>
    work(e.sets).some(s => s.u === 'c' && s.r > 0)))
    .map(h => new Date(h.date).toISOString() + '/' + h.id).sort().at(-1) || '';
  const weakness = raidElements[RA_WEAK[state.bossId]];
  const element = familiar.element;
  const validElement = el => Object.values(RaidTactics.elements).includes(el);
  const bearEnergy = raidBearEnergy(st, now);
  const scrollEnergy = S.raBon?.wk === context.week
    ? Object.entries(S.raBon.days || {}).filter(([date]) => date < day).reduce((sum, [, points]) => sum + points, 0) : 0;
  return {familiar,
    companionElement: familiar.bond && validElement(element) ? element : '', bossWeakness: weakness,
    companionBond: familiar.bond, yesterday, cardioToken, curseDay: st.curseDay, healAttempt: st.healAttempt,
    bearRestDays: raidBearDays(state, familiar, now), bearEnergy, strikeProtection: strikes,
    ambushEnergy: familiar.id === 'fantome' && familiar.ultimate ? raEarn(context.week, false, midnight, p?.bearEnergy || 0) + raidChestEnergy(context.week, day)
      + scrollEnergy - oldSpend - yesterdayPenalty : 0};
}

function raidTacticalProfile({week, bossId}, now) {
  const day = dkey(now);
  const days = new Set(), preparations = {};
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - 6);
  const first = dkey(cutoff);
  for (const h of S.history) {
    const timestamp = +new Date(h.date);
    const trained = dkey(timestamp);
    if (!Number.isFinite(timestamp) || timestamp > now || (trained < first && trained < week)) continue;
    if (trained >= first) days.add(trained);
    if (trained < week) continue;
    const workSets = h.exercises.flatMap(e => work(e.sets));
    const token = new Date(timestamp).toISOString() + '/' + h.id;
    const heavy = workSets.filter(s => !['s', 'c'].includes(s.u) && +s.w > 0 && +s.r > 0 && +s.r <= 6).length;
    const cardio = workSets.filter(s => s.u === 'c').reduce((total, s) => total + (+s.r || 0), 0);
    for (const [key, eligible] of Object.entries({heavyLoad: heavy >= 5, wolfStride: h.duration >= 45 || cardio >= 20, harmony: h.exercises.length >= 6})) {
      if (eligible && (!preparations[key] || token > preparations[key])) preparations[key] = token;
    }
  }
  const stretchSeconds = (S.stretchLog || []).filter(x => dkey(x.date) === day && +new Date(x.date) <= now)
    .reduce((total, x) => total + (+x.sec || 0), 0);
  const companion = compOn() && GAME() && compOf().st >= 0 ? COMP_EL[compSt().act] : '';
  const elements = {feu: 'feu', fou: 'foudre', ter: 'terre', gla: 'glace', ven: 'vent'};
  return {preparations, recentDays: days.size, streak: raStreak(now), stretchSeconds, companionElement: elements[companion],
    bossWeakness: elements[RA_WEAK[bossId]], companionBond: compRaidB()};
}

function raidBetaAction(st, key, now, consumable = '') {
  const {state, context} = st, {playerId} = context, atk = RA_ATK[key], p = state.players[playerId];
  const day = dkey(new Date(now)), weapon = key.startsWith('wp');
  const rallyCount = (p?.buffs || []).filter(b => b.rally && b.until > now).length;
  if (!atk || !(raList(clsCur()).includes(key) || (weapon && key === wpAtkK()) ||
      (key === 'rf' && p?.directDamage >= RAID_SOLO_CAP && rallyCount < 3))) return null;
  if (raidTacticalUpdate(state) || now >= state.endsAt || (weapon && p?.weaponDay === day)) return null;
  const effect = atk[4], value = atk[5], tactical = RaidEngine.usesTactics?.(state);
  if (effect === 'med' && (p?.meditationDay === day || !S.history.some(h => dkey(h.date) === day))) return null;
  const target = effect === 'gift' && st.rows.filter(r => !r.me).sort((a, b) => a.e - b.e)[0];
  if (effect === 'gift' && !target) return null;
  const bi = state.bossId, nominal = atk[2], cost = effect === 'med' ? -value : effect === 'refund' ? nominal - value : nominal;
  const targetId = target?.id || '';
  const trait = bi === 1 ? (nominal >= 15 ? 1.2 : nominal <= 5 ? .8 : 1)
    : bi === 2 && raUnder() ? .5 : bi === 3 && effect === 'trap' ? 1.25
    : bi === 4 && ['m1', 'm2', 'gm', 'gm3'].includes(key) ? 1.3 : 1;
  const equipped = eqCur(!tactical);
  const v12 = RaidEngine.usesFamiliars?.(state);
  if (consumable && (!v12 || !RaidFamiliars.hasItem(consumable) || !invN(consumable) || S.raidTacticalClaims?.[day])) return null;
  const rawPersonal = attrB.dmg(!tactical) + (equipped?.bon || 0)
    + (v12 ? st.familiar.bond + st.familiar.affinity : compRaidB(!tactical) + compElB(bi));
  const scale = {nominal, damagePerEnergy: RA_PT, multiplier: raMult(key, now), team: st.team,
    party: st.party, trap: st.trap, personal: raBon(rawPersonal), elixir: forceB(), curse: st.curse};
  const damage = RaidEngine.scaleDamage(scale);
  const baseCrit = effect === 'crit' ? value : clsCur() === 'mr' ? .2 : .1;
  const critBonus = attrB.crit(!tactical);
  const critChance = (baseCrit + Math.min(.25, critBonus)) * raCritMult(bi, context.week);
  const tactics = tactical ? {
    ...(st.tacticalProfile ||= raidTacticalProfile(state, now)),
    talents: ctSelected().map(o => o[5]),
    nominal, baseCrit, critBonus, rawPersonal, scale, trap: st.trap,
    weaponElement: RaidTactics.elements[wpAtkK()], forgeLevel: equipped?.fl || 0
  } : {};
  const pet = v12 ? (st.familiarAttack ||= raidFamiliarAttack(st, now)) : null;
  const oilElement = pet && (tactics.weaponElement || (RaidFamiliars.validMark(st.familiar.element) ? st.familiar.element : ''));
  const action = {key, attackerId: playerId, classId: clsCur(), name: myNm().slice(0, 24), day, now, weapon,
    cost, effect, value, targetId, damage, critChance, trait: effect === 'pierce' ? Math.max(1, trait) : trait,
    criticalTrait: bi === 3 ? 1.25 : effect === 'pierce' ? Math.max(1, trait) : trait, ...tactics,
    ...(v12 ? {...pet, consumable, oilElement} : {})};
  return v12 && RaidFamiliars.actionError(p, action) ? null : action;
}

function raidBetaPreview(c, key, consumable = '') {
  const now = Date.now(), st = raidBetaSnapshot(c, undefined, now), attack = raidBetaAction(st, key, now, consumable);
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
  const generated = outcomes.map(r => r.resonanceGenerated || 0);
  return {direct: limits('directDamage'), resonance: limits('resonanceTriggered'), generated: [Math.min(...generated), Math.max(...generated)], cost, attack,
    guard: outcomes.some(r => r.hits.some(hit => hit.guarded)), enough: raidBetaEnergy(st) >= cost[1]};
}

/* 10.5.23 : sans énergie, la touche ne faisait rien du tout. Maintenant elle répond : son, secousse, message. */
function raidBetaRefuse(key, message) {
  try { sfx('block'); } catch (e) {}
  const tile = document.querySelector(`#app .rdatk[data-k="${key}"]`);
  if (tile) { tile.classList.remove('rdno'); void tile.offsetWidth; tile.classList.add('rdno'); setTimeout(() => tile.classList.remove('rdno'), 340); }
  toast(message);
}
function raidBetaAsk(key) {
  const c = raidBetaContext(wkKey(new Date())), preview = c && raidBetaPreview(c, key);
  if (!preview) { raidBetaRefuse(key, T('Cette attaque est indisponible.', 'This attack is unavailable.')); return; }
  if (!preview.enough) { raidBetaRefuse(key, T('Pas assez d’énergie de raid. Fais une séance pour en regagner.', 'Not enough raid energy. Train to earn more.')); return; }
  if (RaidEngine.usesFamiliars?.(raidBetaStored(c) || raidBetaEmpty(c))) return raidFamiliarConfirm(c, key, preview);
  const {direct, resonance, cost, guard, attack} = preview;
  const range = ([a, b]) => a === b ? a.toLocaleString(LOC()) : `${a.toLocaleString(LOC())}–${b.toLocaleString(LOC())}`;
  const text = T(`Dégâts estimés ${range(direct)} · Résonance ${range(resonance)}.`,
    `Estimated damage ${range(direct)} · Resonance ${range(resonance)}.`);
  const warning = guard ? attack.talents?.includes('ironBlood')
    ? T(' La Garde laisse passer 70 % des dégâts du coup bloqué.', ' Guard lets 70% of the guarded hit through.')
    : T(' La Garde peut réduire un coup de moitié.', ' Guard can halve one hit.')
    : attack.effect === 'pure' ? T(' Désactive la Garde pendant 24 h.', ' Disables Guard for 24 h.')
    : raidBetaSnapshot(c).state.isGuardActive && ['unblk', 'pierce'].includes(attack.effect)
      ? T(' Cette attaque brise la Garde.', ' This attack breaks Guard.') : '';
  const spend = range(cost);
  const price = cost[0] > 0 ? T(` Coût de ${spend} en énergie.`, ` Costs ${spend} energy.`) : '';
  askConfirm(text + warning + price, raName(key)).then(ok => { if (ok) raidBetaAttack(c, key); });
}

function raidFamiliarConfirm(c, key, base) {
  const ids = Object.keys(RaidFamiliars.items).filter(id => invN(id) && raidBetaPreview(c, key, id));
  /* 10.5.13 : sans consommable à choisir, la confirmation n'apportait rien : on frappe tout de suite. */
  if (!ids.length) return raidBetaAttack(c, key);
  const range = ([a, b]) => a === b ? a.toLocaleString(LOC()) : `${a.toLocaleString(LOC())}–${b.toLocaleString(LOC())}`;
  const modalRoot = modal(`<h2>${esc(raName(key))}</h2>
    ${ids.length ? `<label for="raid-tactical-select">${T('Consommable tactique', 'Tactical consumable')}</label>
      <select id="raid-tactical-select"><option value="">${T('Aucun', 'None')}</option>${ids.map(id =>
        `<option value="${id}">${esc(T(...RaidFamiliars.items[id].n))} · ×${invN(id)}</option>`).join('')}</select>` : ''}
    <p class="small" data-raid-estimate aria-live="polite"></p><p class="small muted" data-raid-item></p>
    <div class="row"><button class="btn" data-act="close">${T('Annuler', 'Cancel')}</button>
    <button class="btn primary" data-raid-commit>${T('Attaquer', 'Attack')}</button></div>`, {id: 'raid-confirm'});
  const node = modalRoot.querySelector('#raid-confirm');
  const select = node.querySelector('select'), button = node.querySelector('[data-raid-commit]');
  const update = () => {
    const id = select?.value || '';
    const p = id ? raidBetaPreview(c, key, id) : base;
    button.disabled = !p?.enough;
    node.querySelector('[data-raid-estimate]').textContent = p
      ? T(`Dégâts estimés ${range(p.direct)} · Résonance ${range(p.resonance)} · Résonance générée ${range(p.generated)} · Énergie ${range(p.cost)}.`,
        `Estimated damage ${range(p.direct)} · Resonance ${range(p.resonance)} · Resonance generated ${range(p.generated)} · Energy ${range(p.cost)}.`)
        + (p.guard ? T(' La Garde réduit un coup.', ' Guard reduces one hit.') : '')
      : T('Cette attaque est indisponible.', 'This attack is unavailable.');
    node.querySelector('[data-raid-item]').textContent = id ? T(...RaidFamiliars.items[id].d) : '';
  };
  select?.addEventListener('change', update);
  button.addEventListener('click', () => { const id = select?.value || ''; closeModal(); raidBetaAttack(c, key, id); });
  update();
}

function raidReconcileTactics(c, state) {
  if (!RaidEngine.usesFamiliars?.(state)) return;
  for (const [day, item] of Object.entries(state.players[c.playerId]?.tacticalUses || {})) raidClaimItem(day, item);
}

function raidClaimItem(day, item) {
  if (!RaidFamiliars.hasItem(item)) return;
  const claimed = S.raidTacticalClaims ||= {};
  if (claimed[day]) return;
  claimed[day] = item;
  saveLocal(true);
}

async function raidBetaAttack(c, key, consumable = '') {
  if (raidBetaBusy || c.week !== wkKey(new Date())) return;
  raidBetaBusy = true;
  let stage = c.local ? 'local' : 'auth', dbg = {}; /* diagnostic d'un refus Firestore (copiable) */
  try {
    const rolls = [Math.random(), Math.random()];
    const play = base => {
      if (!RaidEngine.usesBeta(c.week, base.rulesVersion)) return null;
      const now = Math.max(Date.now(), base.updatedAt);
      const st = raidBetaSnapshot(c, base, now), attack = raidBetaAction(st, key, now, consumable);
      if (!attack) return null;
      let roll = 0;
      const result = RaidEngine.resolveAttack(st.state, attack, () => rolls[roll++]);
      if (result.error || raidBetaEnergy(st, now) < result.energyCost) return null;
      const hit = result.state.players[c.playerId].hits.at(-1);
      hit.rev = result.state.revision;
      if (result.resonanceTriggered) hit.rt = result.resonanceTriggered;
      return result;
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
        stage = 'read';
        const doc = await tx.get(ref);
        dbg = {path: ref.path, uid: c.playerId, exists: doc.exists, prior: doc.exists ? doc.data() : null};
        stage = 'resolve';
        const next = play(doc.exists ? doc.data().state : raidBetaEmpty(c));
        if (!next) return null;
        if (consumable) {
          const day = dkey(next.state.updatedAt);
          const receipt = raidTacticalDoc(c.playerId, day);
          stage = 'read';
          const used = await tx.get(receipt);
          if (used.exists) return {used: {day, item: used.data().item}};
          stage = 'write';
          tx.set(receipt, {item: consumable, week: c.week, raid: raidBetaKey(c), at: next.state.updatedAt}); dbg.receipt = {path: receipt.path, item: consumable};
        }
        stage = 'write';
        dbg.next = next.state; dbg.at = Date.now();
        next.state = raidBetaClean(next.state);
        tx.set(ref, {state: next.state, lastActor: c.playerId, ...(!c.guildId && c.participants ? {participants: c.participants} : {})});
        return next;
      });
      if (result?.used) {
        raidClaimItem(result.used.day, result.used.item);
        if (cur().v === 'graid') raRefresh();
        toast(T('Tu as déjà utilisé un consommable tactique aujourd’hui.', 'You already used a tactical consumable today.'));
        return;
      }
    }
    if (!result) {
      if (cur().v === 'graid') raRefresh();
      toast(T('Le raid a changé. Vérifie l’énergie et la Garde avant de réessayer.', 'The raid changed. Check energy and Guard before trying again.'));
      return;
    }
    stage = 'confirmed';
    if (!c.local) raidBetaAccept(c, result.state);
    raidBetaRemember(c);
    raidReconcileTactics(c, result.state);
    save();
    raidBetaReward(c, result.state);
    if (cur().v === 'graid') raRefresh();
    const {directDamage, resonanceTriggered, hits} = result;
    /* 10.5.14 : jouer le coup sur le boss que l'on voit — le grand, ou le petit en haut si on est descendu. */
    const visible = el => { const b = el?.getBoundingClientRect(); return b && b.bottom > 60 && b.top < innerHeight - 30; };
    const arts = [...document.querySelectorAll('#app .rdart')];
    const hit = arts.find(visible) || arts[0];
    raFx(hit, key, hits.some(h => h.guarded), c, result);
    if (hits.length) sfx(hits.some(h => h.guarded) ? 'block' : RA_SND[key] || 'slash');
    /* 10.5.15 : la bulle recouvrait le boss au moment du coup, et répétait la ligne déjà affichée sous sa barre de vie. */
    const ligneAffichee = [...document.querySelectorAll('.raid-presentation [data-raid-impact]')].some(el => el.textContent.trim());
    if (directDamage && !ligneAffichee) toast(T(`${directDamage} dégâts directs · ${resonanceTriggered} de Résonance déclenchée`, `${directDamage} direct damage · ${resonanceTriggered} Resonance triggered`));
    else if (key === 'rf') toast(T('Renfort actif · +5 % de dégâts pendant 24 h', 'Rally active · +5% damage for 24 h'));
    else if (result.energyCost < 0) toast(T(`+${-result.energyCost} énergie de raid`, `+${-result.energyCost} raid energy`));
    raShare();
  } catch (error) {
    const code = typeof error?.code === 'string' ? error.code.split('/').pop()
      : error?.message === 'raid-auth' ? 'unauthenticated' : 'unexpected';
    console.warn('[raid] Échec de traitement', {action: key, stage, code}, error);
    if (stage === 'confirmed') {
      toast(T('Action enregistrée. Actualise le raid si l’affichage tarde à se mettre à jour.', 'Action saved. Refresh the raid if the display is slow to update.'));
    } else if (code === 'unauthenticated') {
      toast(T('Connecte-toi avec Google pour attaquer dans ce raid partagé.', 'Sign in with Google to attack in this shared raid.'));
    } else if (code === 'permission-denied') {
      try { const txt = JSON.stringify({v: typeof APP_VERSION !== 'undefined' ? APP_VERSION : '', action: key, consumable, stage, ...dbg}, (k, v) => typeof v === 'number' && (!Number.isFinite(v) || Object.is(v, -0)) ? '__' + (Object.is(v, -0) ? '-0' : v) + '__' : v === undefined ? '__undef__' : v); localStorage.setItem('rl-raiddbg', txt); window.raidDbgTxt = txt; } catch (e) {}
      toast(T('Le serveur a refusé cette action de raid.', 'The server rejected this raid action.'));
      const showDbg = () => modal(`<h2 style="margin:0 0 6px">${T('Le serveur a refusé cette action de raid', 'The server rejected this raid action')}</h2><p class="small muted">${T('Pour trouver la cause, copie le diagnostic et envoie-le à ton assistant.', 'To find the cause, copy the diagnostic and send it to your assistant.')}</p><button class="btn primary block" onclick="try{navigator.clipboard.writeText(window.raidDbgTxt||localStorage.getItem('rl-raiddbg')||'');this.textContent='${T('Copié!', 'Copied!')}'}catch(e){}">${T('Copier le diagnostic', 'Copy diagnostic')}</button><button class="btn block" style="margin-top:8px" data-act="close">${T('Fermer', 'Close')}</button>`);
      /* 10.5.10 : des sondes rejouent chaque partie du contrôle serveur pour trouver celle qui bloque */
      const probe = async () => {
        if (!c.guildId || !dbg.next) return;
        const out = {};
        for (const k of ['in', 'member', 'core', 'tactics', 'player', 'fam', 'all']) {
          const ref = fbDb().collection('raidProbe').doc(c.playerId).collection('p').doc(k);
          try { await ref.set({state: raidBetaClean(dbg.next), gid: c.guildId, week: c.week}); out[k] = 'ok'; ref.delete().catch(() => {}); }
          catch (e) { out[k] = String(e?.code || e?.message || e).replace(/^firestore\//, ''); }
        }
        try { const txt = JSON.stringify({...JSON.parse(window.raidDbgTxt), probes: out}); localStorage.setItem('rl-raiddbg', txt); window.raidDbgTxt = txt; } catch (e) {}
      };
      Promise.race([probe().catch(() => {}), new Promise(done => setTimeout(done, 12000))]).then(() => setTimeout(showDbg, 300));
    } else if (code === 'invalid-argument') {
      toast(T('Les données de l’action de raid sont invalides.', 'The raid action data is invalid.'));
    } else if (!navigator.onLine) {
      toast(T('Le raid partagé est indisponible. Réessaie une fois connecté.', 'The shared raid is unavailable. Try again once connected.'));
    } else if (code === 'unavailable') {
      toast(T('Le serveur du raid est temporairement indisponible. Réessaie dans un instant.', 'The raid server is temporarily unavailable. Try again in a moment.'));
    } else {
      toast(T('Impossible de confirmer l’action de raid. Actualise le raid avant de réessayer.', 'Could not confirm the raid action. Refresh the raid before trying again.'));
    }
  } finally {
    raidBetaBusy = false;
  }
}

function raidBetaReward(c, raw) {
  if (!raw || !RaidEngine.usesBeta(c.week, raw.rulesVersion)) return;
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
  raidReconcileTactics(c, raw);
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

const RAID_ELEMENT_ART = {feu: 'feu', foudre: 'fou', terre: 'ter', glace: 'gla', vent: 'ven', lumiere: 'lum'};

function raidElementName(element) {
  const name = EL[RAID_ELEMENT_ART[element]];
  return name ? T(name[0], name[1]) : '';
}

function raidReactionName(reaction) {
  switch (reaction) {
    case 'ignition': return T('Embrasement', 'Ignition');
    case 'overload': return T('Surcharge', 'Overload');
    case 'fracture': return T('Fracture', 'Fracture');
    default: return '';
  }
}

function raidComboDetail(tag) {
  const [event, value] = tag.split(':');
  switch (event) {
    case 'guardBroken': return T('Garde brisée', 'Guard broken');
    case 'breach': return T('Brèche +25 %', 'Breach +25%');
    case 'overheat': return T('Surchauffe', 'Overheat');
    case 'stretch': return T('Garde ignorée grâce aux étirements', 'Guard bypassed by stretching');
    case 'mark': return T(`Marque de ${raidElementName(value)}`, `${raidElementName(value)} Mark`);
    case 'extended': return T('Marque prolongée de 24 h', 'Mark extended by 24h');
    case 'fractureBleed': return T(`Fracture · saignement +${Number(value)} %`, `Fracture · bleed +${Number(value)}%`);
    case 'ignition':
    case 'fracture': return T(`${raidReactionName(event)} +${Number(value)} dégâts`, `${raidReactionName(event)} +${Number(value)} damage`);
    case 'overload': return T('Surcharge · critique prêt', 'Overload · guaranteed crit ready');
    case 'companionOverload': return T(`Surcharge du compagnon · ${Number(value || 75)} % de critique`, `Companion Overload · ${Number(value || 75)}% crit chance`);
    case 'siphon': return T('Siphon · +1 énergie', 'Siphon · +1 energy');
    case 'parasitePulse': return T(`Siphon · +${Number(value || 80)} de Résonance`, `Siphon · +${Number(value || 80)} Resonance`);
    default: return '';
  }
}

function raidTacticalHtml({state, rows, context}, now) {
  const mark = RaidTactics.activeMark(state, now);
  const markName = mark && raidElementName(mark.element);
  const weaponElement = RaidTactics.elements[wpAtkK()];
  const name = id => rows.find(r => r.id === id)?.n || state.players[id]?.name || T('Aventurier', 'Adventurer');
  const day = dkey(now);
  const buffs = [
    state.breachUntil > now && T('Brèche +25 %', 'Breach +25%'),
    state.overheatUntil > now && T('Surchauffe · +15 pts de critique sur les attaques à 15 énergie ou plus', 'Overheat · +15 crit chance points on 15+ energy attacks'),
    RaidTactics.isUnderground(state, day) && T('Sous terre · Résonance ×2', 'Underground · Resonance ×2'),
    RaidTactics.isCold(state, now) && T('Garde gelée · tous les 2 coups', 'Frozen Guard · every 2 hits'),
    state.nextHitGuaranteedCrit && T('Surcharge · critique garanti prêt', 'Overload · guaranteed crit ready'),
    state.nextHitCritChance && raidComboDetail('companionOverload:' + Math.round(state.nextHitCritChance * 100)),
    state.infestationUntil > now && T('Infestation (+15 % Résonance)', 'Infestation (+15% Resonance)')
  ].filter(Boolean);
  const reaction = mark && mark.appliedByPlayerId !== context.playerId && weaponElement
    ? raidReactionName(RaidTactics.reactionFor(mark.element, weaponElement)) : '';
  const markTime = mark && Math.ceil((mark.expiresAt - now) / 60000);
  return `${markName ? `<div class="rdtile el" style="margin:8px 0;--ec:${EL[RAID_ELEMENT_ART[mark.element]][2]}" data-raid-mark>
      <span class="row" style="gap:6px;align-items:center">${mark.element === 'lumiere' ? ic('spark', 24) : `<img src="wp/${RAID_ELEMENT_ART[mark.element]}.webp" alt="" width="24" height="24">`}
        <b>${T(`Marque de ${markName}`, `${markName} Mark`)}</b></span>
      <span>${esc(name(mark.appliedByPlayerId))} · ${markTime >= 60 ? T(`${Math.ceil(markTime / 60)} h restantes`, `${Math.ceil(markTime / 60)}h left`) : T(`${markTime} min restantes`, `${markTime}m left`)}</span>
      ${reaction ? `<b>${T(`Ton arme peut déclencher ${reaction}`, `Your weapon can trigger ${reaction}`)}</b>` : ''}
    </div>` : ''}
    ${buffs.map(buff => `<div class="rdst" data-raid-state>${esc(buff)}</div>`).join('')}`;
}

function raidFamiliarBadge({familiar: pet, state, context}, now) {
  const info = RaidFamiliars.species[pet.id];
  if (!info || !COMP[pet.id]) return '';
  const p = state.players[context.playerId];
  const h = compSt().own[pet.id]?.h || 0;
  const day = dkey(now);
  const limits = {
    panda: p?.familiarDays?.ember === day, rhino: pet.rank === 1 && p?.familiarDays?.rhino === day,
    renard: pet.rank === 2 && p?.familiarDays?.fox === day, pegase: (p?.familiarUses?.pegasus || 0) >= pet.rank,
    fantome: (p?.familiarUses?.spectral || 0) >= pet.rank, parasite: (p?.familiarUses?.siphon || 0) >= (pet.rank === 2 ? 3 : 2)
  };
  const status = !pet.rank ? T('En veille', 'On standby') : limits[pet.id] ? T('Utilisé', 'Used') : T('Prêt', 'Ready');
  const help = [
    pet.rank ? T(...info[1]) : T('Le pouvoir demande au moins le stade Ami. Repos maintient le rang 1.', 'The power unlocks at Friend. Resting keeps rank 1 active.'),
    pet.rank === 2 ? T(...info[2]) : '',
    pet.ultimate ? T(...(info[3] || ['Ta première attaque du jour pose sa Marque.', 'Your first attack of the day places its Mark.'])) : '',
    pet.locked ? T('Tu as déjà changé de familier cette semaine. Celui-ci reste équipé pour ce raid.', 'You already switched familiars this week. This one stays equipped for this raid.') : ''
  ].filter(Boolean).join(' ');
  const species = COMP[pet.id];
  const name = compSt().own[pet.id]?.n || T(...species.s);
  return `<div class="row small" data-raid-familiar style="gap:6px;align-items:center;margin:6px 0">
    <img src="comp/${species.f}${Math.min(2, compStage(h))}.webp" alt="" width="32" height="32"><b>${esc(name)} · ${status}</b>
    ${ib(T('Pouvoir du familier', 'Familiar power'), help)}${pet.locked ? `<span class="muted">${T('Équipé pour la semaine', 'Equipped for the week')}</span>` : ''}</div>`;
}

function raidBetaCard(st) {
  const {state, rows, context} = st;
  raBossApply(context.week, st);
  const bi = state.bossId, now = Date.now(), enraged = RaidEngine.isEnraged(state), energy = raidBetaEnergy(st), me = state.players[context.playerId];
  const fmt = n => n.toLocaleString(LOC());
  const boss = RAID_BOSS[bi], weak = EL[RA_WEAK[bi]];
  const updateNeeded = raidTacticalUpdate(state);
  const tactical = !updateNeeded && RaidEngine.usesTactics?.(state);
  const tacticsText = () => [
    T('Garde tous les 2 coups. Briser ou désactiver sa Garde ouvre une Brèche de 24 h.', 'Guard readies every 2 hits. Breaking or disabling it opens a Breach for 24h.'),
    T('+25 % de dégâts à 15 énergie ou plus, −25 % à 5 ou moins. Les réactions déclenchent la Surchauffe.', '+25% damage at 15 or more energy, −25% at 5 or less. Reactions trigger Overheat.'),
    T('Jours 2, 4 et 6 · dégâts réduits de moitié sauf Percée, Résonance doublée.', 'Days 2, 4 and 6 · half damage except Pierce, double Resonance.'),
    T('Garde · +1 énergie. Critiques, Pièges et réactions · +25 %. 10 min d’étirements font passer la prochaine attaque à travers sa Garde.', 'Guard adds 1 energy. Crits, Traps and reactions deal +25%. Stretch for 10 minutes to bypass Guard on your next attack.'),
    T('Après 24 h sans coup de Feu, sa Garde se prépare en deux coups. Le Feu inflige +30 % et rétablit l’intervalle normal.', 'After 24h without a Fire hit, Guard readies every two hits. Fire deals +30% and restores the usual interval.'),
    T('Critiques ×1,5 en fréquence. Un critique ajoute 15 % de ses dégâts à la Résonance. Enragé à 70 % du premier palier.', 'Critical hits are 1.5 times as likely and queue an extra 15% of their damage as Resonance. Enrages at 70% in Tier 1.')
  ][bi];
  const trait = tactical ? tacticsText() : bi === 0 ? T('La Garde se prépare tous les 2 coups, même quand Murmagma est enragé.', 'Guard readies every 2 hits, even when Magmawall is enraged.')
    : bi === 3 ? T('Un coup réduit par la Garde coûte 1 énergie de plus. Les pièges et critiques réussis font +25 %.', 'A hit reduced by Guard costs 1 extra energy. Traps and successful critical hits deal +25%.')
    : bi === 5 ? T('Les critiques sont 50 % plus fréquents. Tordorage s’enrage à 70 % des PV du premier palier.', 'Critical hits are 50% more likely. Stormcoil enrages at 70% HP in Tier 1.')
    : T(RA_TRAIT[bi][2], RA_TRAIT[bi][3]);
  const untilGuard = (tactical ? RaidTactics.guardInterval(state, now, enraged) : RaidEngine.getGuardInterval(bi, enraged)) - state.guardHitCounter;
  const guardActive = !st.pure && (state.isGuardActive || untilGuard <= 0);
  const penetration = st.familiar?.id === 'sanglier' && st.familiar.rank === 2 ? 75
    : tactical && ctSelected().some(t => t[5] === 'ironBlood') ? 70 : 50;
  const guard = st.pure ? T('Garde désactivée', 'Guard disabled')
    : guardActive ? T(`Garde ACTIVE · prochain coup ×0,${penetration}`, `Guard ACTIVE · next hit ×0.${penetration}`)
    : T(`Garde dans ${untilGuard} coup${untilGuard > 1 ? 's' : ''}`, `Guard in ${untilGuard} hit${untilGuard > 1 ? 's' : ''}`);
  const available = state.resonanceQueue.reduce((n, b) => n + (b.playerId !== context.playerId ? b.amount : 0), 0);
  const own = state.resonanceQueue.reduce((n, b) => n + (b.playerId === context.playerId ? b.amount : 0), 0);
  const help = T('Le taux de base de Résonance est de 25 % des dégâts. Les coéquipiers peuvent la déclencher en attaquant. Il faut 750 dégâts directs pour le butin des paliers. Le raid dure jusqu’au dimanche soir.', 'The base Resonance rate is 25% of damage. Teammates can trigger it by attacking. Tier loot requires 750 direct damage. The raid runs through Sunday night.');
  const atk = key => {
    const a = RA_ATK[key], valid = raidBetaAction(st, key, now);
    const terms = {key, weapon: key.startsWith('wp'), effect: a[4], cost: a[4] === 'med' ? -a[5] : a[4] === 'refund' ? a[2] - a[5] : a[2],
      value: a[5], talents: tactical ? ctSelected().map(o => o[5]) : []};
    const {cost: net, value} = tactical ? RaidTactics.actionTerms(terms) : terms;
    const cost = net < 0 ? '+' + -net : net;
    const ready = valid && energy >= net;
    const desc = a[4] === 'pure' ? T('Désactive la Garde pendant 24 h.', 'Disables Guard for 24 h.')
      : a[4] === 'med' ? T(`Une fois par jour d’entraînement, rend ${value} énergie.`, `Once per workout day, restores ${value} energy.`)
      : a[4] === 'gift' ? T(`Transfère ${value} énergie à l’allié ayant fait le moins de dégâts.`, `Transfers ${value} energy to the ally with the least damage.`)
      : T(a[6], a[7]);
    return `<button class="rdatk${ready ? '' : ' off'}" data-act="ra-atk" data-k="${key}"${ready ? '' : ' aria-disabled="true"'}><span class="rdatkt"><span class="row between"><b>${esc(raName(key))}</b><span class="rdcost">${cost} ${T('pts', 'pts')}</span></span><span class="rdatkd">${esc(desc)}</span></span></button>`;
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
    <div class="rdst${guardActive ? ' warn' : ''}" data-raid-guard aria-live="polite">${guard}</div>
    ${tactical ? raidTacticalHtml(st, now) : ''}
    <div class="rdtile" style="margin:8px 0"><b>${T('Résonance déclenchable', 'Available Resonance')} · ${fmt(available)}</b><div class="rdbar"><i style="width:${totalResonance ? 100 * available / totalResonance : 0}%"></i></div><small>${rows.length > 1 ? T(`${fmt(own)} en attente d’un coéquipier`, `${fmt(own)} waiting for a teammate`) : T(`${fmt(own)} en attente : il faut un coéquipier dans ta guilde pour la déclencher`, `${fmt(own)} waiting: you need a teammate in your guild to set it off`)}</small></div>
    ${rewards.length ? `<p class="small muted">${T('Coffres des paliers validés', 'Cleared tier chests')} · ${rewards.join(' · ')}${state.tier > 5 ? ` · +${state.tier - 5}` : ''}</p>` : ''}
    ${eggBanner({...st, done: st.done || context.local || (!context.guildId && context.participants?.length === 1)})}
    <div class="rden"><div class="row between"><b>${T('Tes attaques', 'Your attacks')}</b><span class="rdenpill">${T('Énergie', 'Energy')} <b>${fmt(energy)}</b></span></div>
    ${st.familiar?.id ? raidFamiliarBadge(st, now) : ''}
    ${updateNeeded ? `<p class="small muted">${T('Recharge l’application pour accéder à ce raid.', 'Reload the app to access this raid.')}</p>` : ''}
    ${forceRow()}<div class="rdtools"><button class="rdtool eqbtn" data-act="eq-open">${equipped ? `${wpArt(equipped, 26)}<span>${esc(equipped.name)}</span>` : T('Équiper une arme', 'Equip a weapon')}</button><button class="rdtool" data-act="tal-open">${T('Talents', 'Talents')}</button></div>
    <div class="rdatks">${keys.map(atk).join('')}</div></div>
    <h4>${T('L’équipe', 'The team')}</h4><div class="rdlist">${rows.map(r => `<div class="rdm${r.me ? ' me' : ''}"><div class="row between"><b>${esc(r.n)}</b><b>${fmt(r.e)}</b></div><div class="small muted">${T(`${fmt(r.r)} dégâts directs · ${fmt(r.resonance)} de Résonance déclenchée par les alliés`, `${fmt(r.r)} direct damage · ${fmt(r.resonance)} Resonance triggered by allies`)}${st.killers.includes(r.id) ? ' · ' + T(st.killers.length > 1 ? 'Coup de grâce combiné' : 'Coup de grâce', st.killers.length > 1 ? 'Combined finishing blow' : 'Finishing blow') : ''}</div></div>`).join('')}</div>`;
}
