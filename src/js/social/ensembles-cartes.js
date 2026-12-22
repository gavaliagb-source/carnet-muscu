/* ===================== Guilde+ : ensembles, carte de héros, déblocages, semaine à thème, boss dessinés, bestiaire, carte du donjon, vraies guildes ===================== */

/* ----- Ensembles : 3 pièces d'une même famille équipées = bonus visuel (carte, profil, chez tes amis) ----- */
const SETS = [
  {id: 'liche', n: ['Liche', 'Lich'], c: '#4ade80', p: [['frame', 'liche'], ['theme', 'jade'], ['emblem', 'liche']]},
  {id: 'dragon', n: ['Dragon', 'Dragon'], c: '#f87171', p: [['frame', 'drake'], ['banner', 'dragon'], ['fx', 'dragon'], ['cele', 'dfire'], ['emblem', 'dragon']]},
  {id: 'kraken', n: ['Kraken', 'Kraken'], c: '#22d3ee', p: [['frame', 'tide'], ['theme', 'abyssal'], ['banner', 'abyss']]},
  {id: 'mimic', n: ['Trésor du Mimique', 'Mimic\'s treasure'], c: '#c084fc', p: [['frame', 'tresor|mimic'], ['banner', 'tresor|mimic'], ['emblem', 'mimic'], ['cele', 'gems']]},
  {id: 'gm', n: ['Grand Maître', 'Grandmaster'], c: '#ffd54a', p: [['theme', 'gm'], ['frame', 'gm'], ['fx', 'gm'], ['cele', 'gm'], ['banner', 'pantheon'], ['emblem', 'gm']]},
  {id: 'prestige', n: ['Prestige', 'Prestige'], c: '#ffe680', p: [['frame', 'prestige|ascend'], ['fx', 'starfall'], ['emblem', 'pstar'], ['banner', 'ascension']]},
  {id: 'guilde', n: ['Héraut de guilde', 'Guild herald'], c: '#e8b04b', p: [['frame', 'guilde|gcrown'], ['theme', 'heraut'], ['emblem', 'gsh'], ['banner', 'gwar']]}];
const SETC = Object.fromEntries(SETS.map(s => [s.id, s]));
function setPieces(s) {
  return s.p.map(([k, ids]) => {
    const L = rwList(k), xs = ids.split('|').map(id => L.find(y => y.id === id)).filter(Boolean), own = xs.filter(x => cosReq(x.r).ok);
    return {k, xs, own, on: own.some(x => rwOn(k, x)), x: own[0] || xs[0]};
  }).filter(p => p.xs.length);
}
function mySet() {
  if (!GAME()) return null; if (RC.mset !== undefined) return RC.mset;
  let best = null; SETS.forEach(s => { const P = setPieces(s), n = P.filter(p => p.on).length; if (n >= 3 && (!best || n > best.cnt)) best = {...s, cnt: n, tot: P.length}; });
  return (RC.mset = best);
}
function eqItem(k, id) {
  if (k === 'title') S.settings.title = id;
  else if (k === 'frame') S.settings.frame = id;
  else if (k === 'theme') { const t = REWARD_THEMES.find(x => x.id === id); if (t) { S.settings.theme = 'noir'; S.settings.accent = t.acc; S.settings.bg = t.bg; applyTheme(); } }
  else { S.settings.cos = S.settings.cos || {}; S.settings.cos[k] = id; }
}
function setsBody() {
  const cur = mySet();
  return `<p class="small muted" style="margin:8px 0">${T('Équipe au moins 3 pièces d\'un même ensemble : ta carte de héros prend sa couleur, ton nom brille sur ton profil et tes amis voient l\'ensemble.', 'Equip at least 3 pieces of the same set: your hero card takes its color, your name glows on your profile and your friends see the set.')}</p>` + SETS.map(s => {
    const P = setPieces(s); if (!P.length) return ''; const own = P.filter(p => p.own.length).length, on = P.filter(p => p.on).length, act = cur && cur.id === s.id;
    return `<div class="setcard${act ? ' on' : ''}" style="--sc:${s.c}"><div class="row between"><b style="color:${s.c}">${esc(T(s.n[0], s.n[1]))}</b><span class="small">${act ? `<b class="setact">${T('ACTIF', 'ACTIVE')}</b>` : `${on} / 3 ${T('équipées', 'equipped')}`}</span></div>
      <div class="setpcs">${P.map(p => `<button class="setpc${p.own.length ? '' : ' locked'}${p.on ? ' on' : ''}" data-act="cos-prev" data-kind="${p.k}" data-id="${esc(p.x.id)}"><span class="armprev">${p.x.secret && !p.own.length ? '<span class="armmyst">?</span>' : rwPrev(p.k, p.x)}</span><small>${p.x.secret && !p.own.length ? '???' : esc(T(p.x.n[0], p.x.n[1]))}</small></button>`).join('')}</div>
      <div class="row between small" style="margin-top:8px;align-items:center"><span class="muted">${own} / ${P.length} ${T('pièces obtenues', 'pieces owned')}</span>${own >= 3 && !act ? `<button class="btn sm primary" data-act="set-eq" data-id="${s.id}">${T('Équiper l\'ensemble', 'Equip the set')}</button>` : ''}</div></div>`;
  }).join('');
}
function setEquip(id) {
  const s = SETC[id]; if (!s) return; let n = 0;
  setPieces(s).forEach(p => { if (p.own.length) { eqItem(p.k, p.own[p.own.length - 1].id); n++; } });
  save(); RC = {}; DV++; armRefresh(); if (frOn()) frQueue(false);
  toast(T(`Ensemble ${s.n[0]} équipé (${n} pièces)`, `${s.n[1]} set equipped (${n} pieces)`));
}

