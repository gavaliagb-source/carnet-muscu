/* ===================== Photos (profil et progrès) ===================== */
/* La photo de profil est petite (dans les réglages). Les photos de progrès sont gardées dans une base locale du téléphone (IndexedDB) :
   elles ne partent dans aucune sauvegarde, elles restent privées sur ce téléphone. */
function shrinkImg(file, max, q) {
  if (/hei[cf]/i.test(file.type || '') || /\.hei[cf]$/i.test(file.name || '')) { // photo HEIC (iPhone) : le navigateur ne sait pas toujours la lire, on essaie quand même
    if (typeof createImageBitmap === 'function') return createImageBitmap(file).then(b => { const k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); }).catch(() => { throw new Error(T('Ce format de photo (HEIC) ne peut pas être lu ici. Choisis une autre photo ou une capture d\'écran.', 'This photo format (HEIC) cannot be read here. Pick another photo or a screenshot.')); });
  }
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', q)); };
    im.onerror = () => { URL.revokeObjectURL(url); ko(new Error(T('Image illisible', 'Unreadable image'))); };
    im.src = url;
  });
}
/* Recadrer la photo de profil : glisser pour déplacer, pincer ou curseur pour zoomer */
let CR = null;
async function avCrop(file) {
  let src; try { src = await shrinkImg(file, 1400, .9); } catch (e) { toast('⚠️ ' + e.message); return; }
  const im = new Image(); im.onload = () => {
    const V = Math.min(300, window.innerWidth - 60); CR = {im, V, z: 1, s0: Math.max(V / im.width, V / im.height)}; CR.ox = (V - im.width * CR.s0) / 2; CR.oy = (V - im.height * CR.s0) / 2;
    modal(`<h2 style="margin-top:0">${T('Recadre ta photo', 'Crop your photo')}</h2><p class="small muted" style="margin:0 0 10px">${T('Glisse pour déplacer, pince ou utilise le curseur pour zoomer.', 'Drag to move, pinch or use the slider to zoom.')}</p>
      <div class="crbox" id="crbox" style="width:${V}px;height:${V}px"><img id="crimg" src="${src}" alt="" draggable="false"><span class="crmask"></span></div>
      <input type="range" id="crz" min="1" max="4" step="0.01" value="1" style="width:100%;margin:14px 0 4px" aria-label="Zoom">
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn" style="flex:1" data-act="close">${T('Annuler', 'Cancel')}</button><button class="btn primary" style="flex:2" data-act="cr-ok">${T('Utiliser cette photo', 'Use this photo')}</button></div>`, {id: 'crop'});
    setTimeout(crSetup, 30); };
  im.src = src;
}
function crApply() { const c = CR, img = document.getElementById('crimg'); if (!c || !img) return; const sc = c.s0 * c.z, w = c.im.width * sc, h = c.im.height * sc;
  c.ox = Math.min(0, Math.max(c.V - w, c.ox)); c.oy = Math.min(0, Math.max(c.V - h, c.oy)); img.style.width = w + 'px'; img.style.height = h + 'px'; img.style.transform = `translate(${c.ox}px,${c.oy}px)`; }
