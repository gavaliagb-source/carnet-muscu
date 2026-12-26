/* ===================== Sécurité : données écrites par d'autres personnes =====================
   Cartes d'amis, classement mondial, messages reçus, pseudos et liens de partage viennent d'autres téléphones.
   Avant de s'en servir : on remplace les caractères qui pourraient être lus comme du code, et on vérifie les types. */
function safeIn(v, dp) {
  dp = dp || 0;
  if (typeof v === 'string') return /[<>"`]/.test(v) ? v.replace(/[<>"`]/g, c => c === '<' ? '‹' : c === '>' ? '›' : c === '"' ? '”' : '’') : v;
  if (v === null || typeof v !== 'object') return typeof v === 'function' ? null : v;
  if (dp > 14) return null;
  if (Array.isArray(v)) return v.map(x => safeIn(x, dp + 1));
  if (typeof v.toDate === 'function') { try { return v.toDate().toISOString(); } catch (e) { return ''; } }
  const o = {}; Object.keys(v).forEach(k => { if (k !== '__proto__') o[safeIn(k)] = safeIn(v[k], dp + 1); }); return o;
}
function sStr(v, n) { return (typeof v === 'string' ? v : typeof v === 'number' && isFinite(v) ? String(v) : '').slice(0, n || 60); }
function sNum(v, d) { const x = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? +v : NaN; return isFinite(x) ? x : (d || 0); }
function sInt(v, d, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(sNum(v, d)))); }
function sImg(v) { return typeof v === 'string' && /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(v) ? v : ''; }
function sUid(v) { return typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v) ? v : ''; }
function sH(v) { return typeof v === 'string' && /^[a-z0-9._]{3,20}$/.test(v) ? v : ''; }
function sArr(v, n) { return Array.isArray(v) ? v.slice(0, n || 200).filter(x => x && typeof x === 'object' && !Array.isArray(x)) : []; }
/* Nom à afficher : celui de la personne, sinon son @pseudo, sinon « Un ami » dans MA langue */
/* ---------- Filtre de mots : insultes et propos haineux masqués partout ; jurons masqués dans ce que des inconnus voient (noms, pseudos, ligues) ---------- */
const W_SLUR = new Set('negre negres negro negros nigger niggers nigga niggas bougnoule bougnoules youpin youpins pd pede pedes tapette tapettes fif fifs fag fags faggot faggots tranny retard retards retarde retardes mongol mongols nazi nazis hitler kkk salope salopes pute putes putain connard connards connasse encule encules enculer niquer nique ntm fdp bitch bitches cunt cunts whore whores slut sluts pussy dick dicks cock cocks bite chatte motherfucker'.split(' '));
const W_SWEAR = new Set('tabarnak tabarnac tabernak calice caliss calisse osti ostie esti criss crisse fuck fucker fucking fuk shit merde con cons batard batards couille couilles penis vagin sexe sex porn porno'.split(' '));
const wFold = w => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const wMask = (v, pub) => String(v || '').replace(/[\p{L}\p{N}]+/gu, w => { const f = wFold(w); return W_SLUR.has(f) || (pub && W_SWEAR.has(f)) ? '•'.repeat(Math.min(w.length, 6)) : w; });
const wBad = v => wMask(v, true) !== String(v || '');
function sName(v, h) { const n = wMask(sStr(v, 40).trim(), true); return n && !/^(un ami|a friend)$/i.test(n) ? n : (sH(h) ? '@' + h : T('Un ami', 'A friend')); }
function myNm() { const n = (S.settings.name || '').trim(); return n && !wBad(n) ? n : (myH() ? '@' + myH() : T('Un ami', 'A friend')); }
function safeCard(raw) { // carte d'un ami
  const d = safeIn(raw); if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
  d.app = sStr(d.app, 20); d.name = sStr(d.name, 40).trim(); d.av = sImg(d.av); d.wk = sNum(d.wk); d.up = sStr(d.up, 40);
  if (d.fb != null && !/^fb:[A-Za-z0-9_-]{1,128}$/.test(d.fb)) delete d.fb;
  const h = d.hu;
  { const o = d.bo; d.bo = o && typeof o === 'object' ? {i: sInt(o.i, 0, 0, 99), k: sStr(o.k, 8), ex: sStr(o.ex, 100), hp: sInt(o.hp, 0, 0, 1000), d: o.d ? 1 : 0} : null; }
  d.hu = h && typeof h === 'object' && RKC[h.r] ? {l: sInt(h.l, 1, 1, 9999), p: sInt(h.p, 0, 0, 999), r: h.r, xp: sNum(h.xp), c: sStr(h.c, 12), t: sStr(h.t, 40), f: sStr(h.f, 40), b: sStr(h.b, 40), e: sStr(h.e, 40), s: sStr(h.s, 12)} : null;
  d.s = sArr(d.s, 60).map(s => {
    const o = {...s, id: sStr(s.id, 60), n: sStr(s.n, 80), d: sStr(s.d, 40), dur: sNum(s.dur), pr: sInt(s.pr, 0, 0, 99),
      ex: sArr(s.ex, 60).map(x => { const e = {n: sStr(x.n, 100), ns: sInt(x.ns, 0, 0, 99), r: sNum(x.r)}; if (x.k === 'c' || x.k === 's') e.k = x.k; if (x.st != null) e.st = sNum(x.st); if (x.kc != null) e.kc = sNum(x.kc); if (x.w != null) e.w = sNum(x.w); if (x.u === 'kg' || x.u === 'lb') e.u = x.u; if (x.pr) e.pr = 1; const rg = sRg(x.rg); if (rg && !e.k) e.rg = rg; return e; })};
    delete o.sh; if (SH_ID.test(s.sh || '')) o.sh = s.sh; delete o.st; if (s.st) o.st = 1; delete o.img; delete o.pi; const im = sImg(s.img); if (im) o.img = im; const pi = sStr(s.pi, 80).replace(/[^A-Za-z0-9_-]/g, ''); if (pi) o.pi = pi; return o;
  }).filter(s => s.id && s.d);
  d.p = sArr(d.p, 20).map(x => ({id: sStr(x.id, 60), d: sStr(x.d, 20), img: sImg(x.img), pi: sStr(x.pi, 80).replace(/[^A-Za-z0-9_-]/g, '')})).filter(x => x.id && (x.img || x.pi)); // pi : photo rangée à part (users/{uid}/ph)
  d.re = sArr(d.re, 400).map(x => ({to: sStr(x.to, 140), s: sStr(x.s, 60), e: sStr(x.e, 8), d: sStr(x.d, 40)}));
  d.cm = sArr(d.cm, 200).map(x => ({...x, to: sStr(x.to, 140), s: sStr(x.s, 60), t: sStr(x.t, 300), d: sStr(x.d, 40)}));
  /* Défis, gages et réponses : une valeur abîmée ou piégée dans la fiche d'un ami ne doit jamais bloquer mon écran Amis */
  const iso = v => { const s = sStr(v, 40); return s && isFinite(+new Date(s)) ? s : ''; }, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v).slice(0, 200) : [], ids = v => (Array.isArray(v) ? v.slice(0, 200) : []).map(x => sStr(x, 80)).filter(Boolean);
  if (d.ch != null) d.ch = sArr(d.ch, 40).map(c => ({...c, id: sStr(c.id, 80), to: sStr(c.to, 140), k: sStr(c.k, 12), g: sStr(c.g, 12), x: sStr(c.x, 12), n: sNum(c.n), gx: wMask(sStr(c.gx, 60).trim()), from: iso(c.from), until: iso(c.until), b: sInt(c.b, 0, 0, 1000)})).filter(c => c.id && c.from && c.until);
  if (d.ca != null) d.ca = Object.fromEntries(obj(d.ca).map(([k, v]) => [k, iso(v)]).filter(x => x[1]));
  ['cp', 'cb', 'gg'].forEach(k => { if (d[k] != null) d[k] = Object.fromEntries(obj(d[k]).map(([i, v]) => [i, sNum(v)])); });
  ['cn', 'cpf', 'gv', 'cw'].forEach(k => { if (d[k] != null) d[k] = ids(d[k]); });
  return d;
}
function cardIn(raw, h) { // carte reçue → carte vérifiée (ou null si ce n'en est pas une)
  const d = safeCard(raw); if (!d || d.app !== 'carnet-muscu') return null;
  d.h = sH(h) || sH(d.h); d.name = sName(d.name, d.h); return d;
}
const SH_ID = /^[A-Za-z0-9]{8}$/; /* copie complète d'une séance (shares/<id>, copie-seance.js) */
function safeLive(l) { l = safeIn(l); if (!l || typeof l !== 'object' || Array.isArray(l)) return null; const o = {r: sStr(l.r, 80), st: sStr(l.st, 40), s: sInt(l.s, 0, 0, 999), e: sInt(l.e, 0, 0, 99), n: sInt(l.n, 0, 0, 99), up: sStr(l.up, 40)}; if (SH_ID.test(l.sh || '')) o.sh = l.sh;
  if (l.k === 'st' && Array.isArray(l.it)) { o.k = 'st'; o.it = l.it.slice(0, 25).filter(x => x && typeof x === 'object').map(x => ({n: sStr(x.n, 80) || '?', k: x.k === 'reps' ? 'reps' : 'hold', sec: sInt(x.sec, 30, 5, 600), sets: sInt(x.sets, 1, 1, 10), sides: !!x.sides, reps: sInt(x.reps, 0, 0, 100), hold: sInt(x.hold, 0, 0, 60), ...liveExt(x)})); }
  return o; }
/* Sans la copie complète (hors ligne, début de séance) : au moins l'image et la vidéo de chaque étirement */
function liveExt(x) { const o = {}, lib = sStr(x.lib, 120), en = sStr(x.en, 80), v = shVid(x.yt), i = imgOk(sStr(x.img, 500)), t = Math.round(sNum(x.ts)); if (lib) o.lib = lib; if (en) o.en = en; if (v) { o.yt = v; if (t > 0 && t < 36000) o.ts = t; } if (i) o.img = i; return o; }
/* Plafonds de vraisemblance d'une ligne de classement : un score impossible est écarté de l'affichage (sauf le mien) */
function lbImplausible(x) {
  const xp = +x.xp || 0, l = +x.l || 1, p = +x.p || 0, lx = +x.lx || 0, px = +x.px || 0, w = +x.w || 0;
  if (xp > LB_XP_MAX || lx > LG_XP_MAX || px > LG_XP_MAX || l > 2000 || w > 35 || xp < 0) return true; // 35 séances en 7 jours : au-delà, impossible
  if (!p && xp > 0 && Math.abs(l - (1 + Math.floor(Math.sqrt(xp / 60)))) > 3) return true; // niveau et XP doivent aller ensemble (xpAt)
  return false;
}
function safeLb(x) { x = safeIn(x); if (!x || typeof x !== 'object') x = {}; return {id: sStr(x.id, 140), n: wMask(sStr(x.n, 24), true), bad: lbImplausible(x), l: sInt(x.l, 1, 1, 9999), p: sInt(x.p, 0, 0, 999), rk: RKC[x.rk] ? x.rk : 'E', xp: sNum(x.xp), w: sInt(x.w, 0, 0, 99), f: sStr(x.f, 40), e: sStr(x.e, 40)}; }
function safeHandle(id, v) { v = safeIn(v); if (!v || typeof v !== 'object') return null; const uid = sUid(v.uid), h = sH(id); return uid && h && !wBad(h) ? {h, uid, n: wMask(sStr(v.n, 40).trim(), true), l: sInt(v.l, 0, 0, 9999)} : null; }
/* Contenu d'un lien ou d'un code de partage (routines, minuteurs, étirements) */
/* 12.223.0 : lien vidéo venu d'un partage : seulement une vraie adresse de vidéo (YouTube, Vimeo, TikTok, Instagram, fichier mp4) */
const shVid = u => { const v = sStr(u, 500).trim(); if (!v || !ytOk(v)) return ''; try { const x = new URL(v); return /(^|\.)(youtube\.com|youtu\.be|vimeo\.com|tiktok\.com|instagram\.com)$/i.test(x.hostname) || /\.mp4$/i.test(x.pathname) ? v.replace(/^http:/, 'https:') : ''; } catch (e) { return ''; } };
function cleanEx(e) {
  const name = sStr(e.name, 100).trim(); if (!name) return null;
  const w = sNum(e.weight, -1), o = {name, sets: sInt(e.sets, 3, 1, 20), reps: sStr(e.reps, 20).trim() || '8-12', weight: w >= 0 && e.weight !== '' ? w : '', note: sStr(e.note, 300)};
  if (e.rest != null) { const r = Math.round(sNum(e.rest)); if (r === -1 || (r >= 5 && r <= 900)) o.rest = r; }
  if (typeof e.ss === 'string' && /^[A-Z0-9]{1,3}$/.test(e.ss)) o.ss = e.ss;
  if (e.timed) o.timed = true; if (e.nw) o.nw = true; if (e.fplan) o.fplan = true;
  if (e.mach && typeof e.mach === 'object' && (e.mach.u === 'kg' || e.mach.u === 'lb')) o.mach = {u: e.mach.u, v: sNum(e.mach.v)};
  const sl = sArr(e.sl, 20).map(x => { const sw = sNum(x.w, -1), y = {w: sw >= 0 && x.w !== '' ? sw : '', r: sStr(x.r, 12)}; if (x.t === 'W' || x.t === 'F' || x.t === 'D') y.t = x.t; return y; });
  if (sl.length) o.sl = sl;
  { const v = shVid(e.vid); if (v) { o.vid = v; const t = Math.round(sNum(e.vt)); if (t > 0 && t < 36000) o.vt = t; } } /* vidéo de la routine (import vidéo) */
  { const v = shVid(e.yt), i = imgOk(sStr(e.img, 500)); if (v) o.yt = v; if (i) o.img = i; } /* 12.223.0 : vidéo et image de l'exercice, rangées chez l'ami à l'import (doImport) */
  /* 12.225.0 : exercice cardio, lien vers la bibliothèque (exercice renommé), fiche d'un exercice créé par le joueur, photo prise par le joueur (empreinte shimg) */
  if (e.cardio) o.cardio = true;
  { const lk = sStr(e.lk, 40); if (/^[A-Za-z0-9_]{1,30}$/.test(lk) && !lk.startsWith('c_')) o.lk = lk; }
  if (e.cx && typeof e.cx === 'object') { const c = shCx(e.cx); if (c) o.cx = c; }
  if (SH_PH.test(e.ph || '')) o.ph = e.ph;
  if (e.un && typeof e.un === 'object') o.un = {on: e.un.on ? 1 : 0, r: sInt(e.un.r, 0, 0, 900)};
  return o;
}
const SH_PH = /^[A-Za-z0-9_-]{22}$/;
/* Fiche d'un exercice créé par le joueur, venue d'un partage : muscles, matériel et consignes contrôlés comme une fiche de la base commune (xsMap) */
function shCx(c) {
  const ML = typeof MUS_LIST !== 'undefined' ? MUS_LIST : [], mus = L => [...new Set((Array.isArray(L) ? L.slice(0, 8) : []).map(m => String(m).toLowerCase().trim()).filter(m => ML.includes(m)))], p = mus(c.p).slice(0, 3); if (!p.length) return null;
  const o = {p, s: mus(c.s).filter(m => !p.includes(m)).slice(0, 5), eq: typeof XS_EQ !== 'undefined' && XS_EQ.includes(c.eq) ? c.eq : '', df: sStr(c.df, 900), de: sStr(c.de, 900), en: sStr(c.en, 60).trim()};
  if (c.st) o.st = 1;
  const li = sStr(c.li, 12); if (/^[a-z0-9_]{1,12}$/.test(li) && LIBMAP[li]) o.li = li;
  const wg = sStr(c.wg, 300); if (/^https:\/\/wger\.de\/[^\s"'<>]+$/.test(wg)) { o.wg = wg; o.wa = sStr(c.wa, 60); }
  const cid = sStr(c.cid, 90); if (c.im && /^[ms]_[a-z0-9-]{1,86}$/.test(cid)) { o.cid = cid; o.im = 1; } /* image rangée dans la base commune */
  return o;
}
function cleanTimer(t) {
  const nm = x => Array.isArray(x) ? [sStr(x[0], 60), sStr(x[1], 60)] : sStr(x, 60);
  let B; try { B = Array.isArray(t.blocks) ? t.blocks : tmBlocks({...t, steps: sArr(t.steps, 60)}); } catch (e) { return null; }
  const blocks = sArr(B, 30).map(b => { const o = {reps: sInt(b.reps, 1, 1, 999), steps: sArr(b.steps, 60).map((x, i) => { const y = {n: nm(x.n), sec: sInt(x.sec, 0, 0, 36000), c: typeof x.c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(x.c) ? x.c : TM_COL[i % TM_COL.length]}; if (x.mode === 'reps') { y.mode = 'reps'; y.reps = sInt(x.reps, 10, 1, 999); } return y; })}; if (b.skipLast) o.skipLast = true; return o; }).filter(b => b.steps.length);
  const n = nm(t.n); return blocks.length ? {n: (Array.isArray(n) ? n[0] : n) ? n : T('Minuteur', 'Timer'), blocks} : null;
}
function cleanStretch(rt) {
  const two = x => Array.isArray(x) ? [sStr(x[0], 80), sStr(x[1], 80)] : [sStr(x, 80), ''];
  /* 12.223.0 : avant, seuls le nom, la durée et les côtés passaient ; maintenant tout passe : type (tenue ou répétitions), séries, consignes, vidéo et son moment, image, nom anglais (image retrouvée par stWgFill) */
  const items = sArr(rt.items, 60).map(it => { const o = {n: two(it.n), lib: sStr(it.lib, 120), sec: sInt(it.sec, 30, 5, 3600), sides: !!it.sides};
    if (it.k === 'reps') { o.k = 'reps'; o.reps = sStr(it.reps, 12).trim() || '10'; const h = sInt(it.hold, 0, 0, 60); if (h) o.hold = h; } else o.k = 'hold';
    const st = sInt(it.sets, 1, 1, 10); if (st > 1) o.sets = st;
    const note = sStr(it.note, 400).trim(); if (note) o.note = note;
    const v = shVid(it.yt); if (v) { o.yt = v; const t = Math.round(sNum(it.ts)); if (t > 0 && t < 36000) o.ts = t; }
    const i = imgOk(sStr(it.img, 500)); if (i) o.img = i;
    const en = sStr(it.en, 80).trim(); if (en) o.en = en;
    if (it.cx && typeof it.cx === 'object') { const c = shCx(it.cx); if (c) o.cx = c; }
    { const w = it.wi && typeof it.wi === 'object' ? sStr(it.wi.u, 300) : ''; if (/^https:\/\/wger\.de\/[^\s"'<>]+$/.test(w)) o.wi = {u: w, a: sStr(it.wi.a, 60)}; }
    if (SH_PH.test(it.ph || '')) o.ph = it.ph; /* 12.225.0 : photo prise par le joueur */
    return o; }).filter(it => it.n[0]);
  if (!items.length) return null;
  const o = {n: two(rt.n), items}; if (!o.n[0]) o.n[0] = T('Étirements', 'Stretching'); if (rt.d != null) o.d = two(rt.d); return o;
}
/* Aliment d'une recette ou d'un repas reçu : valeurs numériques bornées, seulement les champs du journal (fdEntry) */
function cleanFood(e) {
  const n = sStr(e.n, 70).trim(), P = e.per && typeof e.per === 'object' ? e.per : {}, q = sNum(e.q), ug = sNum(e.ug); if (!n || !(q > 0 && q <= 1e5) || !(ug > 0 && ug <= 1e5)) return null;
  const num = v => Math.max(0, Math.min(20000, sNum(v))), per = {k: num(P.k), p: num(P.p), c: num(P.c), f: num(P.f)}; FD_XK.forEach(x => { if (P[x] != null) per[x] = Math.max(0, Math.min(1e6, sNum(P[x]))); });
  const o = {n, per, q, ul: sStr(e.ul, 60).trim() || 'g', ug}, b = sStr(e.b, 40).trim(), ref = sStr(e.ref, 100); if (b) o.b = b;
  if (ref === 'q') { o.ref = 'q'; o.qa = 1; } else if (/^[gkor]:[A-Za-z0-9_-]{1,95}$/.test(ref)) o.ref = ref;
  if (/^[a-e]$/.test(e.ns || '')) o.ns = e.ns; const nv = sInt(e.nv, 0, 0, 4); if (nv) o.nv = nv; return o;
}
function cleanDish(x, rec) {
  const it = sArr(x.it, 100).map(cleanFood).filter(Boolean); if (!it.length) return null;
  const o = {n: sStr(x.n, 50).trim() || (rec ? T('Recette', 'Recipe') : T('Repas', 'Meal')), it}; if (!rec) return o;
  o.srv = Math.max(1, Math.min(100, Math.round(sNum(x.srv, 1) * 10) / 10)); const w = sNum(x.w); if (w >= 1 && w <= 1e5) { o.w = w; if (x.wu === 'lb') o.wu = 'lb'; }
  const st = sStr(x.st, 4000).trim(); if (st) o.st = st; if (SH_PH.test(x.ph || '')) o.ph = x.ph; return o;
}
function cleanShare(d) {
  d = safeIn(d); if (!d || typeof d !== 'object' || !['r', 'f', 't', 's', 'c', 'm'].includes(d.k)) return null;
  const out = {v: 1, k: d.k, from: sStr(d.from, 40).trim(), f: sStr(d.f, 60).trim()};
  if (d.k === 'r' || d.k === 'f') out.items = sArr(d.items, 40).map(r => ({name: sStr(r.name, 80).trim() || 'Routine', exercises: sArr(r.exercises, 80).map(cleanEx).filter(Boolean)})).filter(r => r.exercises.length);
  else if (d.k === 'c' || d.k === 'm') out.items = sArr(d.items, 1).map(x => cleanDish(x, d.k === 'c')).filter(Boolean);
  else out.items = sArr(d.items, 20).map(d.k === 't' ? cleanTimer : cleanStretch).filter(Boolean);
  return out.items.length ? out : null;
}

