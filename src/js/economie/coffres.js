/* ===== Coffres de fin de séance ===== */
const CHR = [['Commun', 'Common', '#a8a29e', '#8b5a2b', '#4a2c12', '#9ca3af', [25, 45], 0], ['Rare', 'Rare', '#38bdf8', '#2563eb', '#172554', '#e5e7eb', [60, 100], .25], ['Épique', 'Epic', '#a78bfa', '#7c3aed', '#2e1065', '#ffd54a', [150, 220], .6], ['Légendaire', 'Legendary', '#f5c542', '#f59e0b', '#7c2d12', '#ffffff', [400, 600], 1]];
const CHSET = {liche: {n: ['Liche', 'Lich'], c: '#4ade80', d: '#14532d'}, dragon: {n: ['Dragon', 'Dragon'], c: '#f87171', d: '#7f1d1d'}, kraken: {n: ['Kraken', 'Kraken'], c: '#22d3ee', d: '#164e63'}, mimic: {n: ['Mimique', 'Mimic'], c: '#c084fc', d: '#3b0764'}};
const CHSET_K = Object.keys(CHSET);
const CHSET_REW = [ /* les 4 collections de coffre, achetées en Or : [catégorie, id, rang dans la collection (fixe le prix), collection] */
  ['emblem', 'liche', 5, 'liche'], ['title', 'chl10', 10, 'liche'], ['theme', 'jade', 18, 'liche'], ['frame', 'liche', 26, 'liche'],
  ['title', 'chd5', 5, 'dragon'], ['frame', 'drake', 12, 'dragon'], ['cele', 'dfire', 20, 'dragon'], ['title', 'chd28', 28, 'dragon'],
  ['title', 'chk5', 5, 'kraken'], ['frame', 'tide', 12, 'kraken'], ['title', 'chk20', 20, 'kraken'], ['theme', 'abyssal', 28, 'kraken'],
  ['title', 'chs5', 5, 'mimic'], ['cele', 'gems', 12, 'mimic'], ['emblem', 'mimic', 18, 'mimic'], ['frame', 'tresor', 24, 'mimic'], ['banner', 'tresor', 30, 'mimic'], ['title', 'chs36', 36, 'mimic'], ['frame', 'mimic', 44, 'mimic'], ['banner', 'mimic', 52, 'mimic']].filter(r => r[0] !== 'title');