function crZoom(z, cx, cy) { const c = CR; if (!c) return; z = Math.max(1, Math.min(4, z)); cx = cx == null ? c.V / 2 : cx; cy = cy == null ? c.V / 2 : cy; const k = z / c.z; c.ox = cx - (cx - c.ox) * k; c.oy = cy - (cy - c.oy) * k; c.z = z; const r = document.getElementById('crz'); if (r) r.value = z; crApply(); }
function crSetup() {
  const box = document.getElementById('crbox'), r = document.getElementById('crz'); if (!box || !CR) return; crApply(); const P = new Map(); let pd = 0, pz = 1;
  box.addEventListener('pointerdown', e => { box.setPointerCapture(e.pointerId); P.set(e.pointerId, {x: e.clientX, y: e.clientY}); if (P.size === 2) { const [a, b] = [...P.values()]; pd = Math.hypot(a.x - b.x, a.y - b.y); pz = CR.z; } e.preventDefault(); });
  box.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; e.preventDefault();
    if (P.size === 1) { CR.ox += e.clientX - p.x; CR.oy += e.clientY - p.y; P.set(e.pointerId, {x: e.clientX, y: e.clientY}); crApply(); return; }
    P.set(e.pointerId, {x: e.clientX, y: e.clientY}); const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y), rc = box.getBoundingClientRect(); if (pd) crZoom(pz * d / pd, (a.x + b.x) / 2 - rc.left, (a.y + b.y) / 2 - rc.top); });
  const up = e => { P.delete(e.pointerId); if (P.size < 2) pd = 0; }; box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('wheel', e => { e.preventDefault(); const rc = box.getBoundingClientRect(); crZoom(CR.z * (e.deltaY < 0 ? 1.1 : .9), e.clientX - rc.left, e.clientY - rc.top); }, {passive: false});
  if (r) r.addEventListener('input', () => crZoom(+r.value));
}
function crDone() {
  const c = CR; if (!c) return; const sc = c.s0 * c.z, k = document.createElement('canvas'); k.width = k.height = 320;
  k.getContext('2d').drawImage(c.im, -c.ox / sc, -c.oy / sc, c.V / sc, c.V / sc, 0, 0, 320, 320); CR = null;
  S.settings.avatar = k.toDataURL('image/jpeg', .85); save(); closeAll(); render(); toast(T('Photo de profil changée', 'Profile photo changed')); if (frOn()) frQueue(true);
}
function pickImage(cb, front) {
  window._pimgCb = cb; window._pimgFront = !!front;
  modal(`<h2>${T('Ajouter une photo', 'Add a photo')}</h2><div class="menu"><button class="btn block" data-act="pimg-cam">📷 ${T('Prendre une photo', 'Take a photo')}</button><button class="btn block" data-act="pimg-alb">🖼️ ${T('Choisir dans l\'album', 'Choose from album')}</button><button class="btn block" data-act="close">${T('Annuler', 'Cancel')}</button></div>`);
}
let phDB = null;
function phOpen() { if (phDB) return Promise.resolve(phDB); return new Promise((ok, ko) => { const r = indexedDB.open('carnet-muscu-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => { phDB = r.result; ok(phDB); }; r.onerror = () => ko(r.error); }); }
const phTx = (mode, fn) => phOpen().then(db => new Promise((ok, ko) => { const t = db.transaction('p', mode), st = t.objectStore('p'), r = fn(st); t.oncomplete = () => ok(r && r.result); t.onerror = () => ko(t.error); }));
const phPut = (id, data) => phTx('readwrite', st => st.put(data, id));
const phGet = id => phTx('readonly', st => st.get(id));
const phDel = id => phTx('readwrite', st => st.delete(id));
const phCache = {};
async function phSrc(id) { if (phCache[id]) return phCache[id]; try { const d = await phGet(id); if (d) phCache[id] = d; return d || ''; } catch (e) { return ''; } }
function phFill() { document.querySelectorAll('img[data-ph]').forEach(async im => { if (!im.src || im.src === location.href) { const d = await phSrc(im.dataset.ph); if (d) im.src = d; } }); }
/* Photos d'une séance en grand : on glisse de l'une à l'autre */
function phView(hid, id, src) {
  const h = S.history.find(x => x.id === hid), L = hPhs(h); if (!L.length) { if (src) modal(`<img src="${src}" alt="" style="width:100%;border-radius:14px;display:block">`); return; }
  const i0 = Math.max(0, L.indexOf(id));
  modal(`<div class="row between"><b>${esc(h.routineName || T('Séance', 'Workout'))}</b><span class="row" style="gap:10px">${L.length > 1 ? `<span class="small muted" id="phvn">${i0 + 1} / ${L.length}</span>` : ''}<button class="btn sm" data-act="close">✕</button></span></div>
    <div class="phv" id="phv">${L.map(x => `<img data-ph="${x}" alt="">`).join('')}</div>
    ${L.length > 1 ? `<div class="phvd">${L.map((x, i) => `<i class="${i === i0 ? 'on' : ''}"></i>`).join('')}</div>` : ''}`);
  phFill();
  setTimeout(() => { const v = $('#phv'); if (!v) return; v.scrollLeft = i0 * v.clientWidth;
    v.addEventListener('scroll', () => { const i = Math.round(v.scrollLeft / Math.max(1, v.clientWidth)), n = $('#phvn'); if (n) n.textContent = `${i + 1} / ${L.length}`; document.querySelectorAll('.phvd i').forEach((d, j) => d.classList.toggle('on', j === i)); }, {passive: true}); }, 30);
}
/* Photo attachée à une séance (h.ph = id de l'image dans IndexedDB) */
function addSessionPhoto(hid) {
  pickImage(async f => {
    try {
      const hh = S.history.find(x => x.id === hid); if (!hh) return;
      toast(T('⏳ Ajout de la photo…', '⏳ Adding photo…'));
      const d = await shrinkImg(f, 1280, .78), id = 'hp' + uid();
      await phPut(id, d); phCache[id] = d;
      const L = hPhs(hh); if (L.length >= PH_SESS) { toast(T(`Maximum ${PH_SESS} photos par séance`, `Up to ${PH_SESS} photos per workout`)); phDel(id).catch(() => {}); return; }
      if (!hh.ph) hh.ph = id; else hh.phx = [...(hh.phx || []), id]; save(); cpQueue(2000);
      const box = $('#sessph'); if (box) box.innerHTML = sessPhBox(hid);
      if (cur().v === 'profile') render();
      if (gdOn()) gdQueue(4000);
      if (frOn() && !(FRS().hide || []).includes(hid)) { frPublish(true); toast(T('📸 Photo ajoutée · tes amis la verront avec ta séance', '📸 Photo added · your friends will see it with your workout')); }
      else toast(T('📸 Photo ajoutée à ta séance', '📸 Photo added to your workout'));
    } catch (e) { toast('⚠️ ' + e.message); }
  });
}
function sessPhBox(hid) {
  const hh = S.history.find(x => x.id === hid); if (!hh) return '';
  const L = hPhs(hh);
  if (!L.length) return `<button class="btn block" data-act="hist-ph" data-hid="${hid}" style="margin-bottom:8px">📷 ${T('Ajouter une photo à ta séance', 'Add a photo to your workout')}</button>`;
  setTimeout(phFill, 0);
  return `<div class="sphg n${L.length}">${L.map(id => `<span class="sph"><img data-ph="${id}" alt="" data-act="sph-big" data-hid="${hid}" data-id="${id}"><button class="sphx" data-act="sph-rm" data-hid="${hid}" data-id="${id}" aria-label="${T('Retirer', 'Remove')}">✕</button></span>`).join('')}</div>
    ${L.length < PH_SESS ? `<button class="btn block" data-act="hist-ph" data-hid="${hid}" style="margin-bottom:8px">📷 ${T('Ajouter une photo', 'Add a photo')} (${L.length} / ${PH_SESS})</button>` : ''}`;
}
async function addProgressPhoto() {
  pickImage(async f => {
    try {
      toast(T('⏳ Ajout de la photo…', '⏳ Adding photo…'));
      const d = await shrinkImg(f, 1280, .78), id = 'ph' + uid();
      await phPut(id, d); phCache[id] = d;
      S.photos = S.photos || []; S.photos.push({id, d: dkey(new Date())}); save(); render(); cpQueue(2000);
      toast(T('📸 Photo ajoutée', '📸 Photo added')); if (gdOn()) gdQueue(4000);
    } catch (e) { toast('⚠️ ' + e.message); }
  });
}
let phPage = 30;
function phAll() {
  const L = allPh().sort((a, b) => b.d.localeCompare(a.d)), n = Math.min(L.length, phPage);
  modal(`<div class="row between"><h2 style="margin:0">${T('Photos de progrès', 'Progress photos')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="muted small" style="margin:4px 0 10px">${L.length} ${T('photos', 'photos')} · ${T(`les ${PH_MAX} plus récentes sont sauvegardées dans ton compte; les autres restent sur ce téléphone.`, `the ${PH_MAX} most recent are backed up to your account; the others stay on this phone.`)}</p>
    <div class="phgrid">${L.slice(0, n).map(p => `<button class="phth" data-act="ph-view" data-id="${p.id}"><img data-ph="${p.id}" alt="" loading="lazy">${frPhShared(p.id) ? '<i class="phsh">👥</i>' : ''}<span>${new Date(p.d + 'T12:00').toLocaleDateString(LOC(), {day: 'numeric', month: 'short', year: '2-digit'})}</span></button>`).join('')}</div>
    ${L.length > n ? `<button class="btn block" data-act="ph-more" style="margin-top:10px">${T(`Voir ${Math.min(30, L.length - n)} de plus`, `Show ${Math.min(30, L.length - n)} more`)}</button>` : ''}`, {id: 'phall'});
  setTimeout(phFill, 0);
}
const allPh = () => { const L = (S.photos || []).slice(), have = new Set(L.map(x => x.id)); S.history.forEach(h => hPhs(h).forEach(id => { if (!have.has(id)) L.push({id, d: dkey(new Date(h.date)), ses: h.id}); })); return L; };
function photoView(id) {
  const p = allPh().find(x => x.id === id); if (!p) return;
  const w = S.body.filter(b => b.w != null && b.d <= p.d).sort((a, b) => a.d.localeCompare(b.d)).pop();
  modal(`<div class="row between"><b>${new Date(p.d + 'T12:00').toLocaleDateString(LOC(), {day: 'numeric', month: 'long', year: 'numeric'})}${w ? ` · ${DN(w.w)} ${U()}` : ''}</b><button class="btn sm" data-act="close">✕</button></div>
    <img data-ph="${id}" alt="" data-act="ph-full" style="width:100%;height:52vh;object-fit:contain;border-radius:14px;margin-top:10px;display:block;background:var(--card2);cursor:zoom-in">
    <label>${T('Date', 'Date')}</label><input type="date" value="${p.d}" data-phd="${id}">
    <div class="row" style="margin-top:10px"><button class="btn" style="flex:1" data-act="ph-cmp" data-id="${id}">⇄ ${T('Comparer', 'Compare')}</button><button class="btn danger" style="flex:1" data-act="ph-del" data-id="${id}">🗑 ${T('Supprimer', 'Delete')}</button></div>
    ${frPhShared(id) ? `<button class="btn block" data-act="ph-share" data-id="${id}" style="margin-top:8px">🔒 ${T('Ne plus partager avec mes amis', 'Stop sharing with my friends')}</button><p class="muted small center" style="margin:6px 0 0">👥 ${T('Tes amis voient cette photo', 'Your friends see this photo')}</p>`
      : `<button class="btn block" data-act="ph-share" data-id="${id}" style="margin-top:8px">👥 ${T('Partager avec mes amis', 'Share with my friends')}</button>`}`);
  phFill();
}
function photoCompare(a) {
  const L = allPh().sort((x, y) => x.d.localeCompare(y.d)); if (L.length < 2) { toast(T('Ajoute au moins 2 photos pour comparer', 'Add at least 2 photos to compare')); return; }
  const A = a ? L.find(x => x.id === a) : L[0], B = L.filter(x => x.id !== A.id).pop();
  const lab = p => new Date(p.d + 'T12:00').toLocaleDateString(LOC(), {day: 'numeric', month: 'short', year: '2-digit'});
  const opt = (sel, k) => `<select data-phc="${k}">${L.map(x => `<option value="${x.id}" ${x.id === sel.id ? 'selected' : ''}>${lab(x)}</option>`).join('')}</select>`;
  closeAll();
  modal(`<div class="row between"><h2 style="margin:0">⇄ ${T('Avant / après', 'Before / after')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <div class="grid2" style="margin-top:10px"><div>${opt(A, 'a')}<img id="phca" data-ph="${A.id}" alt="" style="width:100%;border-radius:12px;margin-top:6px"></div><div>${opt(B, 'b')}<img id="phcb" data-ph="${B.id}" alt="" style="width:100%;border-radius:12px;margin-top:6px"></div></div>
    <p class="muted small" style="text-align:center" id="phcd"></p>`);
  const upd = async () => { for (const k of ['a', 'b']) { const id = document.querySelector(`[data-phc="${k}"]`).value, im = $('#phc' + k); im.dataset.ph = id; im.src = await phSrc(id); }
    const pa = L.find(x => x.id === document.querySelector('[data-phc="a"]').value), pb = L.find(x => x.id === document.querySelector('[data-phc="b"]').value);
    const days = Math.round(Math.abs(new Date(pb.d) - new Date(pa.d)) / 864e5), wOf = p => (S.body.filter(b => b.w != null && b.d <= p.d).sort((x, y) => x.d.localeCompare(y.d)).pop() || {}).w;
    const wa = wOf(pa), wb = wOf(pb); $('#phcd').textContent = `${days} ${T('jours d\'intervalle', 'days apart')}${wa != null && wb != null ? ` · ${wb - wa > 0 ? '+' : ''}${dec1(wb - wa)} ${U()}` : ''}`; };
  document.querySelectorAll('[data-phc]').forEach(s => s.addEventListener('change', upd)); upd();
}
let phPullT = 0;
/* Carte « Corps » sur le profil */
function bodyCard() {
  const ws = S.body.filter(b => b.w != null).sort((a, b) => a.d.localeCompare(b.d)), last = ws[ws.length - 1];
  const m30 = last && ws.filter(b => new Date(last.d) - new Date(b.d) <= 30 * 864e5)[0];
  const diff = last && m30 && m30 !== last ? last.w - m30.w : null;
  const pts = ws.slice(-20).map(b => +b.w), mn = Math.min(...pts), mx = Math.max(...pts);
  const spark = pts.length > 1 ? `<svg viewBox="0 0 100 30" preserveAspectRatio="none" style="width:100%;height:38px;display:block;margin-top:6px"><polyline fill="none" stroke="var(--accent)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" points="${pts.map((v, i) => `${i / (pts.length - 1) * 100},${mx === mn ? 15 : 28 - (v - mn) / (mx - mn) * 26}`).join(' ')}"/></svg>` : '';
  const nPh = allPh().length;
  return `<div class="card wcard"><div class="row between"><div><span class="muted small">${T('Poids', 'Weight')}</span><br>${last ? `<b style="font-size:22px">${dec1(last.w)} ${U()}</b>${diff != null ? ` <span class="small" style="color:${diff > 0 ? 'var(--warm)' : '#4ade80'}">${diff > 0 ? '+' : ''}${dec1(diff)} ${T('en 30 j', 'in 30 d')}</span>` : ''}` : `<span class="muted">${T('Pas encore entré', 'Not entered yet')}</span>`}</div>
    <button class="btn sm primary" data-act="bw-quick">＋ ${T('Poids', 'Weight')}</button></div>${spark}
    <button class="btn sm block wcgo" data-act="go" data-v="measures">${T('Mesures, nutrition et photos', 'Measurements, nutrition & photos')}${nPh ? ' (' + nPh + ')' : ''}${ic('chevr', 16)}</button></div>`;
}
function bwQuick() {
  const ws = S.body.filter(b => b.w != null).sort((a, b) => a.d.localeCompare(b.d)), last = ws[ws.length - 1];
  modal(`<h2>⚖️ ${T('Ajouter mon poids', 'Add my weight')}</h2>
    <label>${T('Poids', 'Weight')} (${U()})</label><input id="bwq" inputmode="decimal" placeholder="${last ? esc(last.w) : ''}" autofocus>
    <label>Date</label><input type="date" id="bwqd" value="${dkey(new Date())}">
    <button class="btn primary block" data-act="bw-quick-ok" style="margin-top:14px">${T('Enregistrer', 'Save')}</button>`);
  setTimeout(() => { const i = $('#bwq'); if (i) i.focus(); }, 80);
}


