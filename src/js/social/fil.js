/* ---------- Carte de séance du fil (inspirée de Hevy et Strava) : en-tête, titre, stats, photo, exercices, actions ---------- */
const FRX = new Set(); // séances dont on a ouvert tous les exercices
function frStats(s) {
  const st = [[T('Durée', 'Time'), hm(s.dur)]];
  if (s.v) { let v = +s.v; if (s.vu && s.vu !== U()) v = U() === 'kg' ? v / 2.20462 : v * 2.20462; st.push([T('Volume', 'Volume'), `${Math.round(v).toLocaleString(LOC())} ${U()}`]); }
  else { const ns = (s.ex || []).reduce((a, o) => a + (+o.ns || 0), 0); if (ns) st.push([T('Séries', 'Sets'), ns]); }
  if (s.st) { if (st[1]) st[1] = [T('Étirements', 'Stretches'), (s.ex || []).length]; } else st.push([T('Records', 'Records'), s.pr || 0]);
  return `<div class="frst">${st.map(([l, v], i) => `<div${i === st.length - 1 && s.pr ? ' class="hot"' : ''}><small>${l}</small><b>${v}</b></div>`).join('')}</div>`;
}
function frHead(f, d, s, sub) {
  return `<div class="frh">${frAv(d, f.c)}<div class="frhn"><b class="tap" data-act="fr-who" data-c="${f.c}">${esc(f.me ? T('Moi', 'Me') : d.name)}</b> ${frLv(d)}<div class="muted small">${frAgo(s.d)}${sub ? ' · ' + sub : ''}</div></div></div>`;
}
function frPost({f, d, s}) {
  if (s.ph) return frPhotoPost({f, d, s});
  if (f.me && s.phId) setTimeout(phFill, 0);
  const ex = s.ex || [], k = f.c + '|' + s.id, open = FRX.has(k), sh = open ? ex : ex.slice(0, 4);
  return `<article class="card frpost">${frHead(f, d, s)}
    <h3 class="frt">${s.st ? `<span class="frstb">${T('Étirements', 'Stretching')}</span> ` : ''}${esc(s.n)}</h3>${frStats(s)}
    ${s.pi && !f.me ? frImg(f, s, '', s.pi) : s.img ? frImg(f, s, s.img) : f.me && s.phId ? frImg(f, s) : ''}
    <div class="frexl">${sh.map(o => `<div class="frer">${thumb(o.n, 34)}<span>${frExLine(o)}</span></div>`).join('')}
      ${ex.length > 4 ? `<button class="linkbtn small" data-act="fr-more" data-k="${esc(k)}">${open ? T('Voir moins', 'Show less') : T(`Voir les ${ex.length} exercices`, `See all ${ex.length} exercises`)}</button>` : ''}</div>
    ${frActs(f, s)}${frCmRow(f, s)}</article>`;
}
/* Barre d'actions : encourager, commenter, refaire la séance — puis qui a encouragé */
function frLikers(who) {
  const n = who.length; if (!n) return '';
  return n === 1 ? T(`${who[0]} a encouragé`, `${who[0]} cheered`) : n === 2 ? T(`${who[0]} et ${who[1]} ont encouragé`, `${who[0]} and ${who[1]} cheered`) : T(`${who[0]}, ${who[1]} et ${n - 2} autre${n > 3 ? 's' : ''} ont encouragé`, `${who[0]}, ${who[1]} and ${n - 2} other${n > 3 ? 's' : ''} cheered`);
}
function frActs(f, s) {
  const owner = f.me ? FRS().file : f.c, r = frReacts(owner, s.id), who = [...new Set(Object.values(r).flat())], nc = frComments(owner, s.id).length;
  const mine = !f.me && (FRS().re || []).find(x => x.to === f.c && x.s === s.id);
  const like = f.me ? `<span class="fract">${ic('flame', 18)}<span>${who.length || ''}</span></span>` : `<button class="fract lk${mine ? ' on' : ''}" data-act="fr-react" data-c="${f.c}" data-s="${esc(s.id)}" data-e="${mine ? mine.e : '🔥'}" aria-label="${T('Encourager', 'Cheer')}">${ic('flame', 18)}<span>${who.length || ''}</span></button>`;
  return `<div class="fracts">${like}<button class="fract" data-act="fr-cm" data-c="${owner}" data-s="${esc(s.id)}" aria-label="${T('Commenter', 'Comment')}">${ic('chat', 18)}<span>${nc || ''}</span></button>${f.me || s.ph || (s.st && !s.sh && !(s.ex || []).length) ? '' : `<button class="fract go" data-act="fr-train" data-c="${esc(f.c)}" data-s="${esc(s.id)}">${ic('repeat', 18)}<span>${s.st ? T('Faire ces étirements', 'Do this stretching') : T('Faire cette séance', 'Do this workout')}</span></button>`}</div>
    ${who.length ? `<button class="frlk" data-act="fr-likers" data-c="${owner}" data-s="${esc(s.id)}"><span class="frstk">${who.slice(0, 3).map(nm => `<span class="frav xs">${esc((String(nm).replace(/^@/, '') || '?')[0].toUpperCase())}</span>`).join('')}</span><span class="small muted">${esc(frLikers(who))}</span></button>` : ''}`;
}
function frReactRow(f, s) {
  if (f.me) { const r = frReacts(FRS().file, s.id), ks = Object.keys(r); return `<div class="small muted" style="margin-top:10px">${ks.length ? ks.map(e => `${e} ${r[e].length}`).join('  ') + ' · ' + esc([...new Set(Object.values(r).flat())].join(', ')) : T('Pas encore de réaction', 'No reactions yet')}</div>`; }
  const r = frReacts(f.c, s.id), mine = (FRS().re || []).find(x => x.to === f.c && x.s === s.id);
  return `<div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap">${FR_EMO.map(e => `<button class="frre ${mine && mine.e === e ? 'on' : ''}" data-act="fr-react" data-c="${f.c}" data-s="${esc(s.id)}" data-e="${e}">${e}${r[e] ? ` <span>${r[e].length}</span>` : ''}</button>`).join('')}
    ${Object.keys(r).length ? `<span class="muted small" style="align-self:center">${esc([...new Set(Object.values(r).flat())].join(', '))}</span>` : ''}</div>`;
}
const rkFrame = (rk, f) => GAME() && rk && RKC[rk] ? ` rkf rkf-${String(rk).replace('+', 'p')}${f && FRAMES.some(x => x.id === f) ? ' frm-' + f : ''}" style="--rkc:${RKC[rk]}` : '';
const frAv = (d, c, cls = '') => d.av ? `<img class="frav ${cls}${rkFrame(d.hu && d.hu.r, d.hu && d.hu.f)}" src="${esc(d.av)}" alt="" data-act="fr-who" data-c="${c}">` : `<span class="frav ${cls}${rkFrame(d.hu && d.hu.r, d.hu && d.hu.f)}" data-act="fr-who" data-c="${c}">${esc((String(d.name || '').replace(/^@/, '') || '?')[0].toUpperCase())}</span>`;
function frPhotoPost({f, d, s}) {
  return `<article class="card frpost">${frHead(f, d, s, T('photo de progrès', 'progress photo'))}
    ${f.me ? (setTimeout(phFill, 0), frImg(f, s)) : s.ph.pi ? frImg(f, s, '', s.ph.pi) : frImg(f, s, s.ph.img)}
    ${frActs(f, s)}${frCmRow(f, s)}</article>`;
}
/* ===================== Social : commentaires, défis, raid de guilde, saisons ===================== */
const xpRk = x => x.k !== 'gagef'; // les anciennes pénalités de gage (−150 XP) sont rendues
/* 12.128.0 : l'historique des gains (S.xpb) ne grandit plus sans fin. Les entrées de plus d'un an sont regroupées par mois dans
   S.xpbOld[AAAA-MM] = {x: XP, r: XP comptée au rang, g: Or, c: {type: nombre}, keys: ['type|id', …]}. Les clés gardées empêchent
   de payer deux fois une récompense déjà regroupée, et une entrée brute revenue par la synchro (même clé) n'est pas recomptée. */