const chPrice = r => Math.round((100 + (+r.fr || 0) * 10) / 10) * 10; // économie v2 : prix en Or d'une récompense de coffre (150 à 620)
const chKey = r => (r.ft || 'mimic') + ':' + r.fr;
const chOwned = r => !!(S.chOwn || {})[chKey(r)];
const fragSvg = (t, sz = 34) => { const f = CHSET[t] || CHSET.mimic; return `<svg viewBox="0 0 40 40" width="${sz}" height="${sz}"><path d="M20 3 L31 15 L24 37 L12 30 L9 13Z" fill="${f.c}" stroke="${f.d}" stroke-width="1.6"/><path d="M20 3 L18 20 L24 37 M9 13 L18 20 L31 15" fill="none" stroke="#fff" stroke-width="1" opacity=".7"/></svg>`; };
function fragPanel() { // économie v2 : les récompenses de coffre s'achètent avec de l'Or
  const own = CHSET_REW.filter(r => chOwned({fr: r[2], ft: r[3]})).length;
  return `<div class="card" style="padding:12px"><div class="row between"><b class="small">${goldIc(16)} ${T('Ton Or', 'Your Gold')}</b><b>${goldN().toLocaleString(LOC())}</b></div><p class="muted small" style="margin:2px 0 8px">${T('Les récompenses des 4 collections de coffre s\'achètent avec de l\'Or. Touche une récompense pour la voir et l\'acheter.', 'The rewards of the 4 chest collections are bought with Gold. Tap a reward to see and buy it.')}</p>
    <div class="row" style="gap:12px;flex-wrap:wrap">${CHSET_K.map(t => { const L = CHSET_REW.filter(r => r[3] === t); return `<span class="small muted">${fragSvg(t, 16)} ${T(CHSET[t].n[0], CHSET[t].n[1])} ${L.filter(r => chOwned({fr: r[2], ft: t})).length}/${L.length}</span>`; }).join('')}</div><div class="muted" style="font-size:11px;margin-top:6px">${T(`Collection : ${own}/${CHSET_REW.length}`, `Collection: ${own}/${CHSET_REW.length}`)}</div></div>`;
}
function chestRoll(id, exs, nPr) {
  const sets = exs.reduce((a, e) => a + work(e.sets).length, 0);
  try { const hr = new Date().getHours(); const gd = dkey(new Date()); if (GAME() && S.ghost && !S.ghost.done && S.ghost.r !== gd) { S.ghost.r = gd; save(); setTimeout(() => toast(T('« À l’aide!! » La petite méduse de braise est toujours perdue quelque part dans l’appli…', '“Help!!” The little ember jellyfish is still lost somewhere in the app…')), 3200); } if (GAME() && sets >= 3 && hr >= 2 && hr < 5) secretGet('ins', T('Un compagnon fantôme flotte un instant au-dessus de ta barre, te salue… et disparaît. Titre secret : Insomniaque.', 'A ghostly companion floats above your bar for a moment, waves… and vanishes. Secret title: Night prowler.'));
    if (S.incense && sets >= 3) { const b = Math.round(Math.min(30, sets) * .5 * (S.incense === 3 ? 3 : 1)); /* 3 : Encens royal, +150 % */ matGain('ore', b); S.incense = 0; setTimeout(() => notice(T(`Encens de la forge : +${b} éclats de forge`, `Forge incense: +${b} forge shards`)), 2400); } } catch (e) {}
  if (sets < 3) return null;
  S.chests = S.chests || []; const today = dkey(new Date()); if (S.chests.filter(c => !c.shop && dkey(new Date(c.t)) === today).length >= 3) return null;
  const L = Math.min(28, nPr * 3 + sets / 5), /* 12.31.0 : l'Esprit ne rend plus les coffres plus rares (attributs de combat seulement) */ r = Math.random() * 100, leg = 2 + L * .15, epi = leg + 10 + L * .5, rar = r + 28 + L < 100 ? 0 : 1;
  const rr = r < leg ? 3 : r < epi ? 2 : r < epi + 28 + L ? 1 : 0;
  const kU = (+S.gkey || 0) > 0 && rr === 0; if (kU) S.gkey = +S.gkey - 1; /* la Clé dorée ne sert que si le coffre tiré est commun */ const c = chestFill({id, t: Date.now(), open: false, workoutLoot: true, ...(kU ? {key: 1} : {}), ...(GAME() && typeof RuneliftV2 !== 'undefined' && Math.random() < RuneliftV2.CHEST_GEAR_P ? {gi: 1} : {})}, kU ? Math.max(1, rr) : rr); /* 3.5 : gi = un objet d'équipement, tiré à l'ouverture selon la rareté finale */ S.chests.push(c); if (S.echo) { S.echo = 0; const c2 = chestFill({id: id + 'e', t: Date.now() + 1, open: false, noxp: 1, echo: 1}, c.rar); S.chests.push(c2); setTimeout(() => notice(T('Potion d\'écho : ton coffre a un double!', 'Echo potion: your chest has a twin!')), 2600); } /* 9.204 */
  if (S.chests.length > 200) S.chests = S.chests.slice(-200); return c;
}
const CHEST_MATS = [1, 2, 3, 5]; /* de chaque matériau (éclats, bois, herbes), selon la rareté du coffre à l'ouverture */
function chestFill(c, rr) { // contenu d'un coffre selon sa rareté (économie v2 : plus de fragments, ils sont remplacés par de l'Or dans GOLD_CH)
  const C = CHR[rr];
  const raidLoot = c.workoutLoot ? RaidFamiliars.rollChest(rr) : {};
  if (raidTacGone()) { if (raidLoot.item && RaidFamiliars.hasItem(raidLoot.item)) { delete raidLoot.item; raidLoot.shards = (raidLoot.shards || 0) + 4; } delete raidLoot.energy; } /* 5.2 : consommables et énergie de l'ancien raid → éclats de forge */
  return Object.assign(c, {raidLoot, rar: rr, xp: c.shop || c.noxp ? 0 : Math.round(C[6][0] + Math.random() * (C[6][1] - C[6][0])), fr: 0, frs: {}, pot: potFor(rr), gold: GOLD_CH[rr] + (raidLoot.gold || 0) + Math.floor(Math.random() * (GOLD_CH[rr] / 2 + 1))}); // coffre acheté : pas d'XP
}
/* Potions : elles aident le dé des coffres. On les gagne dans les salles 2 et 4 du donjon, et parfois dans les coffres épiques (1 chance sur 4) et légendaires (toujours). */
/* 12.265.0, choix du propriétaire : les anciennes potions du dé des coffres sont devenues les potions du Puits (une seule emportée par run).
   Les clés internes sont gardées (S.pots) : luck = second souffle, garde = main large, big = fureur, gardien = pureté ; z = clé de RF.POTIONS. */
