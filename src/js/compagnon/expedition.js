/* ---------- Refuge : familier en soutien (niv. 3) et expédition (niv. 2). Règles : RuneliftV2.expe… et famSup (attributs.js) ; écrans dans l'onglet du Refuge (enclos.js) ---------- */
const encTrained = () => { const d = dkey(new Date()); return (S.history || []).some(h => h && dkey(h.date) === d); };
const encTripSt = () => RuneliftV2.expeState(S, dkey(new Date()), encTrained());
const encTripDot = () => { try { const E = encTripSt(); return !!compSt().act && (E.back || !E.why); } catch (e) { return false; } };
/* Soutien : une rangée de portraits, un seul choisi, jamais le familier actif */
function encSup() {
  const F = RuneliftV2.fx(S), c = compSt(), L = RuneliftV2.lvOf(S, 'refuge'), ks = Object.keys(c.own).filter(k => COMP[k] && k !== c.act), on = famSup();
  if (!F.sup) return L ? `<p class="enlock">${ic('lock', 14)} ${T('Refuge niveau 3 : un 2e familier t’aide au Donjon', 'Refuge level 3: a 2nd familiar helps you in the Dungeon')}</p>` : '';
  return `<div class="ensup"><div class="ensupt"><b>${ic('shield', 15)} ${T('En soutien', 'Support')}</b><small>${on ? T(`+${famPvSup()} PV à chaque Parade`, `+${famPvSup()} HP on every Parry`) : ks.length ? T('Choisis qui aide ton familier au Donjon', 'Pick who helps your familiar in the Dungeon') : T('Il te faut un 2e familier', 'You need a 2nd familiar')}</small></div>${ks.length ? `<div class="ensupl">${ks.map(k => { const o = compOfSp(k); return `<button class="${k === on ? 'on' : ''}" style="--cc:${o.col}" data-act="enc-sup" data-k="${k}" aria-pressed="${k === on}" aria-label="${esc(o.name)}"><img src="${o.img}" alt="" loading="lazy"></button>`; }).join('')}</div>` : ''}</div>`;
}
function encSupSet(k) { const c = compSt(); if (!c.own[k] || k === c.act) return; if (c.sup === k) delete c.sup; else c.sup = k; save(); RC = {}; try { haptic(12); } catch (e) {} Village.refresh(); }
/* Changer de familier actif : si c'était le soutien, les deux échangent leur place */
function encSwap(k) { const c = compSt(), old = c.act; if (!c.own[k] || old === k) return false; c.act = k; if (c.sup === k) c.sup = old; return true; }
/* Décor de l'expédition : le vrai Village du joueur, avec les images de la carte (même saison, même jour ou nuit, bâtiments à leur niveau).
   Avant le 25 déc. 2026, c'était l'image fixe de l'accueil, toujours en automne (remarque du propriétaire : « ne suit pas la saison »). */