const XPB_KEEP = 365 * 864e5;
let xpOldSet = null, xpOldN = -1;
function xpOldKeys(s = S) {
  const O = s.xpbOld; if (!O || typeof O !== 'object') return null;
  let n = 0; for (const m in O) n += (O[m].keys || []).length;
  if (s !== S) return new Set(Object.values(O).flatMap(b => b.keys || []));
  if (n !== xpOldN || !xpOldSet) { xpOldSet = new Set(Object.values(O).flatMap(b => b.keys || [])); xpOldN = n; }
  return xpOldSet;
}
function xpHas(k, id) { const key = k + '|' + id; if ((S.xpb || []).some(x => x.k === k && x.id === id)) return true; const o = xpOldKeys(); return !!(o && o.has(key)); }
const xpRaw = () => { const L = S.xpb || [], o = xpOldKeys(); return o && o.size ? L.filter(x => !o.has(x.k + '|' + x.id)) : L; };
function xpCompact(s, now = Date.now()) {
  if (!Array.isArray(s.xpb) || !s.xpb.length) return s;
  const cut = now - XPB_KEEP, keep = [];
  let O = s.xpbOld && typeof s.xpbOld === 'object' && !Array.isArray(s.xpbOld) ? s.xpbOld : null, have = null;
  for (const x of s.xpb) {
    const t = x && x.d ? +new Date(x.d) : NaN;
    if (!(t < cut) || !x.k) { keep.push(x); continue; }
    O = O || (s.xpbOld = {}); have = have || new Set(Object.values(O).flatMap(b => b.keys || []));
    const m = String(x.d).slice(0, 7), key = x.k + '|' + x.id; if (have.has(key)) continue;
    const b = O[m] = O[m] || {x: 0, r: 0, g: 0, c: {}, keys: []};
    b.x += +x.xp || 0; if (xpRk(x)) b.r += +x.xp || 0; b.g += +x.g || 0; b.c[x.k] = (b.c[x.k] || 0) + 1; b.keys.push(key); have.add(key);
  }
  if (keep.length !== s.xpb.length) { s.xpb = keep; if (s === S) { xpOldSet = null; xpOldN = -1; } }
  return s;
}
/* fusion de deux S.xpbOld (synchro) : pour un même mois, on garde le regroupement qui contient le plus de clés */
function xpOldMerge(a, b) {
  if (!a || typeof a !== 'object') return b && typeof b === 'object' ? b : undefined; if (!b || typeof b !== 'object') return a;
  const o = {...a}; for (const m in b) if (!o[m] || (b[m].keys || []).length > (o[m].keys || []).length) o[m] = b[m]; return o;
}
const xpBonus = (m) => xpRaw().filter(x => !m || String(x.d || '').slice(0, 7) === m).filter(xpRk).reduce((a, x) => a + (+x.xp || 0), 0)
  + Object.entries(S.xpbOld || {}).reduce((a, [k, b]) => a + (!m || k === m ? +b.r || 0 : 0), 0); /* 12.128.0 : + mois regroupés */