/* 12.275.0, choix du propriétaire : les deux potions du Puits jugées trop fortes (Fureur, Pureté) redeviennent des potions du dé des coffres.
   z = potion du Puits (RF.POTIONS) ; b = bonus au dé, g = rien de perdu si le dé rate. */
const POT = {luck: {z: 'souffle', n: RF.POTIONS.souffle.n, d: RF.POTIONS.souffle.d, c: '#22c55e'}, garde: {z: 'main', n: RF.POTIONS.main.n, d: RF.POTIONS.main.d, c: '#38bdf8'},
  big: {n: ['Grand élixir de chance', 'Great luck elixir'], d: ['Au dé des coffres : +3 au dé.', 'At the chest die: +3 to the dice.'], c: '#f5c542', b: 3},
  gardien: {n: ['Élixir du gardien', 'Guardian elixir'], d: ['Au dé des coffres : +2 au dé, et si le dé rate tu ne perds rien.', 'At the chest die: +2 to the dice, and you lose nothing on a missed roll.'], c: '#34d399', b: 2, g: 1}};
/* Potions du Puits que le joueur possède : [{k, z, n}] (k = clé de rangement, z = effet) ; puitsPotUse(k) en retire une, puitsPotBack(k) la rend */
/* Une seule fois : les potions retirées sont rendues. Grande potion de soin → 2 Potions de soin, Encens royal → 2 Encens,
   Élixir de force et Potion d'écho → leur prix de revente en Or. Les quatre anciennes potions de chance et de garde deviennent les nouvelles, une pour une. */
function potMigrate() { try { const F = S.v2 = S.v2 || {}; if (F.pot264) return; F.pot264 = 1; const I = S.inv = S.inv || {}; let gold = 0; const had = POT_K.some(k => potN(k) > 0);
  if (+I.gsoin > 0) { I.dsoin = (+I.dsoin || 0) + 2 * I.gsoin; I.gsoin = 0; } if (+I.rincense > 0) { I.incense = (+I.incense || 0) + 2 * I.rincense; I.rincense = 0; }
  if (+S.forceN > 0) { gold += 15 * S.forceN; S.forceN = 0; } if (+I.echo > 0) { gold += 25 * I.echo; I.echo = 0; }
  if (gold > 0) S.gold = (+S.gold || 0) + gold;
  if ((gold > 0 || had) && typeof notice === 'function') setTimeout(() => { try { notice(T(`Nouvelles potions : elles servent maintenant dans le Puits des Runes, une par run.${had ? ' Tes potions de chance et de garde sont devenues les nouvelles.' : ''}${gold ? ` Élixirs retirés : +${gold} Or.` : ''}`, `New potions: they now work in the Well of Runes, one per run.${had ? ' Your luck and guard potions became the new ones.' : ''}${gold ? ` Removed elixirs: +${gold} Gold.` : ''}`)); } catch (e) {} }, 3000);
} catch (e) {} }
/* 12.276.0, choix du propriétaire : enchantements, effets légendaires et objets de l'ancien raid retirés, une seule fois.
   Les objets perdent en et u (sans effet depuis le Puits) ; Huile élémentaire, Philtre de brèche et Cor de résonance sont rendus en Or (moitié du prix). */
