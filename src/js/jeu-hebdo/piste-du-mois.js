/* ===================== 12.294.0 : les 3 boss du mois =====================
   Boss 1 : une épreuve sur ton exercice le plus fait (monthBoss). Boss 2 : il apparaît quand le premier tombe, sur un autre exercice (trkB2).
   Boss final = le boss du mois (BOSSES, sa carte gravée) : une barre de vie que tout fait baisser jusqu'à la fin du mois
   (jour d'entraînement, quête du jour, défi de la semaine, boss 1 et 2 battus). Aucun boss n'est obligatoire : les battre avance seulement plus vite.
   S.bossX['AAAA-MM'] = {s: jour de départ, n: jours par semaine visés, hp, b2: le 2e boss, d1/d2/d3: victoires {d, ex, t}, r1/r2/r3: récompense prise, m3: victoire à montrer}
   S.bossLog (carte, médailles, bestiaire) = seulement le boss final, sauf les victoires d'avant cette version.
   Réglage (9 sortes de joueurs simulées, 6 000 mois chacune) : un joueur régulier le bat vers le 25, 7 à 9 fois sur 10. */
const TRK = {day: 100, q: 20, w: 60, boss: .10, f: .95};
/* Les deux premiers boss de chaque mois : [nom français, nom anglais, image de assets/dungeon] */
const LTS = [
  [['Tic-Tac, l\'automate rouillé', 'Ticktock, the Rusted Automaton', 'enemy_forge_automate_c'], ['Gros-Marteau, le forgeron maudit', 'Bighammer, the Cursed Smith', 'enemy_forge_forgeron_c']],
  [['Grignote, le rat des vases', 'Nibbler, the Mire Rat', 'mob_rat_c'], ['Morte-Eau, le spectre', 'Stillwater, the Specter', 'mob_spectre_c']],
  [['Craque-Os, le garde du labyrinthe', 'Bonecrack, Guard of the Maze', 'mob_garde_os_c'], ['Verrou, la sentinelle', 'Deadbolt, the Sentinel', 'mob_sentinelle_c']],
  [['Éclisse, l\'éclat vivant', 'Splinter, the Living Shard', 'enemy_neant_eclat_c'], ['Gélebrute, le colosse de cristal', 'Frostbrute, the Crystal Colossus', 'mob_golem_c']],
  [['Maillon, le porteur de chaînes', 'Linkarm, the Chain Bearer', 'enemy_forge_chaines_c'], ['Enclume, le titan de fer', 'Anvilback, the Iron Titan', 'boss_forge_titan_c']],
  [['Tison, le loup de cendre', 'Ember, the Ash Wolf', 'mob_loup_c'], ['Souffre-Feu, le pyromancien', 'Brimstone, the Pyromancer', 'enemy_forge_pyromancien_c']],
  [['Sans-Paupière, l\'œil des abysses', 'Lidless, Eye of the Deep', 'enemy_neant_oeil_c'], ['Rampe-Noir, l\'ombre', 'Darkcrawl, the Shade', 'enemy_neant_ombre_c']],
  [['Criarde, la harpie du givre', 'Shriek, the Frost Harpy', 'enemy_givre_harpie_c'], ['Givrefer, le chevalier gelé', 'Rimeguard, the Frozen Knight', 'boss_givrefer_c']],
  [['Croc-Lave, le molosse', 'Lavafang, the Hound', 'enemy_forge_molosse_c'], ['Grande-Gueule, le dévoreur', 'Bigmaw, the Devourer', 'boss_devoreur_c']],
  [['Fiole, l\'alchimiste fou', 'Vial, the Mad Alchemist', 'elite_alchimiste_c'], ['Vieille-Neige, la sorcière', 'Old Snow, the Witch', 'enemy_givre_sorciere_c']],
  [['La Nuée, un seul esprit, cent ailes', 'The Swarm, One Mind, a Hundred Wings', 'mob_nuee_c'], ['Flammèche, le diablotin', 'Cinderling, the Imp', 'enemy_forge_diablotin_c']],
  [['Poil-Blanc, le yéti', 'Whitefur, the Yeti', 'enemy_givre_yeti_c'], ['Sire Personne, le chevalier sans visage', 'Sir Nobody, the Faceless Knight', 'elite_chevalier_c']]];
