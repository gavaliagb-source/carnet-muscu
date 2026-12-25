/* ---------- Forge : chaque série de travail donne des éclats ; ils améliorent tes armes de +1 à +10 ---------- */
const FG_MAX = 10, fgMul = l => 1 + .08 * l;
/* Runelift 2.0 Phase 2 : améliorer coûte des éclats ET de l'Or, et la Forge du village fixe le plafond (+4 au niv. 1 … +10 au niv. 4) */
const fgCap = () => RuneliftV2.fx(S).forgeCap, fgUp = l => RuneliftV2.upCost(l, RuneliftV2.fx(S).forgeDisc), fgCost = l => fgUp(l).ore, fgGold = l => fgUp(l).gold;
/* Runelift 2.0 : les éclats de forge sont le matériau « ore » (S.mats.ore), et le niveau des armes vit dans S.inv.weapons. */
const matsSt = () => { const M = S.mats = S.mats && typeof S.mats === 'object' ? S.mats : {}; RuneliftV2.MATS.forEach(k => { M[k] = Math.max(0, Math.floor(+M[k] || 0)); }); return M; };
const matN = k => matsSt()[k];
function matAdd(k, n) { const M = matsSt(); M[k] = Math.max(0, M[k] + Math.round(+n || 0)); return M[k]; }
/* 12.259.0 : l'anneau porté donne plus d'un matériau (RuneliftV2.ringMat). Le reste d'un petit gain est gardé (S.ringC) pour que +10 % de 2 finisse par compter.
   matGain = un vrai gain (activité, coffre, Donjon, quête) ; matAdd reste pour payer, rembourser et recycler. */
