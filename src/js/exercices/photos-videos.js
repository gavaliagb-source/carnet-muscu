/* ===================== Mes photos et vidéos d'exercices ===================== */
const EXM = {img: {}, ready: false};
function exmDb() { return new Promise((ok, ko) => { try { const r = indexedDB.open('rl-media', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); } catch (e) { ko(e); } }); }
async function exmLoad() {
  try {
    const db = await exmDb(), req = db.transaction('img').objectStore('img').openCursor();
    const legacy = await new Promise((resolve, reject) => {
      const rows = [];
      req.onsuccess = () => {
        const c = req.result;
        if (c) { rows.push([c.key, c.value]); c.continue(); }
        else resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
    db.close();
    for (const [key, value] of legacy) {
      EXM.img[key] = value;
      if (!Object.hasOwn(S.exerciseMedia || {}, exerciseKey(key))) await exmPut(key, value);
    }
    await Promise.all(Object.values(S.exerciseMedia || {}).filter(Boolean).map(phSrc));
    if (legacy.length || Object.keys(S.exerciseMedia || {}).length) render();
  } catch (e) { console.warn('exercise media', e); }
  finally { EXM.ready = true; }
}
async function exmPut(k, v) {
  const key = exerciseKey(k), id = v ? 'he' + uid() : null;
  if (id) { await phPut(id, v); phCache[id] = v; }
  const map = S.exerciseMedia || (S.exerciseMedia = {});
  const old = map[key];
  map[key] = id;
  save();
  if (old) { cpGone(old); phDel(old).catch(() => {}); delete phCache[old]; }
  if (id) cpQueue(1500);
}
const exMediaImg = name => {
  const key = exerciseKey(name || ''), map = S.exerciseMedia || {};
  return Object.hasOwn(map, key) ? phCache[map[key]] || '' : EXM.img[norm(name || '')] || imgOk(exercisePreference(S.exImgUrl, name || '')) || xsImg(name); /* 12.150.0 : exercice d'un joueur ; 12.105.0 : image donnée par l'IA */
};
/* Lien vidéo perso : rangé sous l'identité de l'exercice (lib:id), comme la photo perso. Avant, la clé était le nom affiché :
   le lien « disparaissait » en changeant de langue ou avec un autre nom du même exercice. Les anciennes clés restent lisibles. */
const exYt = name => exercisePreference(S.exYt, name || '') || '';
function exYtSet(name, url) {
  const map = S.exYt = S.exYt && typeof S.exYt === 'object' ? S.exYt : {};
  const key = exerciseKey(name), id = exerciseId(name), k0 = norm(name);
  for (const k of Object.keys(map)) if (k === key || k === k0 || (id && exerciseId(k) === id)) delete map[k];
  if (url) map[key] = url;
}
const ytOk = u => { const v = String(u || '').trim(); if (!/^https?:\/\/[^\s/]+\.[^\s]{2,}/i.test(v) || v.length > 500) return false; try { const x = new URL(v); return x.protocol === 'https:' || x.protocol === 'http:'; } catch (e) { return false; } }; // n'importe quel lien web (YouTube, TikTok, Instagram…)
/* Photo choisie : réduite à 600 px (JPEG), un GIF léger garde son animation */
function exmPick(name, cb) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return;
    const done = v => exmPut(norm(name), v).then(() => { toast(T('Image enregistrée', 'Image saved')); if (cb) cb(); render(); }, () => toast(T('⚠️ Image non enregistrée', '⚠️ Image not saved')));
    if (/gif/i.test(f.type) && f.size < 1.5e6) { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(f); return; }
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => { const k = Math.min(1, 600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); done(c.toDataURL('image/jpeg', .85)); };
    im.onerror = () => { URL.revokeObjectURL(url); toast(T('⚠️ Image illisible', '⚠️ Unreadable image')); };
    im.src = url; };
  inp.click();
}
function exmBox(name) {
  const own = exMediaImg(name), yt = exYt(name);
  return `<div class="exmbox"><label>${T('Ma photo et ma vidéo', 'My photo and video')}</label>
    <div class="row wrap" style="gap:8px"><button class="btn sm" data-act="exm-pick" data-n="${esc(name)}">${ic('camera', 16)} ${own ? T('Changer ma photo', 'Change my photo') : T('Ajouter ma photo', 'Add my photo')}</button>${own ? `<button class="btn sm" data-act="exm-rm" data-n="${esc(name)}">${T('Retirer ma photo', 'Remove my photo')}</button>` : ''}${yt ? `<a class="btn sm" href="${esc(yt)}" target="_blank" rel="noopener">${ic('play', 16)} ${T('Voir la vidéo', 'Watch the video')}</a>` : ''}</div>
    <div class="row" style="gap:8px;margin-top:8px"><input id="exmyt" data-n="${esc(name)}" inputmode="url" placeholder="${T('Lien vidéo : YouTube, TikTok, Instagram… (optionnel)', 'Video link: YouTube, TikTok, Instagram… (optional)')}" value="${esc(yt)}"><button class="btn sm" data-act="exm-yt" data-n="${esc(name)}">OK</button></div>
    <p class="muted small" style="margin:6px 0 0">${T('Ta photo remplace l’animation pour toi. La sauvegarde automatique la garde en privé sur ton compte.', 'Your photo replaces the animation for you. Automatic backup keeps it private in your account.')}</p></div>`;
}
