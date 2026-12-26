/* ---------- Lieux autour du Village (demande du propriétaire, 25 déc. 2026 : « une zone dans la forêt, dans la montagne, qui mène ailleurs ») ----------
   Les trois destinations de l'Expédition sont de vrais endroits, au bout d'un repère sur la carte : on y entre comme dans un bâtiment (vue vint, interiors.js),
   sans niveau ni condition. Le familier parti en expédition y est pour vrai, et son butin se prend sur place. Aucune ressource de plus à visiter :
   seules les règles de l'Expédition (RuneliftV2.expe…) donnent quelque chose. 8 images par lieu : 4 saisons, jour et nuit, comme la carte.
   Ajouter un lieu = une ligne ici, ses postes dans POSTS (interiors.js), 8 images assets/village/lieux/<id>-<saison>-<day|night>.webp */
const LIEUX = {
  bois: {to: 'wood', map: [15, 67.5], zone: {door: [10, 38, 18, 40], trip: [44, 62, 17, 16]}, pos: {door: [20, 37], trip: [53, 61]}, glow: {lampe: [20, 49, 7]}, fam: [44, 84],
    fx: [{t: 'mote', x: 76, y: 48, w: 10, r: .6, c: '#ffb84a'}]},
  carriere: {to: 'ore', map: [17, 21], zone: {door: [8, 34, 18, 42], trip: [44, 54, 17, 22]}, pos: {door: [17.5, 33], trip: [52, 53]}, glow: {lampe: [17.5, 47, 7]}, fam: [41, 87],
    fx: [{t: 'steam', x: 89, y: 78, w: 7, r: .8}, {t: 'mote', x: 82, y: 52, w: 7, r: .5, c: '#8fe3ff'}, {t: 'mote', x: 62, y: 53, w: 4, r: .4, c: '#8fe3ff'}]},
  pres: {to: 'herb', map: [84, 96], zone: {door: [8, 30, 21, 46], trip: [41, 44, 19, 30]}, pos: {door: [19.5, 29], trip: [49, 43]}, glow: {lampe: [19.5, 44, 7]}, fam: [46, 86],
    fx: [{t: 'mote', x: 75, y: 60, w: 6, r: .8, c: '#8dffb0'}]}
};
const lieuDe = to => Object.keys(LIEUX).find(id => LIEUX[id].to === to) || '';
const lieuNom = id => T(...RuneliftV2.EXPE[LIEUX[id].to].n);
/* Même saison et même heure que la carte : « winter-night » ; l'été, le thème de la carte est « day » ou « night » tout court */
const lieuTh = () => { const p = Village.theme().split('-'); return p.length > 1 ? p : ['summer', p[0]]; };
function lieuArt(id) {
  const L = LIEUX[id], [se, h] = lieuTh(), s = `assets/village/lieux/${id}-${se}-${h}.webp`;
  const temps = se === 'winter' ? [{t: 'snow', x: 50, y: 0, w: 104, r: 9}] : se === 'autumn' ? [{t: 'leaf', x: 50, y: 0, w: 104, r: 1.1}] : h === 'night' ? [{t: 'mote', x: 50, y: 70, w: 80, r: 1.4, c: '#e6ff9a'}] : [];
  return {s: [s, s, s, s], ar: [16, 9], start: .42, zone: L.zone, pos: L.pos, glow: L.glow, fx: {dust: se === 'winter' ? 0 : 24, emit: [...L.fx, ...temps]}};
}
/* Le familier parti ici : dans la scène (toucher = sa fiche) et en portrait sur le repère de la carte */
const lieuFam = id => { try { const E = encTripSt(); return E.run && E.to === LIEUX[id].to && COMP[E.sp] ? {k: compOfSp(E.sp), back: E.back} : null; } catch (e) { return null; } };
function lieuScene(id) {
  const f = lieuFam(id), [x, y] = LIEUX[id].fam;
  return f ? `<button class="lifam${f.back ? ' back' : ''}" style="left:${x}%;top:${y}%" data-act="in-st" data-b="${id}" data-k="trip" aria-label="${esc(f.k.name)}"><img src="${f.k.img}" alt="" decoding="async" draggable="false"></button>` : '';
}
const lieuTodo = id => { const f = lieuFam(id); return f && f.back ? 1 : 0; };
const lieuPins = () => Object.keys(LIEUX).map(id => { const f = lieuFam(id), [x, y] = LIEUX[id].map;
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
  if (a === 'in-lv' && LIEUX[b.dataset.k]) { closeAll(); setRoot('village'); render(); Village.open(b.dataset.k); }
}