/* ----- Carte de héros façon carte à collectionner (reflet holographique pour Légendaire et Mythique) ----- */
function heroCard(big) {
  if (!GAME() || !S.history.length) return '';
  const hu = hunter(), st = mySet(), bn = myCos('banner'), nm = (S.settings.name || '').trim() || T('Moi', 'Me'), tt = myTitle();
  /* La carte brille grâce à un exploit : un ensemble complet équipé (brillante), le Prestige ou l'ensemble Grand Maître (mythique) */
  const bx = bn && COS.banner.find(y => y.id === bn), br = bx ? (bx.rar ?? (bx.r && bx.r.l ? rarOf(bx.r) : 2)) : 0; // une bannière légendaire ou mythique fait aussi briller la carte
  const tier = hu.p > 0 || (st && st.id === 'gm') || br >= 4 ? 2 : st || br >= 3 ? 1 : 0, R = tier === 2 ? RAR[4] : tier ? RAR[3] : [T('', ''), '', hu.col];
  const av = S.settings.avatar ? `<img class="frav hcav${rkFrame(hu.rk, myFrame())}" src="${S.settings.avatar}" alt="">` : `<span class="frav hcav${rkFrame(hu.rk, myFrame())}">${esc((nm[0] || 'M').toUpperCase())}</span>`;
  const foil = tier ? ' foil' + (tier === 2 ? ' myth' : '') : '';
  return `<div class="hcwrap${big ? ' big' : ''}"><div class="hcard${foil}${st ? ' hset' : ''}" style="--rr:${R[2]};--sc:${st ? st.c : R[2]}"${big ? '' : ' data-act="hero-big" role="button"'}>
    <div class="hcbn${bn ? bannerCls(bn) : ' hcbn0'}"></div><div class="hcshade"></div>
    <div class="hctop"><span class="hcrk" style="--rc:${hu.col}">${esc(HRK_N[hu.rk] || hu.rk)}</span><span class="hclv">${T('Niv.', 'Lv.')} ${hu.lvl}</span>${hu.p ? `<span class="hclv">${T('Palier', 'Tier')} ${hu.p}</span>` : ''}${tier ? `<span class="hcrar">${tier === 2 ? T('Carte mythique', 'Mythic card') : T('Carte brillante', 'Shining card')}</span>` : ''}</div>
    <div class="hcmid">${av}<div class="hcid"><b class="hcname">${esc(nm)} ${emblemOf(myCos('emblem'))}</b><span class="hctitle">${esc(hu.title)}${tt ? ` · « ${esc(tt)} »` : ''}</span><span class="hccls">${clsCur() ? esc(pclName(clsCur())) : ''}</span></div></div>
    ${st ? `<div class="hcset">${T('Ensemble', 'Set')} · ${esc(T(st.n[0], st.n[1]))}</div>` : ''}
    <i class="hcfoil"></i><i class="hcglare"></i></div>
    ${big ? `<p class="small muted" style="text-align:center;margin:12px 0 0">${tier ? T('Penche ton téléphone pour la faire briller.', 'Tilt your phone to make it shine.') + ' ' : ''}${T('Ta carte brille avec une bannière légendaire ou un ensemble complet (3 pièces). Elle devient mythique avec une bannière mythique ou avec l\'ensemble Grand Maître.', 'Your card shines with a legendary banner or a full set (3 pieces). It turns mythic with a mythic banner or with the Grandmaster set.')}</p>` : !tier ? `<p class="small muted hchint" style="margin:6px 0 0">${T('Équipe un ensemble complet pour faire briller ta carte.', 'Equip a full set to make your card shine.')}</p>` : ''}</div>`;
}
function hcTilt(c, x, y) {
  x = Math.max(0, Math.min(1, x)); y = Math.max(0, Math.min(1, y));
  c.style.setProperty('--mx', x.toFixed(3)); c.style.setProperty('--my', y.toFixed(3));
  c.style.transform = `perspective(800px) rotateY(${((x - .5) * 18).toFixed(1)}deg) rotateX(${((.5 - y) * 18).toFixed(1)}deg)`;
}
document.addEventListener('click', e => { const c = e.target && e.target.closest && e.target.closest('.clsnag[data-dn]'); if (!c) return; const k = c.dataset.dn, D = S.dnSeen = S.dnSeen || {}; D[k] = 1; const td = dkey(new Date()); Object.keys(D).forEach(x => { if (!x.startsWith(td)) delete D[x]; }); saveLocal(); c.classList.add('seen'); }, true); // « À faire maintenant » : une fois vu, la carte devient discrète
document.addEventListener('error', e => { // image de l'appli qui n'a pas chargé (réseau qui coupe) : on réessaie 2 fois
  const im = e.target; if (!im || im.tagName !== 'IMG' || !im.src || im.src.startsWith('data:') || im.hasAttribute('onerror') || !im.isConnected) return; let u; try { u = new URL(im.src); } catch (er) { return; } if (u.origin !== location.origin) return;
  const n = +(im.dataset.rt || 0); if (n >= 2) return; im.dataset.rt = n + 1; setTimeout(() => { u.searchParams.set('r', Date.now()); im.src = u.href; }, 1200 * (n + 1)); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'gcinp') { e.preventDefault(); gcSend(); } });
