/* ----- L'Armurerie : toutes les récompenses, rangées par onglets, avec une rareté façon jeu ----- */
/* ----- Catalogue de toutes les récompenses (une liste par catégorie) ----- */
function rwList(kind) {
  if (RC['rw' + kind]) return RC['rw' + kind];
  const me = medalsEarned(); let L;
  if (kind === 'title') L = [{id: '', n: ['Aucun', 'None'], r: {l: 1}, rar: 0}].concat(TITLES.map(([g, i, t, mr]) => { if (g === 'gm') return {id: 'gm0', n: t, r: {set: 'title'}, rar: 4, secret: 1}; if (CH_TT[g]) return {id: g + i, n: t, r: {fr: i, ft: CH_TT[g]}, rar: mr || 2}; const d = titleDef(me, g, i); return d ? {id: g + i, n: t, r: g === 'n1' ? {id: 'n1'} : {m: [g, i]}, rar: mr ?? RKR[d.rk] ?? 1} : null; }).filter(Boolean)).concat(SECRET_T);
  else if (kind === 'frame') L = FRAMES.map(f => ({...f, rar: f.id ? f.rar ?? rarOf(f.r) : 0, secret: f.r.set ? 1 : 0}));
  else if (kind === 'theme') L = REWARD_THEMES.map(t => ({...t, r: t.r || {l: t.l}, rar: t.rar ?? rarOf({l: t.l}), secret: t.r && t.r.set ? 1 : 0}));
  else L = COS[kind].map(x => ({...x, rar: x.id ? x.rar ?? rarOf(x.r) : 0, secret: x.r.set ? 1 : 0}));
  return (RC['rw' + kind] = L);
}
const RW_KINDS = ['frame', 'fx', 'cele', 'banner', 'emblem', 'theme'];
const hasP = r => !!(r.p || r.fr || r.gl || (r.m && r.m[0] === 'pst') || (r.all && r.all.some(hasP)));
function setCount(kind) { const k = 'sc' + kind; if (RC[k]) return RC[k]; const L = rwList(kind).filter(x => x.id && !x.r.set && !x.r.shop && x.r.rb == null && x.r.mb == null && !hasP(x.r)); return (RC[k] = [L.filter(x => cosReq(x.r).ok).length, L.length]); }
/* Progression vers une récompense : [{c: actuel, m: à atteindre}] */
function cosProg(r) {
  if (r.all) return r.all.flatMap(cosProg);
  if (r.rb != null || r.mb != null) { const ok = cosReq(r).ok; return [{c: ok ? 1 : 0, m: 1}]; }
  if (r.shop) return [];
  if (r.gl) return [{c: Math.min(+S.gpeak || 0, r.gl), m: r.gl}];
  if (r.b) return [{c: Math.min(Object.keys(S.bossLog || {}).length, r.b), m: r.b}];
  if (r.l) return [{c: Math.min(myLvl(), r.l), m: r.l}];
  if (r.p) return [{c: Math.min(myPrestige(), r.p), m: r.p}];
  if (r.fr) return [{c: chOwned(r) ? chPrice(r) : Math.min(goldN(), chPrice(r)), m: chPrice(r)}];
  if (r.set) { const [a, b] = setCount(r.set); return [{c: a, m: b}]; }
  const me = medalsEarned(), d = r.id ? me.defs.find(x => x.id === r.id) : me.defs.filter(x => x.g === (r.m || [])[0]).sort((a, b) => a.v - b.v)[(r.m || [])[1]];
  if (!d) return []; const c = me.got[d.id] ? d.v : Math.min(+me.st[d.g] || 0, d.v); return [{c, m: d.v}];
}
const RAR = [['Commun', 'Common', '#9aa3ad'], ['Rare', 'Rare', '#38bdf8'], ['Épique', 'Epic', '#a78bfa'], ['Légendaire', 'Legendary', '#f5c542'], ['Mythique', 'Mythic', '#ff4d6d']];
const RKR = {E: 0, D: 0, C: 1, B: 2, A: 3, S: 3};
function rarOf(r) { // rareté selon la difficulté à débloquer
  if (r.shop) return 2;
  if (r.rb != null) return 3; if (r.mb != null) return 2;
  if (r.gl) return r.gl >= 8 ? 3 : r.gl >= 4 ? 2 : 1;
  if (r.l) return r.l <= 20 ? 0 : r.l <= 45 ? 1 : r.l <= 75 ? 2 : 3;
  if (r.p || r.set) return 4; if (r.id) return 1; if (r.fr) return r.fr >= 15 ? 4 : 3;
  if (r.all) return Math.max(...r.all.map(rarOf));
  const me = medalsEarned(), d = me.defs.filter(x => x.g === (r.m || [])[0]).sort((a, b) => a.v - b.v)[(r.m || [])[1]];
  return d ? Math.max(1, RKR[d.rk] ?? 1) : 1; // une récompense de médaille est au moins Rare
}
let armTab = 'frame';
function armItem({on, ok, why, rar, prev, name, act, k, id, kind, prog, secret, isNew}) {
  const R = RAR[rar], hid = secret && !ok, pr = !ok && prog && prog.length ? prog.reduce((a, b) => (b.c / b.m < a.c / a.m ? b : a)) : null, fmt = v => Math.round(v).toLocaleString(LOC());
  return `<button class="armit ${on ? 'on' : ''} ${ok ? '' : 'locked'} r${rar} ${rar === 4 ? 'myth' : ''}" style="--rr:${R[2]}" data-act="${ok && !(on && id) && !['fx', 'cele'].includes(kind) ? act : 'cos-prev'}" data-kind="${kind}" data-k="${k || ''}" data-id="${esc(id)}">
    <span class="armsh"></span><span class="armprev">${hid ? '<span class="armmyst">?</span>' : prev}</span><span class="armn">${hid ? '???' : esc(name)}</span><span class="armr">${ok ? T(R[0], R[1]) : '🔒 ' + esc(hid ? T('Récompense secrète', 'Secret reward') : why)}</span>
    ${pr ? `<span class="armpb"><i style="width:${Math.round(pr.c / pr.m * 100)}%"></i></span><span class="armpt">${fmt(pr.c)} / ${fmt(pr.m)}</span>` : ''}${on ? `<span class="armeq">${T('ÉQUIPÉ', 'EQUIPPED')}</span>` : isNew ? `<span class="armeq armnew">${T('NOUVEAU', 'NEW')}</span>` : ''}</button>`;
}
const titleDef = (me, g, i) => g === 'n1' ? me.defs.find(x => x.id === 'n1') : me.defs.filter(x => x.g === g).sort((a, b) => a.v - b.v)[i];
/* Aperçu d'une récompense (petit dans la grille, grand dans la fenêtre d'aperçu) */
function rwPrev(kind, x, big) {
  const L = esc(((S.settings.name || 'M').trim()[0] || 'M').toUpperCase()), col = hunter().col, name = T(x.n[0], x.n[1]);
  if (kind === 'title') return big ? `<div class="pvtitle" style="--rr:${RAR[x.rar][2]}">${esc(hunter().title)}${x.id ? ` · « ${esc(name)} »` : ''}</div>` : `<span class="armtt">« »</span>`;
  if (kind === 'frame') { const c = `class="frav ${big ? 'pvfr' : 'rgp'} rkf${x.id ? ' frm-' + x.id : ''}" style="--rkc:${col}"`; return S.settings.avatar ? `<img ${c} src="${esc(S.settings.avatar)}" alt="">` : `<span ${c}>${L}</span>`; }
  if (kind === 'fx') return big ? auDemo(x.id) : `<span class="auth">${x.id ? `<img src="aura/${x.id}.webp" alt="" loading="lazy" decoding="async">` : `<i class="check">${ic('check', 16)}</i>`}</span>`;
  if (kind === 'cele') return viTh(x.id, big);
  if (kind === 'banner') return big ? `<div class="row pvbn${bannerCls(x.id)}"><span class="frav rkf${myFrame() ? ' frm-' + myFrame() : ''}" style="--rkc:${col}">${L}</span><b>${esc((S.settings.name || '').trim() || T('Moi', 'Me'))}</b></div>` : `<span class="cosbn${bannerCls(x.id)}"></span>`;
  if (kind === 'emblem') return `<span class="cosem${big ? ` pvem eml em-${x.id}` : ''}">${x.id ? embSvg(x.id) : '—'}</span>`;
  return `<span class="sw2 big${big ? ' pvsw' : ''}" style="background:linear-gradient(135deg,${x.bg} 50%,${x.acc} 50%)"></span>`;
}
const RW_ACT = {title: 'title-set', frame: 'frame-set', theme: 'rtheme'};
function rwOn(kind, x) {
  if (kind === 'title') return (S.settings.title || '') === x.id;
  if (kind === 'frame') return (S.settings.frame || '') === x.id;
  if (kind === 'theme') return (S.settings.accent || '').toLowerCase() === x.acc && (S.settings.bg || '').toLowerCase() === x.bg;
  return ((S.settings.cos || {})[kind] || '') === x.id;
}
/* « Nouveau » : récompenses débloquées que tu n'as pas encore vues dans l'Armurerie */
function cosSeen() {
  if (!S.settings.cosSeen) { const o = {}; RW_KINDS.forEach(k => rwList(k).forEach(x => { if (x.id && cosReq(x.r).ok) o[k + ':' + x.id] = 1; })); S.settings.cosSeen = o; saveLocal(); }
  return S.settings.cosSeen;
}
let armSeenT = null;
function armoryBody(onlyContent) {
  if (armTab === 'sets' && onlyContent) return setsBody();
  if (armTab === 'chest') { // les 4 collections de coffre, chacune avec ses récompenses
    const sn0 = cosSeen();
    const content = chestPendBtn() + moonBanner() + `<p class="small muted" style="margin:8px 0">${T('Les récompenses des collections de coffre, à acheter avec de l\'Or.', 'The chest collection rewards, bought with Gold.')}</p>${fragPanel()}` + CHSET_K.map(t => { const f = CHSET[t];
      return `<h4 style="margin:16px 0 8px;color:${f.c}">${fragSvg(t, 18)} ${T(f.n[0], f.n[1])}</h4><div class="armgrid">${CHSET_REW.filter(r => r[3] === t).map(([k, id]) => { const x = rwList(k).find(y => y.id === id); if (!x) return ''; const q = cosReq(x.r);
        return armItem({on: rwOn(k, x), ok: q.ok, why: q.why, rar: x.rar, prev: rwPrev(k, x), name: T(x.n[0], x.n[1]), act: RW_ACT[k] || 'cos-set', k, id: x.id, kind: k, prog: q.ok ? null : cosProg(x.r), isNew: q.ok && !sn0[k + ':' + x.id]}); }).join('')}</div>`; }).join('');
    if (onlyContent) return content;
    armTab = 'chest';
  }
  const sn = cosSeen(), kind = ['chest', 'sets'].includes(armTab) ? 'frame' : armTab, tabs = [['frame', T('Anneaux', 'Rings')], ['fx', T('Auras', 'Auras')], ['cele', T('Victoires', 'Victories')], ['banner', T('Bannières', 'Banners')], ['emblem', T('Emblèmes', 'Emblems')], ['theme', T('Thèmes', 'Themes')], ['sets', T('Ensembles', 'Sets')], ['chest', T('Coffres', 'Chests')]];
  const hint = {title: T('Ton titre s\'affiche après ton rang, sur ton profil et chez tes amis.', 'Your title shows after your rank, on your profile and to your friends.'), frame: T('L’anneau autour de ta photo. Il bouge sur ton profil, et tes amis le voient. Touche-le pour le voir en grand.', 'The ring around your photo. It moves on your profile, and your friends see it. Tap one to see it big.'), fx: T('L’effet quand tu coches une série. Tu gagnes l’aura en même temps que l’anneau du même nom. Touche-la pour la voir.', 'The effect when you check a set. You earn each aura together with the ring of the same name. Tap one to see it.'), cele: T('La fête à la fin de ta séance. Tu gagnes la victoire en même temps que l’anneau du même nom. Touche-la pour la voir.', 'The party at the end of your workout. You earn each victory together with the ring of the same name. Tap one to see it.'), banner: T('Le fond derrière ton nom sur ton profil. Tes amis le voient.', 'The background behind your name on your profile. Friends see it.'), emblem: T('Le symbole à côté de ton nom. Tes amis le voient. Tu le gagnes en même temps que l’anneau du même nom.', 'The symbol next to your name. Friends see it. You earn it together with the ring of the same name.'), theme: T('Les couleurs de toute l\'appli.', 'The colors of the whole app.')}[kind];
  const L = rwList(kind).map(x => { const q = cosReq(x.r); return {x, ok: q.ok, why: q.why}; });
  const items = L.slice().sort((a, b) => (!a.x.id) - (!b.x.id) ? (!b.x.id) - (!a.x.id) : (b.ok - a.ok) || ((a.x.secret || 0) - (b.x.secret || 0)) || (a.x.rar - b.x.rar)).map(({x, ok, why}) => armItem({on: rwOn(kind, x), ok, why, rar: x.rar, prev: rwPrev(kind, x), name: T(x.n[0], x.n[1]), act: RW_ACT[kind] || 'cos-set', k: kind, id: x.id, kind, prog: ok ? null : cosProg(x.r), secret: x.secret, isNew: ok && x.id && !sn[kind + ':' + x.id]}));
  const [a, b] = setCount(kind), sec = L.find(y => y.x.secret);
  const coll = `<div class="armcoll"><div class="row between small"><b>${ic('bookopen', 15)} ${T('Collection', 'Collection')}</b><span><b>${a}</b> / ${b}</span></div><div class="goal sysbar" style="margin:6px 0"><div style="width:${Math.round(a / Math.max(1, b) * 100)}%"></div></div>
    ${sec ? `<div class="small muted">${sec && sec.ok ? `👑 ${T('Collection complète! Récompense secrète débloquée', 'Collection complete! Secret reward unlocked')}${CLN()} <b>${esc(T(sec.x.n[0], sec.x.n[1]))}</b>` : `🔒 ${T('Complète-la pour débloquer une <b>récompense secrète mythique</b>.', 'Complete it to unlock a <b>secret mythic reward</b>.')}`}</div>` : ''}</div>`;
  const tr = kind === 'cele' ? `<button class="btn sm" style="margin-top:10px" data-act="cos-try" data-k="${kind}">▶ ${T('Essayer', 'Try it')}</button>` : '';
  clearTimeout(armSeenT); armSeenT = setTimeout(() => { let ch = false; L.forEach(({x, ok}) => { if (ok && x.id && !sn[kind + ':' + x.id]) { sn[kind + ':' + x.id] = 1; ch = true; } }); if (ch) saveLocal(); }, 2500);
  const content = armTab === 'chest' ? armoryBody(true) : armTab === 'sets' ? setsBody() : `<p class="small muted" style="margin:8px 0">${hint}</p>${coll}<div class="armgrid">${(['frame', 'fx', 'cele', 'emblem'].includes(kind) ? items : pgSlice('arm:' + kind, items)).join('')}</div>${['frame', 'fx', 'cele', 'emblem'].includes(kind) ? '' : pgBar('arm:' + kind, items.length)}${tr}`;
  const fp = heroCard();
  if (onlyContent) return content;
  const nw = k => k === 'chest' ? CHSET_REW.some(([kk, id]) => !sn[kk + ':' + id] && cosReq((rwList(kk).find(y => y.id === id) || {}).r || {}).ok) : RW_KINDS.includes(k) && rwList(k).some(x => x.id && !sn[k + ':' + x.id] && cosReq(x.r).ok);
  return `${fp}<div class="armtabs">${tabs.map(([k, l]) => `<button class="${armTab === k ? 'on' : ''}" data-act="arm-tab" data-t="${k}">${l}${nw(k) ? '<i class="armdot"></i>' : ''}</button>`).join('')}</div>
    <div class="armcontent">${content}</div>
    <div class="row small muted" style="gap:10px;margin-top:10px;flex-wrap:wrap">${RAR.map(r => `<span><i class="rardot" style="background:${r[2]}"></i>${T(r[0], r[1])}</span>`).join('')}</div>`;
}
/* Les récompenses que tu es le plus près d'avoir (+ coffres à ouvrir) */
/* Coffre pas encore ouvert : bouton bien visible en haut de la Guilde */
function chestPendBtn() { const pend = chestsPending(); return pend.length ? `<button class="btn block chbtn" style="--cc:${CHR[pend[0].rar][2]};margin:0 0 12px" data-act="chest-open" data-id="${pend[0].id}">🎁 ${pend.length > 1 ? T(`${pend.length} coffres à ouvrir`, `${pend.length} chests to open`) : T('1 coffre à ouvrir', '1 chest to open')}</button>` : ''; }
function cosPreview(kind, id) {
  const x = rwList(kind).find(y => y.id === id); if (!x) return;
  const q = cosReq(x.r), R = RAR[x.rar], hid = x.secret && !q.ok, fmt = v => Math.round(v).toLocaleString(LOC());
  const bars = cosProg(x.r).map(p => `<div class="pvprog"><div class="row between small"><span>${T('Progression', 'Progress')}</span><b>${fmt(p.c)} / ${fmt(p.m)}</b></div><div class="goal sysbar"><div style="width:${Math.round(p.c / p.m * 100)}%"></div></div></div>`).join('');
  const me = medalsEarned(), md = x.r.m ? me.defs.filter(y => y.g === x.r.m[0]).sort((a, b) => a.v - b.v)[x.r.m[1]] : x.r.id ? me.defs.find(y => y.id === x.r.id) : null, gt = md && me.got[md.id], when = gt && !isNaN(new Date(gt)) ? new Date(gt).toLocaleDateString(LOC(), {day: 'numeric', month: 'short', year: 'numeric'}) : '';
  const kn = {title: T('Titre', 'Title'), frame: T('Anneau', 'Ring'), fx: T('Aura', 'Aura'), cele: T('Victoire', 'Victory'), banner: T('Bannière', 'Banner'), emblem: T('Emblème', 'Emblem'), theme: T('Thème', 'Theme')}[kind];
  modal(`<div class="pvwrap" style="--rr:${R[2]}"><div class="pvrar${x.rar === 4 ? ' myth' : ''}">${kn} · ${T(R[0], R[1])}</div>
    <div class="pvbig${x.rar >= 3 ? ' pvglow' : ''}">${hid ? '<span class="armmyst big">?</span>' : rwPrev(kind, x, true)}</div>
    <h2 style="text-align:center;margin:6px 0">${hid ? '???' : esc(T(x.n[0], x.n[1]))}</h2>
    ${q.ok ? `<p class="small" style="text-align:center;color:var(--ok)">✅ ${rwOn(kind, x) ? T('Équipé · débloqué', 'Equipped · unlocked') : T('Débloqué', 'Unlocked')}${when ? ' ' + T('le', 'on') + ' ' + when : ''}</p><p class="small" style="text-align:center">🏅 ${T('Comment tu l\'as eu', 'How you got it')} : <b>${esc(x.r.set ? T('Collection complète', 'Full collection') : q.why)}</b></p>${!x.r.set && q.how ? `<p class="small muted" style="text-align:center;margin-top:-4px">${esc(q.how)}</p>` : ''}`
      : `<p class="small" style="text-align:center">🔒 ${T('Pour le débloquer', 'To unlock it')}${CLN()} <b>${esc(hid ? T('Complète toute la collection', 'Complete the whole collection') : q.why)}</b></p>${!hid && q.how ? `<p class="small muted" style="text-align:center;margin-top:-4px">${esc(q.how)}</p>` : ''}${bars}`}
    ${q.ok && rwOn(kind, x) && kind !== 'cele' ? '' : `<div class="row" style="gap:8px;margin-top:12px">${kind === 'cele' ? `<button class="btn block" data-act="cos-try2" data-k="${kind}" data-id="${esc(id)}">▶ ${T('Essayer', 'Try it')}</button>` : ''}${q.ok ? (rwOn(kind, x) ? `<button class="btn block" data-act="close">✓ ${T('Équipé', 'Equipped')}</button>` : `<button class="btn primary block" data-act="cos-eq" data-kind="${kind}" data-id="${esc(id)}">${T('Équiper', 'Equip')}</button>`) : x.r.fr && !hid ? `<button class="btn block" data-act="close">${T('Plus tard', 'Later')}</button><button class="btn primary block" data-act="ch-buy" data-kind="${kind}" data-id="${esc(id)}" ${goldN() >= chPrice(x.r) ? '' : 'disabled'}>${goldN() >= chPrice(x.r) ? `${T('Acheter', 'Buy')} ${goldIc(15)} ${chPrice(x.r)}` : T(`Encore ${chPrice(x.r) - goldN()} Or`, `${chPrice(x.r) - goldN()} more Gold`)}</button>` : `<button class="btn primary block" data-act="close">OK</button>`}</div>`}</div>`);
  if (kind === 'fx') setTimeout(() => { const d = document.querySelector('.modal .audemo'); if (d) setFx(d, false, id); }, 450);
}
/* Rafraîchit seulement le contenu de l'Armurerie (sans recharger la page ni remettre les onglets au début) */
function armRefresh(anim) {
  RC = {}; DV++;
  const c = document.querySelector('#app .armcontent'); if (!c) { render(); return; }
  c.innerHTML = armoryBody(true); { const hw = document.querySelector('#app .armbody .hcwrap'); if (hw) { const t = document.createElement('div'); t.innerHTML = heroCard(); if (t.firstElementChild) hw.replaceWith(t.firstElementChild); } } if (anim) { c.classList.remove('armfade'); void c.offsetWidth; c.classList.add('armfade'); }
  document.querySelectorAll('#app .armtabs button').forEach(x => x.classList.toggle('on', x.dataset.t === armTab));
  const st = document.getElementById('gstatus'); if (st) { const t = document.createElement('div'); t.innerHTML = statusCard(); st.replaceWith(t.firstElementChild); }
  const sm = document.querySelector('#app details[data-gid="arm"] .gswh small'); if (sm) { const [ok, tot] = armoryCount(); sm.textContent = `${ok} / ${tot} ${T('récompenses débloquées', 'rewards unlocked')}`; }
}
function armoryCount() {
  let ok = 0, tot = 0;
  RW_KINDS.forEach(k => rwList(k).forEach(x => { if (!x.id) return; tot++; if (cosReq(x.r).ok) ok++; }));
  return [ok, tot];
}
/* Section repliable façon fenêtre de jeu (l'état ouvert/fermé est retenu) */