const trkK = () => { const n = new Date(); return n.getFullYear() + '-' + pad2(n.getMonth() + 1); };
const trkX = (k, make) => { const L = S.bossX && typeof S.bossX === 'object' ? S.bossX : make ? (S.bossX = {}) : {}; return L[k] || null; };
/* Victoire contre le boss 1 (avant 12.294.0 elle était notée dans bossLog, avec l'exercice) */
const trkWon1 = k => { const x = trkX(k), o = (S.bossLog || {})[k]; return x && x.d1 || (o && !o.f ? o : null); };
const ltOf = (k, n) => LTS[bossMon(k)][n - 1];
const bossImg = (b, cls = '') => b && b.no ? `<span class="bart ${cls}"><img src="assets/dungeon/${ltOf(b.k, b.no)[2]}.webp" alt="" decoding="async" draggable="false"></span>` : bossArt(bossIdxOf(b && b.nm), cls);
/* Jour d'entraînement (décembre 2026) : 3 séries, 10 minutes de cardio ou 5 minutes d'étirements */
const cMinOf = h => (h.exercises || []).reduce((a, e) => a + (e.sets || []).reduce((c, s) => c + (s.u === 'c' && s.done !== false ? +s.r || 0 : 0), 0), 0);
function trkDays(from, to, neu = from >= WC_BOSS) { /* 12.299.0 : dès janvier 2027, mêmes jours actifs que le défi de la semaine (la petite marche ne compte plus) */
  if (neu) return wcDays(from, to);
  const D = new Set(), add = d => { const k = dkey(d); if (k >= from && k < to) D.add(k); };
  S.history.forEach(h => { if (h.date && (hsSets([h]) >= 3 || cMinOf(h) >= 10)) add(new Date(h.date)); });
  (S.stretchLog || []).forEach(x => { if (x && x.date && +x.sec >= 300) add(new Date(x.date)); });
  return D;
}
/* Jours par semaine visés : ce que tu fais vraiment depuis 4 semaines, tiré vers ton horaire (un jour de plus au maximum) */
function trkPace(s) {
  const day = n => dkey(new Date(+new Date(s + 'T12:00:00') + n * 864e5)), first = [...S.history, ...(S.stretchLog || [])].reduce((a, x) => x && x.date && x.date < a ? x.date : a, '9999'), age = Math.max(7, Math.min(28, Math.round((+new Date(s + 'T12:00:00') - +new Date(first)) / 864e5) || 0));
  const a = trkDays(day(-age), s, s >= WC_BOSS).size / age * 7; let p = 0; for (let i = 0; i < 7; i++) if (plannedDay(new Date(+new Date(s + 'T12:00:00') + i * 864e5))) p++;
  return Math.round(Math.max(1.5, Math.min(6, a ? Math.max(a, Math.min(p, a + 1)) : p || 2)) * 10) / 10;
}
function trk() { return RC.trk || (RC.trk = trk0()); }
function trk0() {
  const k = trkK(), now = new Date(), end = dkey(new Date(now.getFullYear(), now.getMonth() + 1, 1)), last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  let x = trkX(k);
  if (!x || !x.hp) {
    if (!S.history.length && !(S.stretchLog || []).length) return null; /* compte neuf, ou nouvel appareil pas encore synchronisé */
    trkX(k, true); const dn = now.getDate(), s = dn <= 3 ? k + '-01' : dkey(now), n = trkPace(s); /* arrivé en cours de mois : le boss a moins de vie */
    x = S.bossX[k] = {...(x || {}), s, n, hp: Math.max(300, Math.round(n / 7 * (last - +s.slice(8) + 1) * TRK.day * TRK.f / 10) * 10)};
    Object.keys(S.bossX).sort().slice(0, -13).forEach(o => delete S.bossX[o]); save(); RC = {};
  }
  const inn = d => { const q = dkey(new Date(d)); return q >= x.s && q < end; };
  const days = trkDays(x.s, end).size, q = Object.keys(S.questLog || {}).filter(d => d >= x.s && d < end).length, w = Object.values(S.dungeonLog || {}).filter(v => v && inn(v.d || v)).length;
  const bn = [x.d1, x.d2].filter(d => d && d.d && inn(d.d)).length, bp = Math.round(x.hp * TRK.boss), fg = typeof fdGoodDays === 'function' ? fdGoodDays(x.s, end) : 0, pts = days * TRK.day + q * TRK.q + w * TRK.w + bn * bp + fg * FS_TRK; /* fg : journées bien mangées (score-repas.js, 26 déc. 2026) */
  return {k, i: bossMon(k), s: x.s, n: x.n, hp: x.hp, left: x.d3 ? 0 : Math.max(0, x.hp - pts), pts, days, q, w, bn, bp, fg, done: pts >= x.hp || !!x.d3, won: x.d3 || null, daysLeft: last - now.getDate() + 1};
}
/* À ce rythme, le jour du mois où il tombe (ou null) */
function trkEta(t) {
  if (t.done) return null; const d = new Date().getDate(), el = d - +t.s.slice(8) + 1; if (el < 5 || !t.pts) return null;
  return Math.ceil(d + t.left / (t.pts / el));
}
/* Le deuxième boss : choisi quand le premier tombe, sur un autre exercice ; seules les séances d'après comptent */
function trkB2() { return RC.tb2 !== undefined ? RC.tb2 : (RC.tb2 = trkB20()); }
function trkB20() {
  const k = trkK(), x = trkX(k); if (!x || !trkWon1(k)) return null;
  if (!x.b2) {
    const b1 = S.boss && S.boss.k === k ? S.boss : null, now = new Date(), o = bossPick(now, now, b1 && b1.ex) || (b1 && bossPick(now, now)); if (!o) return null;
    const as = S.active && S.active.start && +new Date(S.active.start) < +now ? S.active.start : now.toISOString(); /* né en pleine séance : cette séance compte déjà */
    x.b2 = {...o, s: as}; save();
  }
  const b = x.b2, r = bossCur(b, +new Date(b.s), true), left = new Date(+k.slice(0, 4), +k.slice(5, 7), 0).getDate() - new Date().getDate() + 1, L = ltOf(k, 2);
  return {...b, k, no: 2, cur: x.d2 ? Math.max(r.cur, b.target) : r.cur, done: !!r.when || !!x.d2, when: r.when || x.d2 && x.d2.d || null, left, name: T(L[0], L[1])};
}
/* Le boss à battre sur un exercice en ce moment : le premier, puis le deuxième */
function curBoss() { const b = monthBoss(); if (!b || !b.done) return b; const c = trkB2(); return c || b; }
/* Note les victoires. Renvoie celles qui viennent d'arriver : [1], [2], [3] */
function trkSync() {
  const out = [], k = trkK(), t = trk(), x = trkX(k); if (!t || !x) return out; const fresh = () => { RC = {}; };
  const b = monthBoss(); if (b && b.done && !trkWon1(k)) { x.d1 = {d: b.when, ex: b.ex, t: b.target}; out.push(b); fresh(); }
  const c = trkB2(); if (c && c.done && !x.d2) { x.d2 = {d: c.when, ex: c.ex, t: c.target}; out.push(c); fresh(); }
  const u = trk(); if (u.done && !x.d3) { x.d3 = {d: new Date().toISOString()}; x.m3 = 1; if (!bLog()[k]) bLog()[k] = {d: x.d3.d, f: 1}; const N = BOSSES[u.i]; out.push({k, no: 3, nm: N, name: T(N[0], N[1])}); fresh(); }
  if (out.length) save(); if (x.m3) trkShow(); if (typeof psSync === 'function') psSync(); return out; /* niveaux du passe de saison */
}
/* Une séance supprimée peut reprendre une victoire, tant que sa récompense n'est pas prise */
function trkForget(k, day) {
  const x = trkX(k); if (!x) return; [1, 2].forEach(n => { const d = x['d' + n]; if (d && !x['r' + n] && dkey(new Date(d.d)) === day) delete x['d' + n]; });
  if (x.d3 && !x.r3 && k === trkK()) { const d3 = x.d3; delete x.d3; RC = {}; const t = trk0(); if (t && t.pts >= x.hp) x.d3 = d3; else { delete x.m3; if ((bLog()[k] || {}).f) delete bLog()[k]; } }
  RC = {};
}
/* ----- Récompenses : une au choix sur trois ----- */
const TRK_R = {1: {g: 150, r: 2, m: 10}, 2: {g: 200, r: 2, m: 15}, 3: {g: 400, r: 3, m: 25, e: 1}};
const trkPend = k => { const x = trkX(k); return x ? [1, 2, 3].filter(n => x['d' + n] && !x['r' + n]) : []; };
/* Aussi les récompenses oubliées du mois passé */
const trkPendAll = () => Object.keys(S.bossX || {}).sort().flatMap(k => trkPend(k).map(n => ({k, n})));
function trkRew(k, n) {
  const R = TRK_R[n]; if (!R || !trkPend(k).includes(n)) return; const C = CHR[R.r];
  const o = (id, art, a, b) => `<button class="trkr" data-act="trk-take" data-k="${k}" data-n="${n}" data-r="${id}"><span class="trkri">${art}</span><span><b>${a}</b><small>${b}</small></span></button>`;
  modal(`${shHead(T('Choisis ta récompense', 'Pick your reward'), n === 3 ? esc(T(...BOSSES[bossMon(k)].slice(0, 2))) : esc(T(ltOf(k, n)[0], ltOf(k, n)[1])))}<div class="sbd">
    ${o('g', goldIc(40), `${R.g} ${T('Or', 'Gold')}`, T('Pour le marchand, la Forge et le Village.', 'For the merchant, the Forge and the Village.'))}
    ${o('c', chestSvg(R.r, 48), T(`Un coffre ${C[0].toLowerCase()}`, `${C[1] === 'Epic' ? 'An epic' : 'A legendary'} chest`), T('Avec une pièce d’équipement garantie.', 'With one guaranteed piece of gear.'))}
    ${o('m', ic('hammer', 34), T(`${R.m} éclats, ${R.m} bois, ${R.m} herbes`, `${R.m} shards, ${R.m} wood, ${R.m} herbs`), R.e ? T('Et une Essence de boss, pour forger un objet légendaire.', 'Plus a Boss essence, to forge a legendary item.') : T('Pour bâtir ton Village et forger.', 'To build your Village and forge.'))}
    <p class="small muted" style="margin:10px 0 0;text-align:center">${T('Une seule des trois. Tu peux aussi décider plus tard.', 'Only one of the three. You can also decide later.')}</p></div>`, {id: 'trkrew'});
}
function trkTake(k, n, r) {
  const x = trkX(k), R = TRK_R[n]; if (!x || !R || !trkPend(k).includes(n) || !['g', 'c', 'm'].includes(r)) return;
  x['r' + n] = r; const id = 'bx' + k + n; let msg = '';
  if (r === 'g') { goldAdd(id, R.g); msg = T(`+${R.g} Or`, `+${R.g} Gold`); }
  else if (r === 'c') { S.chests = S.chests || []; if (!S.chests.some(c => c.id === id)) S.chests.push(chestFill({id, t: Date.now(), open: false, noxp: 1, gi: 1}, R.r)); msg = T('Le coffre t’attend avec tes coffres', 'The chest awaits with your chests'); }
  else { ['ore', 'wood', 'herb'].forEach(m => matAdd(m, R.m)); if (R.e) matAdd('bossEss', 1); msg = T(`+${R.m} éclats, bois et herbes`, `+${R.m} shards, wood and herbs`); }
  save(); RC = {}; closeModal(); render(); haptic([40, 60, 120]); toast(msg);
}
/* La victoire finale attend que l'écran soit libre (bilan de séance fermé) */
let trkT = 0;
function trkShow() {
  if (trkT) return; trkT = setTimeout(() => { trkT = 0;
    const k = trkK(), x = trkX(k); if (!x || !x.m3 || !GAME()) return; if (modals.length || S.active || document.hidden) return trkShow();
    delete x.m3; save(); confetti(); haptic([120, 80, 120, 80, 400]); const i = bossMon(k);
    try { sfx(MB_SND[i], .6); sfx('kill', 1.6); } catch (e) {}
    const m = modal(`<div class="bosskill"><div class="sysh">[ ${T('BOSS DU MOIS VAINCU', 'MONTHLY BOSS DEFEATED')} ]</div>${bcStage(i)}${bmStage(i)}
      <p class="small" style="margin:14px 0 14px"><b>${T('Sa carte et sa médaille sont à toi.', 'Its card and medal are yours.')}</b> ${T('Tu les as gagnées en venant t’entraîner tout le mois.', 'You earned them by showing up all month.')}</p>
      ${x.r3 ? `<button class="btn primary block" data-act="close">${T('Continuer', 'Continue')}</button>` : `<button class="btn primary block" data-act="trk-rew" data-k="${k}" data-n="3" data-c="1">${T('Choisir ma récompense', 'Pick my reward')}</button>`}</div>`);
    bcPlay(m, i, +k.slice(0, 4)); bmPlay(m, +k.slice(0, 4));
  }, 1500);
}
/* ----- L'onglet Mois du Tableau des quêtes ----- */
const trkBtn = (k, n) => `<button class="btn primary block trkgo" data-act="trk-rew" data-k="${k}" data-n="${n}">${ic('gift', 16)} ${T('Choisir ma récompense', 'Pick my reward')}</button>`;
function bossGoal(b) { /* ce qu'il faut faire pour le battre */
  const ex = `<b>${esc(b.ex)}</b>`;
  if (b.ty === 'r') return `<b>${b.target} ${T('répétitions d\'affilée', 'reps in a row')}</b> ${T('au', 'on')} ${ex}`;
  if (b.ty === 'c') return `<b>${b.target} minutes</b> ${T('de suite', 'in one go')} : ${ex}`.replace(' :', CLN());
  if (b.ty === 's') return `<b>${b.target} minutes</b> ${T('d\'étirements en une séance', 'of stretching in one session')}`;
  return `${T('un 1RM estimé de', 'an estimated 1RM of')} <b>${b.target} ${U()}</b> ${T('au', 'on')} ${ex}`;
}
function bossHow(b) {
  if (b.ty === 'c') return T('Une seule séance de cardio, à ton allure. Il tombe dès qu’elle est enregistrée.', 'One cardio session, at your own pace. It falls as soon as it is logged.');
  if (b.ty === 's') return T('Une seule séance d’étirements, guidée ou libre.', 'One stretching session, guided or free.');
  if (b.ty === 'r') return T(`Fais <b>une seule série</b> de <b>${b.target} répétitions ou plus</b>, sans poids ajouté.`, `Do <b>one single set</b> of <b>${b.target} reps or more</b>, with no added weight.`);
  return `${T('Réussis <b>une seule</b> de ces séries :', 'Hit just <b>one</b> of these sets:')}<div class="trkopt">${bossSets(b.target, '').map(x => `<b>${x.w} ${U()} × ${x.r}</b>`).join('')}</div>`;
}
function trkLt(k, n, b, won, lock) {
  const L = ltOf(k, n), nm = esc(T(L[0], L[1])), un = b && (b.ty === 'r' ? 'reps' : b.ty === 'c' || b.ty === 's' ? 'min' : U()), hp = b && !won ? bossHpPts(b, b.cur) : 0;
  const art = `<span class="bart ${won ? 'dead' : lock ? 'unk' : bossPhase(hp)}"><img src="assets/dungeon/${L[2]}.webp" alt="" decoding="async" draggable="false"></span>`;
  const head = `<div class="trklt${won ? ' won' : ''}${lock ? ' lk' : ''}">${art}<div><small>Boss ${n}</small><b>${lock ? '???' : nm}</b>`;
  if (lock) return `${head}<span class="small muted">${n === 1 ? T('Il apparaît après ta première séance.', 'It shows up after your first workout.') : T('Il apparaît quand tu bats le premier.', 'It shows up once you beat the first one.')}</span></div></div>`;
  if (won) return `${head}<span class="small" style="color:var(--ok)">${ic('check', 14)} ${T('Vaincu', 'Defeated')}${won.ex ? ` · ${esc(won.ex)}` : ''}</span></div></div>${trkPend(k).includes(n) ? trkBtn(k, n) : ''}`;
  return `${head}<span class="small">${T('Pour le battre :', 'To beat it:')} ${bossGoal(b)}</span></div></div>
    <div class="goal bossbar"><div style="width:${hp / 10}%"></div></div><div class="row between small muted"><span>${T('ton meilleur avant', 'your best before')}${CLN()} ${b.from} ${un}</span><span>${b.cur ? `${T(n === 1 ? 'ce mois-ci' : 'depuis', n === 1 ? 'this month' : 'since then')}${CLN()} ${Math.round(b.cur)} ${un}` : ''}</span></div>
    <details class="small bosshow"><summary>${ic('target', 14)} <b>${T('Comment le battre', 'How to beat it')}</b></summary>${bossHow(b)}</details>`;
}
function bossRow() {
  const t = trk(); if (!t) return ''; const k = t.k, i = t.i, x = trkX(k), nm = T(BOSSES[i][0], BOSSES[i][1]), b1 = monthBoss(), w1 = trkWon1(k), b2 = w1 ? trkB2() : null, f = v => v.toLocaleString(LOC());
  const eta = trkEta(t), last = new Date(+k.slice(0, 4), +k.slice(5, 7), 0).getDate(), pc = Math.round(t.left / t.hp * 100), ph = t.done ? 'dead' : bossPhase(pc * 10);
  const late = trkPendAll().filter(p => p.k !== k).map(p => `<p class="small" style="margin:0 0 6px">${T('Il te reste une récompense du mois passé.', 'You still have a reward from last month.')}</p>${trkBtn(p.k, p.n)}`).join('');
  const line = (v, a, b) => `<span class="${v ? 'on' : ''}"><b>${v ? '−' : ''}${f(v)}</b><small>${a}</small><em>${b}</em></span>`;
  return `${late}<div class="trk" data-gq="b"><div class="row between"><span class="bossh">${T('BOSS DU MOIS', 'BOSS OF THE MONTH')}</span><span class="small muted">${t.done ? '' : T(`${t.daysLeft} ${t.daysLeft > 1 ? 'jours restants' : 'jour restant'}`, `${t.daysLeft} day${t.daysLeft > 1 ? 's' : ''} left`)}</span></div>
    <div class="trkbig ${t.done ? 'dead' : ''}">${bossArt(i, ph)}<b>${esc(nm)}</b>${t.done ? `<span class="small" style="color:var(--ok)">${ic('check', 14)} ${T('Vaincu. Sa carte est à toi.', 'Defeated. Its card is yours.')}</span>` : `<div class="goal bossbar"><div style="width:${pc}%"></div></div><span class="small"><b>${f(t.left)}</b> <span class="muted">/ ${f(t.hp)} ${T('PV', 'HP')}</span></span>`}${loreBtn('lore-b', i)}</div>
    ${t.done ? (trkPend(k).includes(3) ? trkBtn(k, 3) : `<p class="small muted" style="text-align:center;margin:0">${T('Le prochain arrive le 1er du mois.', 'The next one arrives on the 1st.')}</p>`) : `<p class="small" style="margin:0 0 8px">${mbWon(i) ? T('Tout ce que tu fais lui enlève des points de vie. Tu as déjà sa carte : cette fois, tu te bats pour la récompense.', 'Everything you do takes away its hit points. You already have its card: this time, you fight for the reward.') : T('Tout ce que tu fais lui enlève des points de vie. Vide sa barre avant la fin du mois pour gagner sa carte.', 'Everything you do takes away its hit points. Empty its bar before the month ends to win its card.')}</p>
    <div class="trkpts">${line(t.days * TRK.day, T('Entraînement', 'Training'), T(`${TRK.day} par jour`, `${TRK.day} a day`))}${line(t.q * TRK.q, T('Quête du jour', 'Daily quest'), T(`${TRK.q} chacune`, `${TRK.q} each`))}${line(t.w * TRK.w, T('Défi hebdomadaire', 'Weekly'), T(`${TRK.w} chacun`, `${TRK.w} each`))}${typeof FS_TRK !== 'undefined' && fdO('day') ? line(t.fg * FS_TRK, T('Bien manger', 'Eating well'), T(`${FS_TRK} par jour à 70+`, `${FS_TRK} a day at 70+`)) : ''}${line(t.bn * t.bp, T('Boss 1 et 2', 'Bosses 1, 2'), T(`${t.bp} chacun`, `${t.bp} each`))}</div>
    ${eta ? `<p class="small muted" style="margin:8px 0 0">${eta <= last ? T(`À ce rythme, il tombe vers le ${eta}.`, `At this pace, it falls around the ${eta}${['th', 'st', 'nd', 'rd'][eta % 100 > 10 && eta % 100 < 14 ? 0 : Math.min(eta % 10, 4) % 4]}.`) : T('À ce rythme, il survit. Une quête ou un boss de plus peut tout changer.', 'At this pace, it survives. One more quest or boss can change everything.')}</p>` : ''}`}
    </div><div class="trk">${trkLt(k, 1, b1, w1, !b1 && !w1)}</div><div class="trk">${trkLt(k, 2, b2, x && x.d2, !b2 && !(x && x.d2))}</div>`;
}
