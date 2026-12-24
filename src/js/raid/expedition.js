/* Écran de départ de l'Expédition de raid (24 déc. 2026) : le boss et sa faiblesse, les 5 étapes, 4 emplacements de Runes, puis l'album en cartes (image, nom, effet).
   Règles, envoi à la guilde : guild.js. Partie jouée dans le Puits : RFUI.raidOpen (rf-ui.js). */
const xpIc = (k, z = 16) => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(typeof RFIcons === 'object' && RFIcons[k]) || ''}</svg>`;
const XP_ELI = {f: ['flame', '#fb923c'], g: ['snowflake', '#38bdf8'], e: ['zap', '#facc15'], o: ['moon', '#a78bfa']};
/* Runes les plus fortes dans une expédition, de la meilleure à la moins bonne : mesuré avec le robot du Puits (scripts/raid-runes.js, 96 parties par Rune).
   Les 4 premières ensemble : environ 2 950 dégâts de raid en moyenne, contre 1 060 sans Rune. */
const XP_TOP = ['poing', 'cascadeur', 'mais', 'fruitor', 'epines', 'cime', 'abstrait', 'spirale', 'mystere', 'petite', 'forgeron', 'fruit', 'glacon', 'tableau', 'pair', 'sourire', 'catalyseur', 'reine', 'ceinture', 'impair', 'fureur', 'puits', 'elixir', 'jumeaux', 'alliage', 'echo', 'maree', 'savant', 'signal'];
let xpAll = false; /* onglet : conseillées ou toutes */
const xpElOf = id => { try { const n = RF.RUNES[id].need; return RF.SK.includes(n) ? n : ''; } catch (e) { return ''; } };
const xpWeak = wk => { try { return RF.weakOf(r11El(wk)); } catch (e) { return ''; } };
/* Note d'une Rune contre le boss de la semaine (0 = pas conseillée) ; les Runes de l'élément de sa faiblesse viennent juste après les 5 plus fortes */
function xpScore(id, w) {
  if (w && xpElOf(id) === w) return XP_TOP.length - 4.5;
  const i = XP_TOP.indexOf(id); return i < 0 ? 0 : XP_TOP.length - i;
}
/* Album trié : conseillées d'abord, puis par rareté */
function xpSorted(P, w) {
  const R = {r: 3, u: 2, c: 1};
  return P.map(id => ({id, s: xpScore(id, w)})).sort((a, b) => b.s - a.s || (R[RF.RUNES[b.id].r] || 0) - (R[RF.RUNES[a.id].r] || 0) || r11RName(a.id).localeCompare(r11RName(b.id)));
}
const xpBest = (P, w) => xpSorted(P, w).filter(x => x.s > 0).slice(0, 12).map(x => x.id);
const xpImg = id => `<img src="assets/rf/runes/${id}.webp?v=3" alt="" loading="lazy" draggable="false">`;
/* Les 5 étapes ; at = -1 : simple rappel */
function r11Steps(at, wk) {
  const bi = raBossIdx(wk), L = [['swords', T('Combat 1', 'Fight 1')], ['store', T('Boutique', 'Shop')], ['swords', T('Combat 2', 'Fight 2')], ['store', T('Boutique', 'Shop')], ['', T('Boss', 'Boss')]];
  return `<ol class="xpst" aria-label="${T('Étapes de l’expédition', 'Expedition steps')}">${L.map(([i, n], k) => `<li class="${k === 4 ? 'bs' : ''}"><i>${i ? xpIc(i, 15) : `<img src="boss/rc${bi}.webp" alt="">`}</i><span>${n}</span></li>`).join('')}</ol>`;
}
function r11DeckOpen() {
  const wk = wkKey(new Date()), P = r11Pool(), D = r11Deck(), w = xpWeak(wk), E = XP_ELI[w] || ['flame', '#fb923c'], bi = raBossIdx(wk), max = RaidDice.DECK_MAX, full = D.length >= max;
  const best = xpBest(P, w), few = P.length <= 12, list = xpAll || few || !best.length ? xpSorted(P, w).map(x => x.id) : best;
  const slot = k => { const id = D[k]; return id ? `<button class="xpsl on" data-act="r11-rune" data-k="${esc(id)}" style="--rc:${RF.RAR[RF.RUNES[id].r].col}" aria-label="${T('Retirer', 'Remove')} ${esc(r11RName(id))}">${xpImg(id)}<em>${ic('x', 12)}</em><small>${esc(r11RName(id))}</small></button>` : `<span class="xpsl"><b>${k + 1}</b><small>${T('Vide', 'Empty')}</small></span>`; };
  const card = id => { const on = D.includes(id), r = RF.RAR[RF.RUNES[id].r], wkn = xpElOf(id) === w && w; return `<button class="xpc${on ? ' on' : ''}${full && !on ? ' off' : ''}" data-act="r11-rune" data-k="${esc(id)}" aria-pressed="${on}" style="--rc:${r.col}">${xpImg(id)}<span><b>${esc(r11RName(id))}</b><small>${esc(RogueUI.runeInfo(id))}</small>${wkn ? `<u style="color:${E[1]}">${xpIc(E[0], 11)} ${T('Faiblesse du boss', 'Boss weakness')}</u>` : ''}</span>${on ? `<em>${ic('check', 14)}</em>` : ''}</button>`; };
  const html = `<div class="xphd"><img src="boss/rc${bi}.webp" alt=""><div><small>${T('Expédition contre', 'Expedition against')}</small><h2>${esc(T(...RAID_BOSS[bi]))}</h2><span class="xpwk" style="--ec:${E[1]}">${xpIc(E[0], 13)} ${T('Faible à', 'Weak to')} <b>${esc(r11Weak(wk)[0])}</b></span></div><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>
    ${r11Steps(-1, wk)}
    <p class="xpp">${T('Deviens plus fort pendant les 2 combats, puis frappe le boss : seuls ces dégâts-là comptent pour ta guilde.', 'Get stronger in the 2 fights, then hit the boss: only that damage counts for your guild.')}</p>
    <div class="xpdk"><b>${T('Tes Runes de départ', 'Your starting Runes')} <i>${D.length}/${max}</i></b>${P.length ? `<button class="btn sm" data-act="r11-auto">${xpIc('sparkles', 14)} ${T('Choisir pour moi', 'Pick for me')}</button>` : ''}</div>
    <div class="xpsls">${Array.from({length: max}, (_, k) => slot(k)).join('')}</div>
    ${P.length ? `${few || !best.length ? '' : `<div class="xptb" role="group"><button data-act="r11-tab" data-k="0" aria-pressed="${!xpAll}">${T('Conseillées', 'Suggested')}</button><button data-act="r11-tab" data-k="1" aria-pressed="${xpAll}">${T('Toutes', 'All')} (${P.length})</button></div>`}
    <p class="xpleg">${T('Dégâts d’une Frappe = points × multi.', 'Damage of a Strike = chips × mult.')}</p><div class="xpgr">${list.map(card).join('')}</div>` : `<p class="xpp">${T('Ton album est vide : joue au Donjon pour gagner des Runes. Tu peux aussi partir sans Rune, tu en achèteras en route.', 'Your album is empty: play the Dungeon to earn Runes. You can also set out without any and buy some on the way.')}</p>`}
    <div class="xpgo"><button class="btn primary block" data-act="r11-start">${ic('swords', 16)} ${D.length ? T(`Partir avec ${D.length} Rune${D.length > 1 ? 's' : ''}`, `Set out with ${D.length} Rune${D.length > 1 ? 's' : ''}`) : T('Partir sans Rune', 'Set out without Runes')} · ${T('1 énergie', '1 energy')}</button><small>${T('Si tu tombes avant le boss, l’énergie est perdue.', 'If you fall before the boss, the energy is lost.')}</small></div>`;
  const m = document.querySelector('.modal .r11dk'); if (!m) { modal(`<div class="r11dk">${html}</div>`); return; }
  const sh = m.closest('.sheet'), y = sh ? sh.scrollTop : 0; m.innerHTML = html; if (sh) sh.scrollTop = y;
}
/* Boutons de l'écran : ajouter ou retirer une Rune, changer d'onglet, laisser l'appli choisir */
function r11DeckAct(a, b) {
  const R = r11S(), k = b && b.dataset.k, D = r11Deck(), P = r11Pool();
  if (a === 'r11-tab') { xpAll = k === '1'; r11DeckOpen(); return; }
  if (a === 'r11-auto') { const w = xpWeak(wkKey(new Date())); R.deck = xpSorted(P, w).slice(0, RaidDice.DECK_MAX).map(x => x.id); save(); r11DeckOpen(); return; }
  if (a !== 'r11-rune' || !k) return;
  if (!D.includes(k) && D.length >= RaidDice.DECK_MAX) { toast(T(`${RaidDice.DECK_MAX} Runes au plus : retires-en une d’abord.`, `${RaidDice.DECK_MAX} Runes at most: remove one first.`)); return; }
  R.deck = D.includes(k) ? D.filter(x => x !== k) : [...D, k]; save(); r11DeckOpen();
}