function ringWorn() { try { const I = S.inv, it = I && I.rings && I.rings[I.equipped && I.equipped.ring]; return it ? RuneliftV2.ringMat(it) : null; } catch (e) { return null; } }
function ringExtra(k, n) { const R = ringWorn(); if (!R || R.k !== k || !(n > 0)) return 0; S.ringC = S.ringC || {}; const x = n * R.p + (+S.ringC[k] || 0), e = Math.floor(x + 1e-9); S.ringC[k] = Math.round((x - e) * 100) / 100; return e; }
function matGain(k, n) { return matAdd(k, (+n || 0) + ringExtra(k, +n || 0)); }
const MAT_N = {ore: [['éclat de forge', 'forge shard'], ['éclats de forge', 'forge shards']], wood: [['bois', 'wood'], ['bois', 'wood']], herb: [['herbe', 'herb'], ['herbes', 'herbs']], raidCore: [['cœur de raid', 'raid core'], ['cœurs de raid', 'raid cores']], soulStone: [['Pierre d\'âme', 'Soul stone'], ['Pierres d\'âme', 'Soul stones']], bossEss: [['Essence de boss', 'Boss essence'], ['Essences de boss', 'Boss essences']]};
const matName = (k, n = 2) => T(...MAT_N[k][n > 1 ? 1 : 0]);
const matsTxt = m => Object.keys(m || {}).filter(k => m[k] > 0).map(k => `+${m[k]} ${matName(k, m[k])}`).join(' · ');
const invSt = () => { const I = S.inv = S.inv && typeof S.inv === 'object' ? S.inv : {}; ['weapons', 'armors', 'rings', 'equipped', 'presets'].forEach(k => { if (!I[k] || typeof I[k] !== 'object') I[k] = {}; }); return I; };
/* Ancien calcul des éclats (séries des séances + butin de raid + encens − éclats dépensés) : sert une seule fois, à la migration. */
function oreLegacy(s) {
  const F = s.forge || {}, t0 = F.t0 || new Date(Date.now() - 30 * 864e5).toISOString(); let m = 1; try { m = 1 + ctB('mat'); } catch (e) {}
  const earned = Object.values(s.raidChestLoot || {}).reduce((total, item) => total + (+item.shards || 0), 0) + Math.floor((s.history || []).filter(h => h.date >= t0).reduce((t, h) => t + Math.min(30, (h.exercises || []).reduce((u, e) => u + work(e.sets || []).length, 0)), 0) * m) + (+F.bonus || 0);
  return Math.max(0, earned - (+F.sp || 0));
}
/* Phase 3.0 : une fois, on dit ce que la fin de l'Arsenal a rendu (éclats, Or, Gemmes, arme de départ) */
function arsenalNotice() {
  const P = S.v2 && S.v2.p30; if (!P || P.seen || !GAME()) return;
  P.seen = 1;
  if (!P.ore && !P.gold && !P.gems && !P.n) return; /* compte neuf (arme de départ seulement) : rien à annoncer */
  const parts = [P.ore ? T(`${P.ore} éclats de forge`, `${P.ore} forge shards`) : '', P.gold ? T(`${P.gold} Or`, `${P.gold} Gold`) : '', P.gems ? T(`${P.gems} Gemme${P.gems > 1 ? 's' : ''}`, `${P.gems} Gem${P.gems > 1 ? 's' : ''}`) : ''].filter(Boolean);
  setTimeout(() => { try { notice(T(`Tes records sont maintenant des trophées.${parts.length ? ` Remboursé : ${parts.join(', ')}.` : ''}${P.starter ? ' Une arme de départ t’attend dans ton Équipement.' : ''}`, `Your records are now trophies.${parts.length ? ` Refunded: ${parts.join(', ')}.` : ''}${P.starter ? ' A starter weapon is waiting in your Gear.' : ''}`)); } catch (e) {} }, 2500);
}
/* 12.31.0 : une fois, annonce des attributs de combat et du replacement offert */
function attrNotice() {
  try { const A = attrSt(); if (!A.v6n || !GAME()) return; delete A.v6n; save();
    setTimeout(() => { try { notice(T('Tes attributs servent maintenant au combat : la Discipline devient l’Agilité (esquive, dagues, arc), et chaque arme frappe avec son attribut. Replacement de tes points offert une fois (Arbre du héros).', 'Your attributes now power combat: Discipline becomes Agility (dodge, daggers, bow), and each weapon hits with its own attribute. One free respec of your points (Hero tree).')); } catch (e) {} }, 3000); } catch (e) {}
}
function migrateToV2(s) {
  let lvl = 0; try { if (s === S) lvl = hunter().lvl; } catch (e) {}
  /* Phase 3.0 : élément de l'ancienne arme de record portée (type de l'arme de départ) */
  const elOf = n => { try { const w = shadowArmy().find(x => norm(x.name) === n); return w ? exEl({name: w.name, sets: []}) || '' : ''; } catch (e) { return ''; } };
  return RuneliftV2.migrateToV2(s, {oreLeft: oreLegacy, heroLevel: lvl, embKey, elOf});
}
/* Récompenses d'activité (Muscu, Cardio, Étirements, Méditation) : règles et plafonds dans runelift-v2.js. Rien sans le mode Aventure. */
function actGrant(kind, info, delay = 1200) {
  if (!GAME()) return null;
  try { setTimeout(() => noelVoir(), 4000); } catch (e) {}
  let matBonus = 0; try { matBonus = ctB('mat'); } catch (e) {}
  const r = RuneliftV2.actReward(S, kind, {day: dkey(new Date()), matBonus, boost: RuneliftV2.actBoost(S), ...info}); if (!r) return null; /* Phase 2 : Refuge et bénédiction du Sanctuaire */
  const id = kind + ':' + info.id;
  try { Object.keys(r.mats || {}).forEach(k => { const x = ringExtra(k, r.mats[k]); if (x > 0) { matAdd(k, x); r.mats[k] += x; } }); } catch (e) {} /* anneau porté */
  if (r.xp) giveXp('act', id, r.xp);
  if (r.gold) goldAdd('a' + id, r.gold);
  let key = false; if (r.key) try { key = RogueUI.onActivity(id); } catch (e) {}
  RC = {}; DV++; save();
  const name = {lift: T('Séance', 'Workout'), cardio: 'Cardio', st: T('Étirements', 'Stretching'), med: T('Méditation', 'Meditation')}[kind];
  const txt = [r.xp ? `+${r.xp} XP` : '', r.gold ? T(`+${r.gold} Or`, `+${r.gold} Gold`) : '', matsTxt(r.mats), key ? T('+1 Clé de Donjon', '+1 Dungeon Key') : ''].filter(Boolean).join(' · ');
  if (txt && delay >= 0) setTimeout(() => notice(`${name} : ${txt}`), delay);
  if (r.fam && r.fam.up) setTimeout(() => { try { notice(T(`${compOf().name} passe au niveau ${r.fam.lv}`, `${compOf().name} reaches level ${r.fam.lv}`)); } catch (e) {} }, Math.max(0, delay) + 900);
  /* Phase 4 : plafond d'éveil atteint (une fois par stade) et forme dorée au niveau 30 (nouvel œuf, comme les 250 cœurs d'avant) */
  try { const me = r.fam && S.familiars.list[r.fam.id];
    if (me && r.fam.wait && me.wn !== me.ev) { me.wn = me.ev; save(); setTimeout(() => notice(T(`${compOf().name} attend son rituel d’éveil au Refuge (Village)`, `${compOf().name} is waiting for its awakening ritual at the Refuge (Village)`)), Math.max(0, delay) + 1500); }
    if (me && r.fam.gold && !me.eg && !((compSt().own || {})[r.fam.id] || {}).eg) { me.eg = 1; const c = compSt(); save(); /* 12.54.0 : plus d'œuf à la forme dorée, les œufs s'achètent au Refuge */ setTimeout(() => notice(T(`${compOf().name} prend sa forme dorée!`, `${compOf().name} takes its golden form!`)), 1500); } } catch (e) {}
  return {...r, key, txt};
}
function actWorkout(h, delay) { /* une séance de l'historique : tout cardio = Cardio, sinon Muscu */
  if (!h || !Array.isArray(h.exercises) || !h.exercises.length) return null;
  const cardioMin = h.exercises.filter(e => isCardio(e)).reduce((t, e) => t + (e.sets || []).filter(x => x.done !== false).reduce((a, x) => a + (+x.r || 0), 0), 0);
  if (h.exercises.every(e => isCardio(e))) return actGrant('cardio', {id: h.id, sec: Math.max(cardioMin, +h.duration || 0) * 60}, delay);
  return actGrant('lift', {id: h.id, sets: h.exercises.filter(e => !isCardio(e)).reduce((u, e) => u + work(e.sets).length, 0), cardio: cardioMin >= 10}, delay);
}
const fgLv = n => +((invSt().weapons[norm(n)] || {}).lv || 0); /* Phase 3.0 : les records ne se forgent plus (toujours 0 après la migration) */
/* ---------- Équipement (Phase 3.0) : l'arme portée est toujours un objet (gear.js). Les records sont des trophées (vShadows). ---------- */
const EQ_BON = {E: .02, D: .04, C: .06, B: .08, A: .1, S: .12};
const eqCur = () => { const n = invSt().equipped.weapon; return n && typeof Gear !== 'undefined' ? Gear.eqLoot(n) : null; };
function eqOpen() { try { Gear.open('weapon'); } catch (e) {} }
