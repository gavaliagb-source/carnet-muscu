/* ---------- Lieux autour du Village (demande du propriétaire, 25 déc. 2026 : « une zone dans la forêt, dans la montagne, qui mène ailleurs ») ----------
   Les trois destinations de l'Expédition sont de vrais endroits, au bout d'un repère sur la carte : on y entre comme dans un bâtiment (vue vint, interiors.js),
   sans niveau ni condition. Le familier parti en expédition y est pour vrai, et son butin se prend sur place. Aucune ressource de plus à visiter :
   seules les règles de l'Expédition (RuneliftV2.expe…) donnent quelque chose. 8 images par lieu : 4 saisons, jour et nuit, comme la carte.
   Ajouter un lieu = une ligne ici, ses postes dans POSTS (interiors.js), 8 images assets/village/lieux/<id>-<saison>-<day|night>.webp */
const LIEUX = {
  bois: {to: 'wood', map: [15, 67.5], zone: {door: [10, 38, 18, 40], trip: [44, 62, 17, 16]}, pos: {door: [20, 37], trip: [53, 61]}, glow: {lampe: [20, 49, 7]}, fam: [44, 84], sec: [68, 52, 11, 20],
    fx: [{t: 'mote', x: 76, y: 48, w: 10, r: .6, c: '#ffb84a'}]},
  carriere: {to: 'ore', map: [17, 21], zone: {door: [8, 34, 18, 42], trip: [44, 54, 17, 22], mine: [64, 34, 18, 32]}, pos: {door: [17.5, 33], trip: [52, 53], mine: [73, 45]}, glow: {lampe: [17.5, 47, 7]}, fam: [41, 87],
    fx: [{t: 'steam', x: 89, y: 78, w: 7, r: .8}, {t: 'mote', x: 82, y: 52, w: 7, r: .5, c: '#8fe3ff'}, {t: 'mote', x: 62, y: 53, w: 4, r: .4, c: '#8fe3ff'}]},
  pres: {to: 'herb', map: [84, 96], zone: {door: [8, 30, 21, 46], trip: [41, 44, 19, 30]}, pos: {door: [19.5, 29], trip: [49, 43]}, glow: {lampe: [19.5, 44, 7]}, fam: [46, 86], sec: [67, 41, 17, 33],
    fx: [{t: 'mote', x: 75, y: 60, w: 6, r: .8, c: '#8dffb0'}]},
  /* Dans la mine de la Carrière (demande du propriétaire, 26 déc. 2026 : « qu'on peut entrer dedans ») : une seule image, sous terre il n'y a ni saison ni nuit */
  mine: {nom: ['La mine', 'The mine'], img: 'assets/village/lieux/mine.webp', zone: {door: [8, 38, 24, 32], cristal: [67, 28, 16, 32]}, pos: {door: [17, 41]}, glow: {lampe: [23.5, 32.5, 8]}, sec: [86, 43, 9, 28],
    fx: [{t: 'mote', x: 75, y: 50, w: 14, r: 1.2, c: '#8fe3ff'}, {t: 'mote', x: 90, y: 62, w: 4, r: .6, c: '#ffc96b'}, {t: 'smoke', x: 60, y: 92, w: 70, r: .3}]}
};
const lieuDe = to => Object.keys(LIEUX).find(id => LIEUX[id].to === to) || '';
const lieuNom = id => LIEUX[id].nom ? T(...LIEUX[id].nom) : T(...RuneliftV2.EXPE[LIEUX[id].to].n);
/* Même saison et même heure que la carte : « winter-night » ; l'été, le thème de la carte est « day » ou « night » tout court */
const lieuTh = () => { const p = Village.theme().split('-'); return p.length > 1 ? p : ['summer', p[0]]; };
const fxLieu = (emit, dust) => ({dust, emit});
function lieuArt(id) {
  if (LIEUX[id].img) { const M = LIEUX[id]; return {s: [M.img, M.img, M.img, M.img], ar: [16, 9], start: .42, zone: M.zone, pos: M.pos, glow: M.glow, fx: fxLieu(M.fx, 40)}; }
  const L = LIEUX[id], [se, h] = lieuTh(), s = `assets/village/lieux/${id}-${se}-${h}.webp`;
  const temps = se === 'winter' ? [{t: 'snow', x: 50, y: 0, w: 104, r: 9}] : se === 'autumn' ? [{t: 'leaf', x: 50, y: 0, w: 104, r: 1.1}] : h === 'night' ? [{t: 'mote', x: 50, y: 70, w: 80, r: 1.4, c: '#e6ff9a'}] : [];
  return {s: [s, s, s, s], ar: [16, 9], start: .42, zone: L.zone, pos: L.pos, glow: L.glow, fx: fxLieu([...L.fx, ...temps, ...(oeufLa(id) ? [OEUFS[id].fx] : [])], se === 'winter' ? 0 : 24)};
}
/* Le familier parti ici : dans la scène (toucher = sa fiche) et en portrait sur le repère de la carte */
const lieuFam = id => { try { const E = encTripSt(); return E.run && E.to === LIEUX[id].to && COMP[E.sp] ? {k: compOfSp(E.sp), back: E.back} : null; } catch (e) { return null; } };
function lieuScene(id) {
  const f = lieuFam(id), [x, y] = LIEUX[id].fam || [50, 85];
  return lieuSec(id) + lieuOeuf(id) + (f ? `<button class="lifam${f.back ? ' back' : ''}" style="left:${x}%;top:${y}%" data-act="in-st" data-b="${id}" data-k="trip" aria-label="${esc(f.k.name)}"><img src="${f.k.img}" alt="" decoding="async" draggable="false"></button>` : '');
}
const lieuTodo = id => { const f = lieuFam(id); return f && f.back ? 1 : 0; };
const lieuPins = () => Object.keys(LIEUX).filter(id => LIEUX[id].map).map(id => { const f = lieuFam(id), [x, y] = LIEUX[id].map;
  return `<button class="vlpin lieu" data-act="vl-open" data-id="${id}" style="left:${x}%;top:${y}%">${f ? `<img src="${f.k.img}" alt="">` : resIcV(LIEUX[id].to, 11)}<b>${esc(lieuNom(id))}</b>${lieuTodo(id) ? '<span class="vldot"></span>' : ''}</button>`; }).join('');
