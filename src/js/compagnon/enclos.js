/* ---------- Refuge : l'Enclos, le Couvoir et l'Autel en vraies scènes de jeu, la fiche du familier, et la caresse au doigt ----------
   Niveau et éveil : partagés (RuneliftV2.famSync). Amitié : propre à chaque familier (amiH, BOND), que du décor. */
const encPv = st => { let n = 2 + 2 * st; try { n = Math.round(n * (1 + attrB.fam())); } catch (e) {} return n; }; /* PV rendus par la Parade selon la forme de force (0 à 3) */
const encStage = () => [T('Bébé', 'Baby'), T('Jeune', 'Young'), T('Adulte', 'Adult'), T('Doré', 'Golden')];
/* 5 cœurs qui se remplissent : un par palier d'amitié, le suivant se remplit en partie */
function encHearts(sp, big) {
  const h = amiH(sp), lv = bondLv(h), nx = BOND[lv + 1], part = nx ? (h - BOND[lv][0]) / (nx[0] - BOND[lv][0]) : 1;
  return `<span class="enhs${big ? ' big' : ''}" role="img" aria-label="${esc(T(`Amitié : ${BOND[lv][1][0]}, ${h} cœurs`, `Friendship: ${BOND[lv][1][1]}, ${h} hearts`))}">${[0, 1, 2, 3].map(i => `<i style="--f:${Math.round((i < lv ? 1 : i === lv ? part : 0) * 100)}%"></i>`).join('')}</span>`;
}
function encScene(k, sc, o = {}) {
  const lv = amiLv(k.sp), motes = Array.from({length: 9}, (_, i) => `<i class="enm" style="left:${(i * 37 + 11) % 96}%;--d:${(5 + i * 1.3 % 4).toFixed(1)}s;--l:-${(i * 1.7).toFixed(1)}s"></i>`).join('');
  return `<div class="ensc ${sc}" style="--cc:${k.col}"><i class="enbg" aria-hidden="true"></i>${motes}${o.top || ''}
    <div class="enpet cpbig${lv >= 2 ? ' aura' : ''}${o.hop ? ' hop' : ''}" data-pet="${k.sp}" role="button" tabindex="0" aria-label="${esc(T(`Caresser ${k.name}`, `Pet ${k.name}`))}">${compArt(k)}</div>
    <q class="enq" aria-live="polite"></q>${o.foot || ''}</div>`;
}
const encTabs = on => `<div class="entabs" role="tablist">${[['familiars', 'paw', T('Enclos', 'Pen')], ['hatch', 'egg', T('Couvoir', 'Hatchery')], ['ritual', 'sparkles', T('Autel', 'Altar')], ['trip', 'compass', T('Expédition', 'Expedition')]].map(([k, i, n]) => `<button role="tab" aria-selected="${k === on}" class="${k === on ? 'on' : ''}" data-act="enc-tab" data-k="${k}">${ic(i, 17)}<span>${n}</span>${(k === 'ritual' && encReady()) || (k === 'trip' && encTripDot()) ? '<b class="endot"></b>' : ''}</button>`).join('')}</div>`;
const encReady = () => { try { const f = RuneliftV2.famOf(S); return !!(f && f.ready); } catch (e) { return false; } };
/* Niveau commun à tous les familiers */
function encLevel(btn = true) {
  const f = RuneliftV2.famOf(S); if (!f) return ''; const pct = f.need ? Math.round(100 * f.cur / f.need) : 100;
  const sub = f.ready ? (f.bank ? T(`Prêts pour l’éveil · ${f.bank} XP en réserve`, `Ready to awaken · ${f.bank} XP saved up`) : T('Prêts pour l’éveil', 'Ready to awaken')) : f.golden ? T('Niveau maximal', 'Max level') : T(`Encore ${f.need - f.cur} XP`, `${f.need - f.cur} XP to go`);
  return `<div class="enlv${f.ready ? ' rdy' : ''}"><span class="enlvn"><small>${T('NIV.', 'LV.')}</small><b>${f.lv}</b></span><span class="enlvt"><b>${T('Niveau de tous tes familiers', 'Level of all your familiars')}</b><span class="enbar" role="progressbar" aria-valuenow="${pct}"><i style="width:${pct}%"></i></span><small>${sub}</small></span>${f.ready && btn ? `<button class="btn sm primary" data-act="enc-tab" data-k="ritual">${T('Éveiller', 'Awaken')}</button>` : ''}</div>`;
}
function encPen(hop) {
  const c = compSt(), own = Object.keys(c.own).filter(k => COMP[k]), k = compOf(), miss = compList().filter(x => !c.own[x]);
  const top = `<div class="enname"><h3>${esc(k.name)}</h3>${encHearts(k.sp, 1)}</div>`;
  const foot = `<div class="enfoot"><span class="enhint">${ic('hand', 14)} ${T('Caresse-le avec ton doigt', 'Pet it with your finger')}</span><button class="btn sm" data-act="comp-info">${ic('book', 14)} ${T('Sa fiche', 'Its page')}</button></div>`;
  const tile = s => { const o = compOfSp(s), on = s === c.act; return `<button class="entl${on ? ' on' : ''}${o.st === 3 ? ' gold' : ''}" style="--cc:${o.col}" data-act="vl-fam" data-k="${s}" aria-pressed="${on}"><img src="${o.img}" alt="" loading="lazy"><b>${esc(o.name)}</b>${encHearts(s)}${on ? `<em>${T('Avec toi', 'With you')}</em>` : ''}</button>`; };
  const lock = s => `<button class="entl no" data-act="enc-tab" data-k="hatch" aria-label="${esc(T(`${COMP[s].s[0]}, pas encore trouvé`, `${COMP[s].s[1]}, not found yet`))}"><img src="${compPic(s, 0)}" alt="" loading="lazy"><b>${esc(T(COMP[s].s[0], COMP[s].s[1]))}</b></button>`;
  const sec = Object.keys(COMP).some(s => COMP[s].egg && !c.own[s]) ? `<div class="entl sec"><span>?</span><b>${T('Secret', 'Secret')}</b></div>` : '';
  return encScene(k, 'pen', {top, foot, hop}) + encLevel() + encSup()
    + `<h4 class="enh">${T('Ta bande', 'Your crew')}<small>${T('Change quand tu veux : ils partagent le même niveau', 'Switch anytime: they share the same level')}</small></h4><div class="engrid">${own.map(tile).join('')}${miss.map(lock).join('')}${sec}</div>`
    + `<p class="enpw">${ic('shield', 16)} <span>${esc(famPuits(k.sp))}</span></p>`;
}
/* Couvoir : H = prix et achats, donnés par village.js */
function encHatch(H) {
  const c = compSt(), dup = S.famDup && COMP[S.famDup] ? S.famDup : '', okM = H.afford(H.myst) && !dup;
  const nest = dup ? `<img class="enegg" src="${compEgg(dup)}" alt=""><div class="enname low"><h3>${T('Doublon', 'Duplicate')} : ${esc(T(COMP[dup].s[0], COMP[dup].s[1]))}</h3></div>` : `<img class="enegg" src="fam/oeuf.webp" alt=""><div class="enname low"><h3>${T('Œuf mystère', 'Mystery egg')}</h3></div>`;
  const act = dup ? `<p class="enp">${T('Tu l’as déjà. Échange-le contre de l’Or, ou contre de l’XP pour tous tes familiers.', 'You already have it. Trade it for Gold, or for XP for all your familiars.')}</p><div class="enrow"><button class="btn" data-act="vl-dupsell">+${H.dupGold} ${goldIc(14)}</button><button class="btn primary" data-act="vl-dupfeed">+${H.dupXp} XP</button></div>${gfOn() ? `<button class="btn block" style="margin-top:8px" data-act="vl-dupfood">${gfImg(gfOf(dup), 22)} ${esc(gfTxt([gfOf(dup), GF_DUP]))}</button>` : ''}`
    : `<p class="enp">${T(`Un familier au hasard parmi les ${compList().length}. Il peut être un doublon.`, `A random familiar among the ${compList().length}. It can be a duplicate.`)}</p><button class="btn block encta${okM ? ' primary' : ''}" data-act="vl-eggm" ${okM ? '' : 'disabled'}>${T('Ouvrir', 'Open')} · ${H.cost(H.myst)}</button>`;
  /* Boutique du jour (boutique.js) : quatre œufs par jour, un cadeau et un lot de nourriture */
  const F = bqSt(), RN = {c: ['Commun', 'Common', '#a9b5c7'], r: ['Rare', 'Rare', '#5db2ff'], e: ['Épique', 'Epic', '#c08bff'], l: ['Légendaire', 'Legendary', '#ffb84d']};
  const egg = (k, i) => { const p = bqPrice(k), sold = bqSold(i), ok = !sold && !dup && goldN() >= p, R = RN[bqRar(k)]; return `<button class="entl eg${ok ? '' : ' off'}${sold ? ' sold' : ''}" style="--cc:${R[2]}" data-act="vl-egg" data-k="${k}" ${ok ? '' : 'disabled'}><img src="${compEgg(k)}" alt="" loading="lazy"><b>${esc(T(COMP[k].s[0], COMP[k].s[1]))}</b><small class="enrar">${T(R[0], R[1])}</small><span class="enpr">${sold ? T('Pris', 'Taken') : `${p.toLocaleString(LOC())} ${goldIc(14)}`}</span></button>`; };
  const lot = gfOn() ? `<div class="enrow bq"><button class="btn${F.g ? '' : ' primary'}" data-act="vl-bqgift" ${F.g ? 'disabled' : ''}>${ic('gift', 17)} ${F.g ? T('Cadeau pris', 'Gift taken') : T('Cadeau du jour', 'Daily gift')}</button><button class="btn" data-act="vl-bqfood" ${F.fb || goldN() < F.f[2] ? 'disabled' : ''}>${gfImg(F.f[0], 22)} ${F.fb ? T('Pris', 'Taken') : `+${F.f[1]} · ${F.f[2]} ${goldIc(14)}`}</button></div>` : '';
  return `<div class="ensc nest"><i class="enbg" aria-hidden="true"></i>${nest}</div>${act}<h4 class="enh">${T('Boutique du jour', 'Daily shop')}<small>${F.e.length ? T(`Tu sais qui va éclore. Nouveaux œufs dans ${bqLeft()}.`, `You know who will hatch. New eggs in ${bqLeft()}.`) : T('Tu as déjà tous les familiers.', 'You already have every familiar.')}</small></h4>${F.e.length ? `<div class="engrid eggs bq">${F.e.map(egg).join('')}</div>` : ''}${lot}`;
}
/* Autel : toute la bande s'éveille ensemble */
function encAltar(H) {
  const E = RuneliftV2.evolveCheck(S), f = E.f, k = compOf(), cost = E.cost, ok = E.ready && cost && H.afford(cost), N = encStage(), nxt = Math.min(2, f.ev + 1);
  const duo = cost ? `<div class="enduo"><img src="${k.img}" alt="${esc(k.name)}"><i>${ic('chevr', 26)}</i><img class="nx${E.ready ? ' lit' : ''}" src="${compPic(k.sp, nxt)}" alt="${esc(T(`Prochaine forme : ${N[nxt]}`, `Next form: ${N[nxt]}`))}"></div>` : `<div class="enduo one"><img src="${k.img}" alt="${esc(k.name)}"></div>`;
  const med = cost ? `<div class="enmed">${Object.entries(cost).map(([m, n]) => { const h = H.have(m); return `<span class="${h >= n ? 'ok' : 'ko'}"><i>${m === 'gold' ? goldIc(24) : resIcV(m, 24)}</i><b>${h.toLocaleString(LOC())} / ${n}</b><small>${m === 'gold' ? T('Or', 'Gold') : esc(H.resName(m))}</small></span>`; }).join('')}</div>` : '';
  const cta = cost ? `<button class="btn block encta${ok ? ' primary' : ''}" data-act="vl-evo" data-k="${k.sp}" ${ok ? '' : 'disabled'}>${ic('sparkles', 17)} ${E.ready ? T('Éveiller toute la bande', 'Awaken the whole crew') : T(`Rituel au niveau ${f.cap}`, `Ritual at level ${f.cap}`)}</button>` : `<p class="enp">${f.golden ? T('Tes familiers sont au sommet de leur force.', 'Your familiars are at the peak of their strength.') : T('Plus de rituel à faire : monte jusqu’au niveau 30.', 'No more rituals: climb to level 30.')}</p>`;
  const st = RuneliftV2.famStageOf(f), rows = [[1, T('Parade', 'Parry')], [10, T('+5 Or après ta 1re séance du jour', '+5 Gold after your 1st workout of the day')], [20, T('Trouve plus souvent des potions', 'Finds potions more often')], [30, T('Cadeau doublé : +10 Or', 'Double gift: +10 Gold')]];
  return `<div class="ensc altar" style="--cc:${k.col}"><i class="enbg" aria-hidden="true"></i><i class="enrune${E.ready ? ' lit' : ''}" aria-hidden="true"></i>${duo}</div>${encLevel(false)}${med}${cta}
    <h4 class="enh">${T('Ce que chaque éveil apporte', 'What each awakening brings')}<small>${T('Tous tes familiers grandissent ensemble', 'All your familiars grow together')}</small></h4><ol class="enway">${rows.map(([l, d], i) => `<li class="${i < st ? 'ok' : i === st ? 'on' : ''}"><b>${l}</b><span><strong>${[N[0], N[1], N[2], T('Force maximale', 'Full strength')][i]}</strong><small>${T(`Parade : +${encPv(i)} PV`, `Parry: +${encPv(i)} HP`)}${i ? ` · ${d}` : ''}</small></span></li>`).join('')}</ol>`;
}
const resIcV = (m, n) => { try { return Village.resIc(m, n); } catch (e) { return ''; } };
/* Panneau entier (village.js, station du Refuge). H = {myst, dupGold, dupXp, cost, afford, have, resName} */
let encHop = 0;
function encView(tab, H) {
  const c = compSt();
  if (!c.act) { const k = compOf(); return `<div class="enx"><div class="ensc nest"><i class="enbg" aria-hidden="true"></i><img class="enegg" src="${k.img}" alt=""><div class="enname low"><h3>${esc(k.name)}</h3></div></div><p class="enp">${esc(compMoodTxt(k))} ${k.ready ? '' : T(`Il éclot au niveau ${HATCH_LV}.`, `It hatches at level ${HATCH_LV}.`)}</p>${compReady(k.L) ? `<button class="btn primary block encta" data-act="comp-choose">${T('Choisir mon familier', 'Choose my familiar')}</button>` : ''}</div>`; }
  try { FamVoice.warm(); } catch (e) {}
  const hop = encHop; encHop = 0;
  const wait = compReady(compOf().L) ? `<button class="btn primary block encta" data-act="comp-choose">${T('Un œuf t’attend : choisis ton familier', 'An egg is waiting: choose your familiar')}</button>` : '';
  return `<div class="enx">${encTabs(tab)}${wait}${tab === 'hatch' ? encHatch(H) : tab === 'ritual' ? encAltar(H) : tab === 'trip' ? encTrip(H) : encPen(hop)}</div>`;
}
/* Fiche du familier : la même scène en grand, son amitié et ses formes */
function compInfo() {
  const k = compOf();
  if (k.st < 0) { if (k.ready) compChoose(); else modal(`<h2>${esc(k.name)}</h2><div class="cpbig" style="--cc:${k.col}">${compArt(k)}</div><p class="muted" style="text-align:center">${esc(compMoodTxt(k))}</p><p class="small muted">${T(`Ton œuf éclot au niveau ${HATCH_LV}. Tu choisiras alors ton familier parmi toutes les créatures.`, `Your egg hatches at level ${HATCH_LV}. You will then choose your familiar among all the creatures.`)}</p><button class="btn block" data-act="close">${T('Fermer', 'Close')}</button>`); return; }
  bondRest(); try { FamVoice.warm(); } catch (e) {}
  const D = COMP[k.sp], mood = {happy: T('Content', 'Happy'), sleep: T('Au repos', 'Resting'), idle: T('Impatient', 'Eager'), sad: T('Triste', 'Sad')}[k.mood], F = (() => { try { return FamVoice.fiche(k.sp); } catch (e) { return null; } })();
  modal(`<div class="cpfscroll enx" style="--cc:${k.col}"><button class="btn sm cpfclose" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 19)}</button>
    ${encScene(k, 'pen tall', {foot: `<span class="enhint mid">${ic('hand', 14)} ${T('Caresse-le avec ton doigt', 'Pet it with your finger')}</span>`})}
    <div class="enplate"><h2 class="cpfname">${esc(k.name)}</h2><button class="enren" data-act="comp-ren" data-k="${k.sp}" aria-label="${T('Changer son nom', 'Change its name')}">${ic('pencil', 16)}</button><p class="cpfkind">${esc(T(...D.s))} · ${T('niveau', 'level')} ${(RuneliftV2.famOf(S, k.sp) || {lv: 1}).lv}</p></div>
    <div class="cpfbody">${F ? `<div class="enlore"><p class="cpftrait">${esc(T(...F.trait))}</p><span class="cpfmood" title="${esc(compMoodTxt(k))}">${mood}</span>${loreBtn('lore-f', k.sp, T('Lire sa légende', 'Read its legend'))}</div>` : ''}
    ${encBond(k)}${encForms(k, D)}<p class="enpw">${ic('shield', 16)} <span>${esc(famPuits(k.sp))}</span></p></div></div>
    <footer class="cpfactions"><button class="btn primary block" data-act="comp-pet">${ic('heart', 18)} ${T('Caresser', 'Pet it')}</button></footer>`, {id: 'cpinfo', onclose: () => { const b = document.querySelector('#vlst [data-vlin="refuge"]'); if (b && b.dataset.st === 'familiars') Village.refugeTab('familiars'); }});
}
function encBond(k) {
  const h = k.h, lv = bondLv(h), nx = BOND[lv + 1], pct = nx ? Math.round(100 * (h - BOND[lv][0]) / (nx[0] - BOND[lv][0])) : 100, got = bondDay().g || {}, today = bondDay().n;
  const petd = (compSt().own[k.sp] || {}).pt === dkey(new Date());
  const src = [...Object.entries(BOND_SRC).map(([key, [n, lim, nm]]) => [key, n, (got[key] || 0) >= lim, T(...nm)]), ['pet', 2, petd, T('1re caresse', '1st pet')]];
  return `<section class="enbond"><div class="cpfhead"><h3>${T('Votre amitié', 'Your friendship')}</h3><b>${esc(T(...BOND[lv][1]))}</b></div>
    <div class="enbar big" role="progressbar" aria-label="${esc(T('Amitié', 'Friendship'))}" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div><p class="cpfnext">${nx ? T(`${h} cœurs · encore ${nx[0] - h} pour devenir ${nx[1][0]}`, `${h} hearts · ${nx[0] - h} more to become ${nx[1][1]}`) : T(`${h} cœurs · amitié complète`, `${h} hearts · full friendship`)}</p>
    <ul class="enun">${BOND.slice(1).map((b, i) => `<li class="${lv > i ? 'ok' : ''}">${ic(lv > i ? 'heart' : 'lock', 15)}<span><b>${esc(T(...b[1]))}</b><small>${esc(T(...b[2]))}</small></span><em>${b[0]}</em></li>`).join('')}</ul>
    <div class="cpfhead"><h3>${T('Cœurs du jour', 'Daily hearts')}</h3><span class="cpfbadge">${today} / ${BOND_DAY} ${ic('heart', 12)}</span></div><div class="cpsrc2">${src.map(([key, n, done, nm]) => `<span class="${done ? 'on' : ''}" data-heart-source="${key}">${ic(done ? 'ccheck' : 'heart', 13)} ${nm} <b>+${n}</b></span>`).join('')}</div></section>`;
}
function encForms(k, D) {
  const mx = Math.max(k.st, famFormMax(k.sp)), free = famFormLibre(k.sp) && !!compSt().own[k.sp];
  return `<section class="enforms"><div class="cpfhead"><h3>${T('Ses formes', 'Its forms')}</h3></div><p class="cpfnext">${free ? T('Choisis celle que tu préfères. Sa force ne change pas.', 'Pick the one you like best. Its strength stays the same.') : T('Au niveau 30, tu pourras choisir sa forme, même bébé.', 'At level 30, you will be able to pick its form, even baby.')}</p><ol class="cpfstages">${[['1', 0], ['10', 1], ['20', 2], ['or', 3]].map(([l, i]) => { const un = i <= mx, cu = i === k.st, nm = i === 3 ? T('Doré', 'Golden') : T(...D.n[i]), art = `<img src="${compPic(k.sp, i)}" alt="${esc(un ? nm : T('Forme à découvrir', 'Form to discover'))}"${i === 3 && un ? ' class="gold"' : ''}>`;
    return `<li data-lv="${l}" class="${cu ? 'current' : ''}${un ? '' : ' off'}"${cu ? ' aria-current="step"' : ''}>${free && un ? `<button class="cpfstageart" data-act="enc-form" data-k="${k.sp}" data-i="${i}" aria-pressed="${cu}">${art}</button>` : `<span class="cpfstageart">${art}</span>`}<b class="cpfstagepoints">${free && un ? [T('Bébé', 'Baby'), T('Jeune', 'Young'), T('Adulte', 'Adult'), T('Doré', 'Golden')][i] : i === 3 ? `${ic('heart', 11)} 250` : `${T('niv.', 'lv.')} ${l}`}</b></li>`; }).join('')}</ol></section>`;
}
/* Changer de forme dans la fiche ouverte : la scène et les noms suivent, sans refermer */
function encFormPick(sp, i) {
  if (!famFormSet(sp, i)) return; RC = {}; const m = document.querySelector('#cpinfo'), k = compOfSp(sp); try { haptic(15); sfx('pop'); } catch (e) {} render(); if (!m) return;
  const z = m.querySelector('[data-pet]'), t = document.createElement('div'); t.innerHTML = compArt({...k, mood: 'happy'}); z.querySelector('.cpw').replaceWith(t.firstElementChild); z.classList.remove('hop'); void z.offsetWidth; z.classList.add('joy'); setTimeout(() => z.classList.remove('joy'), 1000);
  m.querySelector('.cpfname').textContent = k.name; const f = m.querySelector('.enforms'); f.outerHTML = encForms(k, COMP[sp]); m.querySelector('.cpfscroll').scrollTo({top: 0, behavior: 'smooth'});
}
/* ---------- Caresse au doigt : il se réveille, ferme les yeux, penche vers le doigt ; cœurs, vibration, phrase ; petit bond quand on arrête ---------- */
let petS = null, petSay = 0;
const petCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function petHeart(z, x, y) {
  if (z.querySelectorAll('.enfh').length > 10) return; const e = document.createElement('i'); e.className = 'enfh'; e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.setProperty('--x', Math.round(Math.random() * 60 - 30) + 'px'); e.style.setProperty('--s', (.7 + Math.random() * .7).toFixed(2)); z.appendChild(e); setTimeout(() => e.remove(), 1300);
}
function petWake(z) {
  const sp = z.dataset.pet; let w = z.querySelector('.cpw');
  if (!w || w.classList.contains('m-happy') && !w.classList.contains('slp')) return w; const k = compOfSp(sp), t = document.createElement('div'); t.innerHTML = compArt({...k, mood: 'happy'}); w.replaceWith(t.firstElementChild); return z.querySelector('.cpw');
}
function petEyes(z, shut) {
  const p = z.querySelector('rl-pup'); if (p && p.caress) { p.caress(shut); if (p._gl) return; }
  const im = z.querySelector('.cpw img'); if (!im) return; const o = im.dataset.o || (im.dataset.o = im.getAttribute('src')); im.onerror = () => { im.onerror = null; im.src = o; }; im.src = shut ? o.replace(/(-\d)\.webp/, '$1c.webp') : o;
}
function petStart(z, x, y) {
  if (petS) petEnd(); petWake(z); petEyes(z, true); clearTimeout(z._pj); z.classList.remove('joy', 'flip', 'hop'); z.classList.add('petting'); petS = {z, x, y, d: 0, n: 0, t: performance.now(), on: false}; petMove(x, y);
}
function petMove(x, y) {
  const p = petS; if (!p) return; const r = p.z.getBoundingClientRect(); p.z.style.setProperty('--px', Math.max(-1, Math.min(1, (x - r.left) / r.width * 2 - 1)).toFixed(2)); p.z.style.setProperty('--py', Math.max(0, Math.min(1, (y - r.top) / r.height)).toFixed(2));
  p.d += Math.hypot(x - p.x, y - p.y); p.x = x; p.y = y;
  if (p.d > 34 && performance.now() - p.t > 110) { p.d = 0; p.t = performance.now(); p.n++; petHeart(p.z, x - r.left, y - r.top); try { haptic(8); } catch (e) {} if (p.n >= 3 && !p.on) { p.on = true; petGive(p.z); } }
}
function petGive(z) {
  const sp = z.dataset.pet, r = compCaress(sp), k = compOfSp(sp);
  if (r.add) { z.closest('.enx').querySelectorAll('.enhs.big').forEach(e => { e.outerHTML = encHearts(sp, 1); }); const pl = document.createElement('b'); pl.className = 'enplus'; pl.textContent = '+' + r.add; z.appendChild(pl); setTimeout(() => pl.remove(), 1500); }
  if (r.up) setTimeout(() => { try { confetti(70); haptic([30, 40, 80]); toast(T(`${k.name} : ${BOND[r.up][1][0]}! ${BOND[r.up][2][0]}`, `${k.name}: ${BOND[r.up][1][1]}! ${BOND[r.up][2][1]}`)); } catch (e) {} }, 900);
  const q = z.parentElement.querySelector('.enq'); if (!q || Date.now() - petSay < 3500) return; petSay = Date.now();
  const ln = () => { try { return (amiLv(sp) >= 1 && Math.random() < .45 && FamVoice.line('pet_ami', {}, k)) || FamVoice.line('pet', {}, k); } catch (e) { return null; } };
  const say = L => { if (!L || !q.isConnected) return; q.classList.add('on'); clearTimeout(q._t); const tx = T(L[0], L[1]); FamVoice.typeIn(q, tx, sp).then(() => { q._t = setTimeout(() => q.classList.remove('on'), 2200 + tx.length * 25); }); };
  const L = ln(); if (L) say(L); else setTimeout(() => say(ln()), 700); /* fichier de phrases pas encore arrivé */
}
function petEnd() {
  const p = petS; if (!p) return; petS = null; const z = p.z; z.classList.remove('petting'); setTimeout(() => { if (!petS || petS.z !== z) petEyes(z, false); }, 260);
  if (!p.on) return; const sp = z.dataset.pet;
  if (COMP[sp].joy && famForm(sp) >= 2 && amiLv(sp) >= 3) { /* pose joyeuse dessinée (Globelin adulte) */
    const im = document.createElement('img'); im.className = 'enpose'; im.alt = ''; im.onload = () => { z.classList.add('posed', 'joy'); z.appendChild(im); setTimeout(() => { im.remove(); z.classList.remove('posed', 'joy'); }, 1900); }; im.src = `fam/${COMP[sp].p}-joie.webp`; return; }
  const flip = amiLv(z.dataset.pet) >= 3 && !petCalm(); z.classList.add(flip ? 'flip' : 'joy'); z._pj = setTimeout(() => z.classList.remove('joy', 'flip'), 1000);
}
/* Sans glisser (bouton, clavier, simple toucher) : la caresse se fait toute seule */
function petAuto(z) {
  const r = z.getBoundingClientRect(); let i = 0; petStart(z, r.left + r.width * .3, r.top + r.height * .4); const me = petS;
  const t = setInterval(() => { if (petS !== me || !z.isConnected) { clearInterval(t); return; } i++; petMove(r.left + r.width * (.5 + .22 * Math.sin(i * .9)), r.top + r.height * (.38 + .05 * Math.cos(i))); if (i > 9) { clearInterval(t); petEnd(); } }, 130);
}
const petZone = e => e.target && e.target.closest && e.target.closest('[data-pet]');
document.addEventListener('pointerdown', e => { const z = petZone(e); if (!z || e.button > 0 || e.isPrimary === false) return; petStart(z, e.clientX, e.clientY); petS.tap = [e.clientX, e.clientY, Date.now()]; });
document.addEventListener('pointermove', e => { if (petS && petS.tap && e.isPrimary !== false) petMove(e.clientX, e.clientY); });
['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, e => { const p = petS; if (!p || !p.tap || e.isPrimary === false) return; const tap = n === 'pointerup' && !p.on && Date.now() - p.tap[2] < 350 && Math.hypot(e.clientX - p.tap[0], e.clientY - p.tap[1]) < 12; petEnd(); if (tap) petAuto(p.z); }));
document.addEventListener('keydown', e => { const z = petZone(e); if (z && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); petAuto(z); } });