function oldMigrate() { try { const F = S.v2 = S.v2 || {}; if (F.old122760) return; F.old122760 = 1; const I = S.inv = S.inv || {}; let gold = 0;
  ['weapons', 'armors', 'rings'].forEach(b => Object.values(I[b] || {}).forEach(it => { if (it && typeof it === 'object') { delete it.en; delete it.u; } }));
  Object.keys(RaidFamiliars.items).forEach(k => { const n = +I[k] || 0; if (n > 0) { gold += n * Math.round((RaidFamiliars.items[k].price || 50) / 2); I[k] = 0; } });
  if (gold > 0) { S.gold = (+S.gold || 0) + gold; setTimeout(() => { try { notice(T(`Objets de l’ancien raid retirés : +${gold} Or.`, `Old raid items removed: +${gold} Gold.`)); } catch (e) {} }, 3500); }
} catch (e) {} }
function puitsPots() { const L = []; try { if (invN('dsoin') > 0) L.push({k: 'dsoin', z: 'soin', n: invN('dsoin')}); POT_K.forEach(k => { if (POT[k].z && potN(k) > 0) L.push({k, z: POT[k].z, n: potN(k)}); }); if (invN('fortune') > 0) L.push({k: 'fortune', z: 'fortune', n: invN('fortune')}); } catch (e) {} return L; }
function puitsPotUse(k) { if (POT[k]) { if (potN(k) < 1) return false; pots()[k] = potN(k) - 1; return true; } if (invN(k) < 1) return false; S.inv[k] = invN(k) - 1; return true; }
const POT_K = ['luck', 'big', 'garde', 'gardien'];
const potionMax = () => Infinity; /* 12.134.0 : plus de maximum par sorte, la place du Coffre décide (Gear.fits, piles de 8) */
const potFits = (k, n = 1) => { try { return Gear.fits('p:' + k, n); } catch (e) { return true; } };
const pots = () => S.pots = S.pots || {};
const potN = k => +pots()[k] || 0;
const potName = k => T(POT[k].n[0], POT[k].n[1]);
function potAdd(k) { const P = pots(), b = +P[k] || 0; if (b >= potionMax(k)) return false; P[k] = b + 1; return true; }
const potRoll = () => { const r = Math.random(); return r < .5 ? 'luck' : r < .8 ? 'garde' : 'big'; };
const potFor = rr => rr === 3 || (rr === 2 && Math.random() < .25) ? potRoll() : '';
function potSvg(k, sz = 22) { return `<img src="pot/${POT[k] ? k : 'luck'}.webp" width="${sz}" height="${sz}" alt="" decoding="async" draggable="false" style="flex:none;object-fit:contain">`; }
const needTxt = n => n >= 6 ? T('un 6', 'a 6') : n === 5 ? T('un 5 ou un 6', 'a 5 or 6') : T(`un ${n} ou plus`, `${n} or higher`);
/* Sac de potions (profil) */
function potRe() { const sh = document.getElementById('potm'); if (sh) { sh.innerHTML = potBag(true); try { iconize(sh); } catch (e) {} } try { Gear.stackRe(); } catch (e) {} RC = {}; DV++; }
function potBag(md) {
  const tot = POT_K.reduce((a, k) => a + potN(k), 0);
  return `<div class="card potbag"><div class="row between"><h3 style="margin:0">${T('Sac de potions', 'Potion bag')}${ib(T('Potions', 'Potions'), T(`Les potions servent au dé des coffres (« Tente ta chance »). Une seule par lancer. Elles se rangent dans ton Coffre, par piles de 8.<br><br><b>Où les trouver</b> : brassées à l’Alambic de l’Alchimiste, chez Barnabé, parfois cachées dans une salle du défi de la semaine, dans 1 coffre épique sur 4 et dans chaque coffre légendaire, et ton familier en trouve parfois.`, `Potions are used for the chest dice ("Try your luck"). One per roll. They go in your Chest, in stacks of 8.<br><br><b>Where to find them</b>: brewed at the Alchemist’s Alembic, sold by Barnabé, sometimes hidden in a room of the weekly challenge, in 1 epic chest out of 4 and in every legendary chest, and your familiar sometimes finds one.`))}</h3>${md ? `<span class="row" style="gap:8px"><span class="shpr" style="margin:0">${goldIc(16)} ${goldN()}</span><button class="btn sm" data-act="close">✕</button></span>` : `<span class="small muted">${tot} ${T(tot > 1 ? 'potions' : 'potion', tot === 1 ? 'potion' : 'potions')}</span>`}</div>
    <div class="potrows">${matsRow()}${forceRow()}${invRows()}${POT_K.map(k => `<div class="potrow${potN(k) ? '' : ' none'}">${potSvg(k, 46)}<div class="potrt"><b>${esc(potName(k))}</b><small>${esc(T(POT[k].d[0], POT[k].d[1]))}</small></div><b class="potn">×${potN(k)}</b></div>`).join('')}</div>${potExtra()}</div>`;
}
/* Lune de chance : le premier samedi du mois et le dimanche qui suit, +1 au dé des coffres pour tout le monde */
function moonSat(y, m) { const d = new Date(y, m, 1); d.setDate(1 + (6 - d.getDay() + 7) % 7); return d; }
function moonOn(d) { d = d || new Date(); const s = moonSat(d.getFullYear(), d.getMonth()), k = dkey(d); return k === dkey(s) || k === dkey(new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1)); }
function moonBanner() { // 3 jours avant la Lune de chance, et pendant : pour garder ses coffres et les ouvrir au bon moment
  if (!GAME()) return ''; const n = chestsPending().length;
  if (moonOn()) return `<div class="moonb"><span class="mn"></span><span><b>${T('La Lune de chance est levée', 'The Luck Moon is up')}</b><small>${T('Les coffres ouverts sous elle penchent de ton côté : +1 au dé jusqu\'à dimanche.', 'Chests opened under it lean your way: +1 to the dice until Sunday.')}${n ? ' ' + T(`Tu en as ${n} à ouvrir.`, `You have ${n} to open.`) : ''}</small></span>${n ? `<button class="btn sm primary" data-act="chest-open" data-id="${chestsPending()[0].id}" style="flex:none">${T('Ouvrir', 'Open')}</button>` : ''}</div>`;
  const s = moonNext(), dd = Math.round((+new Date(s.getFullYear(), s.getMonth(), s.getDate()) - +new Date(new Date().toDateString())) / 864e5);
  if (dd < 1 || dd > 3) return '';
  return `<div class="moonb"><span class="mn"></span><span><b>${dd === 1 ? T('La Lune de chance se lève demain', 'The Luck Moon rises tomorrow') : T(`La Lune de chance se lève dans ${dd} jours`, `The Luck Moon rises in ${dd} days`)}</b><small>${T(`Samedi et dimanche : +1 au dé des coffres${n ? ` · ${n} coffre${n > 1 ? 's' : ''} en attente` : ''}.`, `Saturday and Sunday: +1 to the chest dice${n ? ` · ${n} chest${n > 1 ? 's' : ''} waiting` : ''}.`)}</small></span></div>`;
}
function moonNext() { const n = new Date(); let s = moonSat(n.getFullYear(), n.getMonth()); if (dkey(new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1)) < dkey(n)) s = moonSat(n.getFullYear(), n.getMonth() + 1); return s; }
function potExtra() {
  const ms = moonNext(), on = moonOn();
  const fuse = `<div class="potx"><div class="potxh"><b>${T('Alambic', 'Alembic')}</b><small>${T('Brasse et fusionne tes potions chez l’Alchimiste, au Village.', 'Brew and fuse your potions at the Alchemist, in the Village.')}</small></div></div>`; /* 12.126.0 : fusions à l'Alambic */
  const mkt = `<div class="potx"><div class="potxh"><b>${T('Marchand ambulant', 'Wandering merchant')}</b><small>${T('Il vend des potions, quatre objets spéciaux, la Clé dorée, le Dé doré et des cadres uniques, contre de l\'Or.', 'He sells potions, four special items, the Golden key, the Golden die and unique frames, for Gold.')}</small></div><button class="btn sm primary" data-act="shop" style="margin-top:8px">${goldIc(16)} ${T('Voir le marchand', 'See the merchant')} · ${goldN()} ${T('Or', 'Gold')}</button></div>`;
  const moon = `<div class="potx${on ? ' moon' : ''}"><div class="potxh"><b>${T('Lune de chance', 'Luck moon')}</b><small>${on ? T('C\'est maintenant! Tout le week-end, +1 au dé des coffres pour tout le monde, en plus de ta potion.', 'It\'s on now! All weekend, +1 to the chest dice for everyone, on top of your potion.') : T(`Le premier week-end de chaque mois, +1 au dé des coffres pour tout le monde. Prochaine : ${ms.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'})} et le lendemain.`, `The first weekend of each month, +1 to the chest dice for everyone. Next: ${ms.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'})} and the day after.`)}</small></div></div>`;
  const recipes = Object.entries(RaidFamiliars.items).filter(([id, item]) => item.recipe && !raidTacGone()).map(([id, item]) => {
    const available = RaidFamiliars.craft(id, potN('luck'), {[id]: invN(id)}, potionMax(id));
    return `<div class="potx"><div class="potxh"><b>${T(...item.n)}</b><small>${T(...item.d)}</small></div><div class="potfuse">${potSvg('luck', 30)}<b>×${item.recipe}</b><span class="potarr">→</span>${invImg(id, 34)}<button class="btn sm${available ? ' primary' : ''}" data-act="pot-fuse" data-id="${id}" ${available ? '' : 'disabled'}>${invN(id) >= potionMax(id) ? T('Stock max', 'Stock limit reached') : T('Fusionner', 'Combine')}</button></div></div>`;
  }).join('');
  return fuse + recipes + mkt + moon;
}