/* Fiche du lieu : qui part, le butin, ou où en est l'expédition */
function lieuFiche(id) {
  const to = LIEUX[id].to, E = encTripSt(), c = compSt(), own = Object.keys(c.own).filter(k => COMP[k]);
  const loot = (m, z) => Object.entries(m).map(([k, n]) => `<span>+${n} ${resIcV(k, z)}</span>`).join('');
  if (E.run) {
    const nm = esc(compOfSp(E.sp).name), ici = E.to === to, la = lieuDe(E.to);
    if (!ici) return `<p class="enp">${E.back ? T(`${nm} t’attend avec son butin : ${esc(lieuNom(la))}.`, `${nm} is waiting for you with its loot: ${esc(lieuNom(la))}.`) : T(`${nm} est déjà en expédition : ${esc(lieuNom(la))}. De retour dans ${encDur(E.left)}.`, `${nm} is already on an expedition: ${esc(lieuNom(la))}. Back in ${encDur(E.left)}.`)}</p><button class="btn block" data-act="in-lv" data-k="${la}">${ic('compass', 16)} ${T('Aller le voir', 'Go see it')}</button>`;
    if (E.back) return `<p class="enp">${T(`${nm} a fini ses recherches.`, `${nm} is done searching.`)}</p><div class="enloot">${loot(E.loot, 24)}</div><button class="btn primary block encta" data-act="in-lt">${ic('package', 17)} ${T('Prendre le butin', 'Take the loot')}</button>`;
    return `<div class="enlv"><span class="enlvt"><b>${T(`${nm} cherche du butin`, `${nm} is looking for loot`)}</b><span class="enbar" role="progressbar" aria-valuenow="${Math.round(E.pct * 100)}"><i style="width:${Math.round(E.pct * 100)}%"></i></span><small>${T(`De retour dans ${encDur(E.left)}`, `Back in ${encDur(E.left)}`)}</small></span></div><div class="enloot dim">${loot(E.loot, 20)}</div>`;
  }
  if (!own.includes(encTripWho)) encTripWho = own.find(k => k !== c.act && k !== c.sup) || own.find(k => k !== c.act) || c.act;
  const why = {lv: T('Refuge niveau 2 requis pour envoyer un familier ici', 'Requires Refuge level 2 to send a familiar here'), train: T('Fais d’abord une séance ou un cardio aujourd’hui', 'Do a workout or cardio first today'), done: T('Expédition du jour terminée. Reviens après ta prochaine séance, demain ou plus tard.', 'Today’s expedition is done. Come back after your next workout, tomorrow or later.')}[E.why] || (own.length ? '' : T('Il te faut un familier', 'You need a familiar'));
  return `<p class="enp">${T('Envoie un familier chercher du butin ici. Une fois par jour, après une séance ou un cardio. Il revient au bout de 4 heures.', 'Send a familiar here to look for loot. Once a day, after a workout or cardio. It comes back after 4 hours.')}</p>
    ${own.length > 1 && !why ? `<h4 class="enh">${T('Qui part?', 'Who goes?')}</h4><div class="ensupl who">${own.map(s => { const o = compOfSp(s); return `<button class="${s === encTripWho ? 'on' : ''}" style="--cc:${o.col}" data-act="in-lw" data-b="${id}" data-k="${s}" aria-pressed="${s === encTripWho}" aria-label="${esc(o.name)}"><img src="${o.img}" alt="" loading="lazy"></button>`; }).join('')}</div>` : ''}
    <div class="enloot dim">${loot(RuneliftV2.expeLoot(to, E.lvl), 20)}</div>
    ${why ? `<p class="enlock">${ic(E.why === 'done' ? 'ccheck' : 'lock', 14)} ${why}</p>` : `<button class="btn primary block encta" data-act="in-lg" data-b="${id}">${ic('compass', 17)} ${T('Envoyer ici', 'Send here')}</button>`}`;
}
function lieuAct(a, b) {
  if (a === 'in-lw') { encTripWho = b.dataset.k; Interiors.station(b.dataset.b, 'trip'); }
  if (a === 'in-lg') { encTripGo(LIEUX[b.dataset.b].to, 1); closeAll(); render(); }
  if (a === 'in-lt') { encTripTake(1); closeAll(); render(); }
  if (a === 'in-ls') secTap(b.dataset.b);
  if (a === 'in-lo') oeufTap(b.dataset.b);
  if (a === 'in-lp') oeufPrendre(b.dataset.b);
  if (a === 'in-lm' && SOUVENIRS[b.dataset.k]) souvOpen(b.dataset.k);
  if (a === 'in-lv' && LIEUX[b.dataset.k]) { closeAll(); setRoot('village'); render(); Village.open(b.dataset.k); }
}

