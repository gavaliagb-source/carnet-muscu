/* ===================== Amis =====================
   Chaque personne publie une petite « carte » (résumé de ses dernières séances) dans SON Google Drive,
   partagée par lien en lecture seule. Le code ami = l'identifiant de ce fichier.
   L'appli des amis lit cette carte avec une clé API (lecture seule, limitée au site). Aucun serveur.
   Jamais dans la carte : poids corporel, mensurations, photos de progrès, sauvegarde complète. */
const GKEY = 'AIzaSyBulF_TmjnuNO2-fJTWI1u9ZuyJd2k_yUE'; // clé API Google (lecture seule, limitée au site et à l'API Drive)
const FRFILE = 'carnet-muscu-ami.json', FRCACHE = 'carnet-muscu-amis', FRSCOPE = 'https://www.googleapis.com/auth/drive.file';
const FRS = () => { const fr = S.settings.fr = S.settings.fr || {list: [], re: [], hide: []}; /* 12.17.7 : un même ami gardé une seule fois */ if (Array.isArray(fr.list) && fr.list.length > 1 && new Set(fr.list.map(f => f.c)).size !== fr.list.length) { const seen = new Set(); fr.list = fr.list.filter(f => !seen.has(f.c) && seen.add(f.c)); } return fr; };
const frOn = () => !mdrBan() && !!(S.settings.fr && S.settings.fr.on && S.settings.fr.file);
const frTokOk = () => { try { const t = JSON.parse(localStorage.getItem(GDKEY) || 'null'); return !!(t && t.exp > Date.now() + 60000 && (t.sc || '').includes(FRSCOPE)); } catch (e) { return false; } };
let frData = (() => { try { const o = JSON.parse(localStorage.getItem(FRCACHE) || '{}'), out = {}; Object.keys(o).forEach(k => { const x = o[k] || {}, d = cardIn(x.d, x.d && x.d.h); if (d) out[k] = {...x, d, live: safeLive(x.live)}; }); return out; } catch (e) { return {}; } })(), frBusy = false, frPubT = null, frLastLoad = 0;
const frMyCode = () => { const fr = FRS(); return fr.fb && fr.code ? fr.code : fr.file; };
const APP_URL = 'https://gavaliagb-source.github.io/carnet-muscu/';
const frMsg = () => { const k = myH() ? '@' + myH() : frMyCode(); return T(`Ajoute-moi en ami sur Runelift : touche ce lien et accepte.\n${APP_URL}#ami=${k}`, `Add me as a friend on Runelift: tap this link and accept.\n${APP_URL}#ami=${k}`); };
function frAgo(iso) {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 60) return T(`il y a ${Math.max(1, m)} min`, `${Math.max(1, m)} min ago`);
  if (m < 1440) return T(`il y a ${Math.round(m / 60)} h`, `${Math.round(m / 60)} h ago`);
  const d = Math.round(m / 1440); return d === 1 ? T('hier', 'yesterday') : d < 7 ? T(`il y a ${d} jours`, `${d} days ago`) : dateFr(iso);
}
function frAvatar() {
  const a = S.settings.avatar; if (!a) return Promise.resolve('');
  return new Promise(ok => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'), s = Math.min(im.width, im.height); g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 160, 160); ok(c.toDataURL('image/jpeg', .75)); }; im.onerror = () => ok(''); im.src = a; });
}
/* Résumé d'une séance pour les amis */
/* Meilleur 1RM estimé d'un exercice avant la séance n° i (index calculé une fois, puis recherche rapide) */
let bbMemo = null;
function bestBefore(name, i) {
  const k = DV + '|' + S.history.length + '|' + (S.history.length && S.history[S.history.length - 1].id);
  if (!bbMemo || bbMemo.k !== k) { const m = new Map(); S.history.forEach((h, idx) => h.exercises.forEach(e => { const ws = work(e.sets); if (!ws.length) return; const v = Math.max(...ws.map(s => e1rm(s.w, s.r))), nn = exerciseKey(e.name); let a = m.get(nn); if (!a) m.set(nn, a = []); a.push([idx, Math.max(v, a.length ? a[a.length - 1][1] : -Infinity)]); })); bbMemo = {k, m}; }
  const a = bbMemo.m.get(exerciseKey(name)); if (!a) return null;
  let lo = 0, hi = a.length - 1, r = -1; while (lo <= hi) { const mid = (lo + hi) >> 1; if (a[mid][0] < i) { r = mid; lo = mid + 1; } else hi = mid - 1; }
  return r < 0 ? null : a[r][1];
}
function frSess(hs, i) {
  const fr = FRS(), before = S.history.slice(0, i), rt = hs.routineId && S.routines.find(r => r.id === hs.routineId);
  let pr = 0;
  const ex = hs.exercises.map(e => {
    const ws = work(e.sets); if (!ws.length) return null;
    const o = {n: e.name, ns: ws.length}, rg = sRg(e.rg) || rgOf(rt && (rt.exercises || []).find(x => exerciseKey(x.name) === exerciseKey(e.name)));
    if (ws.some(s => s.u === 'c')) { o.k = 'c'; o.r = ws.reduce((a, s) => a + (+s.r || 0), 0); o.st = ws.reduce((a, s) => a + (+s.st || 0), 0); o.kc = ws.reduce((a, s) => a + (+s.kc || 0), 0); return o; }
    if (ws.some(s => s.u === 's')) { o.k = 's'; o.r = Math.max(...ws.map(s => +s.r || 0)); return o; }
    if (rg) o.rg = rg;
    const best = ws.reduce((b, s) => e1rm(s.w, s.r) > e1rm(b.w, b.r) ? s : b, ws[0]);
    if (e1rm(best.w, best.r) > 0) {
      if (!fr.noW) { o.w = +best.w; o.r = +best.r; o.u = U(); }
      const pb = bestBefore(e.name, i);
      if (pb != null && e1rm(best.w, best.r) > pb) { pr++; o.pr = 1; }
    } else o.r = Math.max(...ws.map(s => +s.r || 0));
    return o;
  }).filter(Boolean);
  const vol = fr.noW ? 0 : Math.round(hs.exercises.reduce((a, e) => a + work(e.sets).filter(x => x.u !== 'c' && x.u !== 's').reduce((t, x) => t + (+x.w || 0) * (+x.r || 0), 0), 0));
  return {id: hs.id, ...(hs.sh ? {sh: hs.sh} : {}), n: hs.routineName || T('Séance', 'Workout'), d: hs.date, dur: hs.duration || 0, ex, pr, ...(vol > 0 ? {v: vol, vu: U()} : {})};
}
function frStSess() {
  const hide = new Set(FRS().hide || []);
  return (S.stretchLog || []).filter(x => !hide.has(x.id) && new Date(x.date) > Date.now() - 45 * 864e5).slice(-10).map(x => { const rt = stAll().find(r => r.id === x.rid);
    return {id: x.id || ('st' + x.date), ...(x.sh ? {sh: x.sh} : {}), st: 1, n: x.name || T('Étirements', 'Stretching'), d: x.date, dur: Math.max(1, Math.round((+x.sec || 0) / 60)), pr: 0, ex: rt ? rt.items.slice(0, 20).map(it => ({n: stName(it), ns: stSets(it), r: stK(it) === 'reps' ? stRepsN(it) : (+it.sec || 30), k: 's'})) : []}; });
}
const frPhShared = id => !!(S.settings.fr && (S.settings.fr.ph || []).includes(id));
const frSmallC = new Map();
function frSmall(src) { const k = src.length + ':' + src.slice(-40); if (frSmallC.has(k)) return Promise.resolve(frSmallC.get(k)); return frSmall0(src).then(v => { if (v) frSmallC.set(k, v); return v; }); }
function frSmall0(src) { return new Promise(ok => { const im = new Image(); im.onload = () => { const k = Math.min(1, 640 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', .72)); }; im.onerror = () => ok(''); im.src = src; }); }
async function frPhotos() {
  const ids = (FRS().ph || []).filter(id => allPh().some(p => p.id === id)), out = [];
  for (const p of allPh().filter(x => ids.includes(x.id)).slice(-8)) { const d = await phSrc(p.id); if (d) { const img = await frSmall(d); if (img) out.push({id: p.id, d: p.d, img}); } }
  return out;
}
async function frSessWithPh(idx) {
  const out = idx.map(([x, i]) => frSess(x, i)), withPh = idx.filter(([x]) => x.ph).slice(-8).map(([x]) => x.id);
  for (const o of out) { if (!withPh.includes(o.id)) continue; const hh = S.history.find(x => x.id === o.id), d = await phSrc(hh.ph); if (d) { const img = await frSmall(d); if (img) o.img = img; } }
  return out;
}
async function frCardBody() {
  const fr = FRS(), hide = new Set(fr.hide || []);
  const idx = S.history.map((x, i) => [x, i]).filter(([x]) => !hide.has(x.id) && new Date(x.date) > Date.now() - 45 * 864e5).slice(-15);
  return JSON.stringify({app: 'carnet-muscu', v: 1, name: myNm(), h: myH(), av: await frAvatar(), wk: streakWeeks(), hu: frHu(), up: new Date().toISOString(),
    s: [...await frSessWithPh(idx), ...frStSess()], p: await frPhotos(), re: (fr.re || []).slice(-150), ...frSocial(), ...(fr.fbPtr ? {fb: fr.fbPtr} : {})});
}
async function frApi(url, opt = {}) {
  const r = await fetch(url, {...opt, headers: {Authorization: 'Bearer ' + gdTok(), ...(opt.headers || {})}});
  if (r.status === 401 || r.status === 403) { if (r.status === 401) try { localStorage.removeItem(GDKEY); } catch (e) {} throw new Error('auth'); }
  if (r.status === 404) throw new Error('404');
  if (!r.ok) throw new Error('Google Drive ' + r.status);
  return r;
}
/* Publie (ou met à jour) ma carte. touch = appelé par un toucher : on peut ouvrir la fenêtre Google si besoin. */
async function frPublish(touch) { const fr0 = FRS(); if (fr0.fb) return fbPublish(touch); return frPublishDrive(touch); }
async function frPublishDrive(touch) {
  const fr = FRS(); if (!fr.on) return;
  if (frBusy) { frAgain = true; return; }
  if (!frTokOk()) { if (!touch) { fr.pending = true; saveLocal(); return; } try { await gdAuth(false); } catch (e) { fr.pending = true; saveLocal(); return; } if (!frTokOk()) { fr.pending = true; saveLocal(); return; } }
  if (!navigator.onLine) { fr.pending = true; saveLocal(); return; }
  frBusy = true;
  try {
    const body = await frCardBody();
    try {
      if (!fr.file) throw new Error('404');
      await frApi(`https://www.googleapis.com/upload/drive/v3/files/${fr.file}?uploadType=media`, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body});
    } catch (e) {
      if (e.message !== '404') throw e;
      /* Avant d'en créer une nouvelle (ce qui changerait mon code ami), on cherche ma carte existante */
      try {
        const q = encodeURIComponent(`name='${FRFILE}' and trashed=false`), r0 = await frApi(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,createdTime)&orderBy=createdTime&pageSize=5`), fs = (await r0.json()).files || [];
        const keep = fs.find(x => x.id === fr.file) || fs[0];
        if (keep) { await frApi(`https://www.googleapis.com/upload/drive/v3/files/${keep.id}?uploadType=media`, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body}); fr.file = keep.id; fr.pending = false; fr.err = ''; fr.last = new Date().toISOString(); frBusy = false; saveLocal(); if (cur().v === 'friends') render(); return; }
      } catch (e2) { if (e2.message === 'auth') throw e2; }
      const fd = new FormData();
      fd.append('metadata', new Blob([JSON.stringify({name: FRFILE, description: T('Carte Amis de Runelift (résumé de tes séances partagé avec tes amis). Ne pas supprimer.', 'Runelift friends card (workout summary shared with your friends). Do not delete.')})], {type: 'application/json'}));
      fd.append('file', new Blob([body], {type: 'application/json'}));
      const r = await frApi('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {method: 'POST', body: fd});
      const id = (await r.json()).id;
      await frApi(`https://www.googleapis.com/drive/v3/files/${id}/permissions`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({role: 'reader', type: 'anyone'})});
      fr.file = id;
    }
    fr.pending = false; fr.err = ''; fr.last = new Date().toISOString(); fr.sig = frSig();
  } catch (e) { fr.pending = true; fr.err = e.message === 'auth' ? '' : e.message; }
  frBusy = false; saveLocal();
  if (frAgain) { frAgain = false; setTimeout(() => frPublish(false), 300); }
  if (cur().v === 'friends') render();
}
/* À l'ouverture de l'appli : si ma carte n'est pas à jour (séance plus récente que la carte), on la republie */
const frSig = () => S.history.length + '|' + (S.history.length ? S.history[S.history.length - 1].id : '');
let frAgain = false, fbPubW = null;
function frAutoPub() { try { const fr = FRS(); if (!frOn()) return; const lastS = S.history.length ? S.history[S.history.length - 1].date : ''; if (!fr.pending && ((fr.last && lastS > fr.last) || fr.sig !== frSig())) fr.pending = true; if (fr.pending && (fr.fb || frTokOk())) frPublish(false); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(frAutoPub, 1500); });
setTimeout(frAutoPub, 3000);
window.addEventListener('online', () => setTimeout(frAutoPub, 2000));
setInterval(frAutoPub, 120000);
function frQueue(touch) { clearTimeout(frPubT); frPubT = setTimeout(() => frPublish(touch), touch ? 0 : 1500); }