function encVillage() {
  try {
    const th = Village.theme(), TH = Village.THEMES[th], box = id => { const [x, y, w, h] = Village.BOX[id]; return `left:${(x / 10.8).toFixed(3)}%;top:${(y / 19.2).toFixed(3)}%;width:${(w / 10.8).toFixed(3)}%;height:${(h / 19.2).toFixed(3)}%`; };
    const lys = Village.ORDER.map(id => { const L = Math.min(5, Village.lv(id) | 0); return L >= 1 ? `<img class="envy" src="${TH.layerPattern.replace('{id}', id).replace('{lvl}', L)}?v=2" style="z-index:${Village.MAN[id].z};${box(id)}" alt="" decoding="async" draggable="false">` : ''; }).join('');
    return `<i class="enbg envl" data-theme="${th}" aria-hidden="true"><i class="envm"><img class="envb" src="${TH.base}" alt="" decoding="async" draggable="false">${lys}</i></i>`;
  } catch (e) { return '<i class="enbg" aria-hidden="true"></i>'; } /* secours : l'ancienne image */
}
let encTripWho = '';
const encDur = ms => { const m = Math.ceil(ms / 6e4), h = Math.floor(m / 60); return h ? `${h} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };
function encTrip(H) {
  const E = encTripSt(), c = compSt(), own = Object.keys(c.own).filter(k => COMP[k]), X = RuneliftV2.EXPE, loot = (m, z = 15) => Object.entries(m).map(([k, n]) => `<span>+${n} ${resIcV(k, z)}</span>`).join('');
  if (!own.includes(encTripWho)) encTripWho = own.find(k => k !== c.act && k !== c.sup) || own.find(k => k !== c.act) || c.act;
  const k = compOfSp(E.run ? E.sp : encTripWho), img = COMP[k.sp] ? k.img : compOf().img;
  const scene = (cls, foot) => `<div class="ensc trip ${cls}" style="--cc:${k.col}">${encVillage()}<img class="entrav" src="${img}" alt="${esc(k.name)}">${foot}</div>`;
  if (E.back) return scene('back', `<div class="enname low"><h3>${T(`${esc(k.name)} est de retour!`, `${esc(k.name)} is back!`)}</h3></div>`) + `<div class="enloot">${loot(E.loot, 24)}</div><button class="btn primary block encta" data-act="enc-take">${ic('package', 17)} ${T('Prendre le butin', 'Take the loot')}</button>`;
  if (E.run) return scene('out', `<div class="enname low"><h3>${esc(T(...X[E.to].n))}</h3></div>`) + `<div class="enlv"><span class="enlvt"><b>${T(`${esc(k.name)} cherche du butin`, `${esc(k.name)} is looking for loot`)}</b><span class="enbar" role="progressbar" aria-valuenow="${Math.round(E.pct * 100)}"><i style="width:${Math.round(E.pct * 100)}%"></i></span><small>${T(`De retour dans ${encDur(E.left)}`, `Back in ${encDur(E.left)}`)}</small></span></div><div class="enloot dim">${loot(E.loot, 20)}</div><p class="enp">${T('Il t’aide quand même au Donjon pendant ce temps.', 'It still helps you in the Dungeon meanwhile.')}</p><button class="btn block" data-act="in-lv" data-k="${lieuDe(E.to)}">${ic('compass', 16)} ${T('Aller le voir', 'Go see it')}</button>`;
  const why = {lv: T('Refuge niveau 2 requis', 'Requires Refuge level 2'), train: T('Fais d’abord une séance ou un cardio aujourd’hui', 'Do a workout or cardio first today'), done: T('Expédition du jour terminée. Reviens après ta prochaine séance, demain ou plus tard.', 'Today’s expedition is done. Come back after your next workout, tomorrow or later.')}[E.why];
  return scene('', `<div class="enname low"><h3>${T('Envoyer en expédition', 'Send on an expedition')}</h3></div>`)
    + `<p class="enp">${T('Une fois par jour, après une séance ou un cardio. Il revient au bout de 4 heures.', 'Once a day, after a workout or cardio. It comes back after 4 hours.')}</p>${why ? `<p class="enlock">${ic(E.why === 'done' ? 'ccheck' : 'lock', 14)} ${why}</p>` : ''}
    ${own.length > 1 ? `<h4 class="enh">${T('Qui part?', 'Who goes?')}</h4><div class="ensupl who">${own.map(s => { const o = compOfSp(s); return `<button class="${s === encTripWho ? 'on' : ''}" style="--cc:${o.col}" data-act="enc-who" data-k="${s}" aria-pressed="${s === encTripWho}" aria-label="${esc(o.name)}"><img src="${o.img}" alt="" loading="lazy"></button>`; }).join('')}</div>` : ''}
    <h4 class="enh">${T('Où?', 'Where?')}</h4><div class="endest">${Object.entries(X).map(([to, o]) => `<button data-act="enc-go" data-k="${to}" ${E.why ? 'disabled' : ''}><i>${resIcV(to, 26)}</i><b>${esc(T(...o.n))}</b><span class="enpr">${loot(RuneliftV2.expeLoot(to, E.lvl))}</span></button>`).join('')}</div>
    ${E.lvl >= 2 && E.lvl < 4 ? `<p class="enlock">${ic('lock', 14)} ${T('Refuge niveau 4 : meilleur butin', 'Refuge level 4: better loot')}</p>` : ''}`;
}
/* ici = 1 : envoyé ou repris depuis le lieu lui-même (lieux.js), sans ouvrir le Refuge */
function encTripGo(to, ici) { if (!RuneliftV2.expeGo(S, to, encTripWho, dkey(new Date()), encTrained())) return; save(); try { haptic(20); sfx('open'); } catch (e) {} if (!ici) Village.refugeTab('trip'); }
function encTripTake(ici) {
  const r = RuneliftV2.expeTake(S); if (!r) return; for (const [k, n] of Object.entries(r.mats)) matGain(k, n); if (compSt().own[r.sp]) bondApply(compSt().own[r.sp], 2);
  save(); RC = {}; try { haptic([20, 30, 40]); confetti(60); sfx('win'); } catch (e) {} toast(`${matsTxt(r.mats)} · ${T('+2 cœurs d’amitié', '+2 friendship hearts')}`); if (ici) return; Village.refugeTab('trip'); Village.refresh();
}
/* Avis dans l'appli, une fois, quand il est revenu */
setTimeout(() => { try { if (GAME() && compOn() && encTripSt().back && !S.expe.n) { S.expe.n = 1; save(); notice(T(`${compOfSp(S.expe.sp).name} est de retour d’expédition au Refuge`, `${compOfSp(S.expe.sp).name} is back from its expedition at the Refuge`)); } } catch (e) {} }, 9000);