/* ---------- Souvenirs cachés (26 déc. 2026, choix du propriétaire : un souvenir exposé dans la Maison et un bout d'histoire) ----------
   Un par lieu, sans repère : l'arbre creux, le fond de la mine, le puits. Trois touches de suite (moins de 4 s entre deux) le trouvent, comme la trappe du grenier.
   Gardé dans S.secrets (l-bois, l-mine, l-pres) ; ne donne rien d'autre. Exposé sur le Mur des trophées (souvenirsCard). */
const SOUVENIRS = {
  bois: {n: ['Goutte d’ambre', 'Amber drop'], ou: ['dans un arbre', 'in a tree'], t: ['Une feuille verte est prise dans l’ambre. Elle vient de Sylve, la seule forêt que le brouillard n’a jamais osé traverser. Quelqu’un l’a cachée ici le matin où personne ne s’est levé, pour que le Bois se souvienne de sa couleur.', 'A green leaf is caught in the amber. It comes from Sylve, the only forest the fog never dared to cross. Someone hid it here the morning nobody got up, so the Woods would remember their color.']},
  mine: {n: ['Lampe de mineur', 'Miner’s lamp'], ou: ['sous la montagne', 'under the mountain'], t: ['Elle brûle encore. Les mineurs taillaient ici la pierre des Runes de force. Quand la Grande Lassitude est venue, ils ont posé leurs pics un à un. Le dernier à sortir a laissé sa lampe allumée. Une phrase est gravée dessous : « Pour celui qui se lèvera. »', 'It is still burning. Miners once cut the stone for the Runes of strength here. When the Great Weariness came, they put down their picks one by one. The last one out left this lamp lit. A line is carved underneath: “For the one who gets up.”']},
  pres: {n: ['Pièce du puits', 'Well coin'], ou: ['au fond de l’eau', 'deep in the water'], t: ['Avant un long chemin, on lançait une pièce dans ce puits. Celle-ci n’est jamais tombée au fond. Les Soigneurs disent que l’eau rejoint une de leurs Sources, et que le brouillard n’a jamais pu la troubler. D’où la lueur.', 'Before a long road, people tossed a coin into this well. This one never reached the bottom. Healers say the water runs to one of their Springs, and that the fog could never cloud it. Hence the glow.']}
};
const souvHas = id => !!(S.secrets || {})['l-' + id];
function lieuSec(id) {
  const z = LIEUX[id].sec; if (!z) return '';
  const st = `left:${z[0]}%;top:${z[1]}%;width:${z[2]}%;height:${z[3]}%`;
  return `<i class="intrap lisec" style="${st}"></i><button class="inzone" style="${st}" data-act="in-ls" data-b="${id}" aria-label="${souvHas(id) ? esc(T(...SOUVENIRS[id].n)) : T('Un recoin sombre', 'A dark corner')}"></button>`;
}
let secN = 0, secT = 0, secId = '';
function secTap(id) {
  if (!SOUVENIRS[id]) return; if (souvHas(id)) { souvOpen(id); return; }
  const now = Date.now(); secN = secId === id && now - secT < 4000 ? secN + 1 : 1; secT = now; secId = id;
  const g = document.querySelector('#app .lisec'); if (g) { g.classList.remove('t1', 't2'); void g.offsetWidth; g.classList.add(secN === 1 ? 't1' : 't2'); }
  try { haptic(secN >= 3 ? [30, 40, 60] : 15); sfx(secN === 1 ? 'trap' : secN === 2 ? 'shadow' : 'bless'); } catch (e) {}
  if (secN < 3) return;
  secN = 0; (S.secrets = S.secrets || {})['l-' + id] = new Date().toISOString(); save(); try { confetti(60); } catch (e) {} render(); souvOpen(id, 1);
}
function souvOpen(id, neuf) {
  const v = SOUVENIRS[id];
  modal(`<div class="souv"><img src="assets/village/lieux/souvenir-${id}.webp" alt=""><h2>${esc(T(...v.n))}</h2><small>${esc(lieuNom(id))}</small><p>${esc(T(...v.t))}</p>${neuf ? `<p class="small muted">${T('Souvenir exposé sur le Mur des trophées de ta Maison.', 'Keepsake displayed on the Trophy wall in your House.')}</p>` : ''}<button class="btn primary block" data-act="close">${T('Fermer', 'Close')}</button></div>`);
}
/* Mur des trophées : trois cadres, l'indice reste vague tant que le souvenir n'est pas trouvé */
function souvenirsCard() {
  if (!GAME()) return ''; const ks = Object.keys(SOUVENIRS), n = ks.filter(souvHas).length;
  return `<div class="card sysw souvw"><div class="row between"><span class="sysh">${T('Souvenirs', 'Keepsakes')}</span><b class="small">${n} / ${ks.length}</b></div><p class="small muted" style="margin:6px 0 12px">${T('Les lieux autour du Village en cachent un chacun.', 'The places around the Village each hide one.')}</p><div class="souvg">${ks.map(id => souvHas(id) ? `<button data-act="in-lm" data-k="${id}"><img src="assets/village/lieux/souvenir-${id}.webp" alt="" loading="lazy"><b>${esc(T(...SOUVENIRS[id].n))}</b></button>` : `<div class="lk"><span>${ic('lock', 20)}</span><b>${esc(T(...SOUVENIRS[id].ou))}</b></div>`).join('')}</div></div>`;
}