document.addEventListener('pointermove', e => { const c = e.target && e.target.closest && e.target.closest('.hcwrap.big .hcard'); if (!c) return; const r = c.getBoundingClientRect(); hcTilt(c, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }, {passive: true});
document.addEventListener('pointerout', e => { const c = e.target && e.target.closest && e.target.closest('.hcwrap.big .hcard'); if (c && !c.contains(e.relatedTarget)) { c.style.transform = ''; c.style.removeProperty('--mx'); c.style.removeProperty('--my'); } }, {passive: true});
let hcOri = null;
function heroBig() {
  const on = ev => { const c = document.querySelector('.modal .hcwrap.big .hcard') || document.querySelector('#app .hcwrap.big .hcard'); if (!c || ev.gamma == null) return; hcTilt(c, .5 + ev.gamma / 50, .5 + ((ev.beta || 45) - 45) / 50); };
  const start = () => { if (hcOri) window.removeEventListener('deviceorientation', hcOri); hcOri = on; window.addEventListener('deviceorientation', hcOri); };
  try { if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().then(r => { if (r === 'granted') start(); }, () => {}); else start(); } catch (e) {}
  modal(`<div class="row between"><b>${T('Ma carte de héros', 'My hero card')}</b><button class="btn sm" data-act="close">✕</button></div>${heroCard(true)}`, {onclose: () => { if (hcOri) window.removeEventListener('deviceorientation', hcOri); hcOri = null; }});
}

/* ----- Déblocage : la carte se retourne avec un éclat de la couleur de sa rareté ----- */
let rvQ = [], rvT = 0;
function revealCheck() {
  if (!GAME() || !S.history.length || Date.now() - rvT < 4000) return; rvT = Date.now();
    const ok = []; RW_KINDS.forEach(k => rwList(k).forEach(x => { if (x.id && cosReq(x.r).ok) ok.push([k, x]); }));
  let rv = S.settings.cosRev;
  if (!rv) { rv = {}; ok.forEach(([k, x]) => { rv[k + ':' + x.id] = 1; }); S.settings.cosRev = rv; saveLocal(); return; }
  const nw = ok.filter(([k, x]) => !rv[k + ':' + x.id]); if (!nw.length) return revealNext();
  nw.forEach(([k, x]) => { rv[k + ':' + x.id] = 1; });
  nw.forEach(([k, x]) => notifAdd({type: 'reward', key: `rw:${k}:${x.id}`, name: T(...x.n), txt: rewardReason(x)}));
  saveLocal();
  rvQ = rvQ.concat(nw.sort((a, b) => (b[1].rar || 0) - (a[1].rar || 0)).slice(0, 6));
  setTimeout(revealNext, 700);
}
function rewardReason(x) {
  if (x.r.se) return T('Secret découvert.', 'Secret discovered.');
  if (x.r.fr) return T(`Débloqué dans les récompenses de coffre : ${chPrice(x.r)} Or.`, `Unlocked in chest rewards: ${chPrice(x.r)} Gold.`);
  const reason = cosReq(x.r).why;
  return T(`Débloqué grâce à : ${reason}`, `Unlocked for: ${reason}`);
}
function revealNext() {
  if (!rvQ.length || modals.length || S.active || document.hidden) return;
  const [k, x] = rvQ.shift(), R = RAR[x.rar || 0], more = rvQ.length;
  const kn = {title: T('Titre', 'Title'), frame: T('Cadre', 'Frame'), fx: T('Aura', 'Aura'), cele: T('Victoire', 'Victory'), banner: T('Bannière', 'Banner'), emblem: T('Emblème', 'Emblem'), theme: T('Thème', 'Theme')}[k];
  try { haptic([30, 60, 140]); } catch (e) {}
  modal(`<div class="rvl r${x.rar || 0}" style="--rr:${R[2]}"><div class="sysh" style="color:${R[2]}">[ ${T('NOUVELLE RÉCOMPENSE', 'NEW REWARD')} ]</div>
    <div class="rvstage"><i class="rvrays"></i><i class="rvburst"></i><div class="rvcard"><div class="rvface rvback"><span>?</span></div><div class="rvface rvfront"><div class="rvprev">${rwPrev(k, x, true)}</div><b>${esc(T(x.n[0], x.n[1]))}</b><small>${kn} · ${T(R[0], R[1])}</small></div></div></div>
    <p class="muted small center" style="margin:12px 0 0">${esc(rewardReason(x))}</p>
    <div class="row" style="gap:8px;margin-top:16px"><button class="btn" style="flex:1" data-act="close">${more ? T('Suivant', 'Next') + ` (${more})` : T('Fermer', 'Close')}</button><button class="btn primary" style="flex:1" data-act="rv-eq" data-k="${k}" data-id="${esc(x.id)}">${T('Équiper', 'Equip')}</button></div></div>`, {onclose: () => setTimeout(revealNext, 300)});
  if ((x.rar || 0) >= 3) setTimeout(() => confetti(70), 950);
}