/* ---------- Œufs cachés (30 déc. 2026, propriétaire : « les cacher dans la map », comme le Lutin au grenier, au lieu d'une heure de la nuit ou d'un raid perdu) ----------
   La Méduse de braise dans l'eau des Prés de Brume, la Larve de rouille dans la vieille grue de la Carrière. Trois touches de suite au même endroit. Le seul indice : une lueur presque invisible.
   Secret : jamais annoncé ni expliqué dans l'appli. Rien n'est gardé à part le familier (S.comp.own) et son titre. */
const OEUFS = {
  pres: {sp: 'fantome', z: [86, 55, 13, 24], fx: {t: 'mote', x: 92, y: 68, w: 5, r: .5, c: '#ff7a4a'}, e: ['Œuf tiède', 'Warm egg'], n: ['Un œuf au fond de l’eau', 'An egg at the bottom of the water'], t: ['L’eau devrait être froide, mais elle fume doucement. Une petite braise bouge sous la coquille, comme une lanterne qu’on aurait perdue.', 'The water should be cold, but it steams softly. A small ember moves under the shell, like a lantern someone lost.'],
    k: 'ghost', tt: ['Titre secret : Guide des âmes.', 'Secret title: Soul guide.']},
  carriere: {sp: 'parasite', z: [39, 12, 17, 27], fx: {t: 'mote', x: 46, y: 27, w: 5, r: .5, c: '#b7e34a'}, e: ['Œuf rouillé', 'Rusty egg'], n: ['Un œuf coincé dans la grue', 'An egg stuck in the crane'], t: ['La grue ne bouge plus depuis longtemps. Quelque chose s’est fait un nid dans l’engrenage, et l’œuf a pris la couleur du métal.', 'The crane has not moved in a long time. Something nested in its gears, and the egg took on the color of the metal.']}
};
const oeufLa = id => { try { return !!OEUFS[id] && GAME() && !compSt().own[OEUFS[id].sp]; } catch (e) { return false; } };
function lieuOeuf(id) { if (!oeufLa(id)) return ''; const z = OEUFS[id].z, st = `left:${z[0]}%;top:${z[1]}%;width:${z[2]}%;height:${z[3]}%`; return `<i class="intrap lisec lioeuf" style="${st}"></i><button class="inzone" style="${st}" data-act="in-lo" data-b="${id}" aria-label="${T('Un recoin sombre', 'A dark corner')}"></button>`; }
let oeN = 0, oeT = 0, oeId = '';
function oeufTap(id) {
  if (!oeufLa(id)) return; const now = Date.now(); oeN = oeId === id && now - oeT < 4000 ? oeN + 1 : 1; oeT = now; oeId = id;
  const g = document.querySelector('#app .lioeuf'); if (g) { g.classList.remove('t1', 't2'); void g.offsetWidth; g.classList.add(oeN === 1 ? 't1' : 't2'); }
  try { haptic(oeN >= 3 ? [30, 40, 60] : 15); sfx(oeN === 1 ? 'trap' : oeN === 2 ? 'shadow' : 'bless'); } catch (e) {}
  if (oeN < 3) return; oeN = 0; const O = OEUFS[id];
  modal(`<div style="text-align:center"><img src="${compEgg(O.sp)}" alt="" style="width:160px;height:160px;object-fit:contain;filter:drop-shadow(0 0 18px ${O.fx.c}88)"><h2 style="margin:8px 0 4px">${esc(T(...O.n))}</h2><p class="muted">${esc(T(...O.t))}</p><button class="btn primary block" data-act="in-lp" data-b="${id}">${ic('egg', 16)} ${T('Le prendre', 'Take it')}</button><button class="btn block" style="margin-top:8px" data-act="close">${T('Le laisser', 'Leave it')}</button></div>`);
}
function oeufPrendre(id) {
  if (!oeufLa(id)) return; const O = OEUFS[id], c = compSt(), from = compOf(); c.own[O.sp] = {h: 0, at: new Date().toISOString()}; c.act = O.sp; if (O.sp === 'fantome' && S.ghost) S.ghost.done = 1; save(); closeAll(); render();
  try { compEvolve({...from, st: -1, img: compEgg(O.sp), sp: '', mood: 'egg', name: T(...O.e), ready: true}, compOfSp(O.sp)); } catch (e) {}
  if (O.k) secretGet(O.k, T(...O.tt));
}
