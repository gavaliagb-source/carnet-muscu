/* ===================== Recette ou repas d'ami à ami (24 déc. 2026) =====================
   Même chemin que les routines (src/js/social/partage.js) : sortes « c » (recette) et « m » (repas), contenu vérifié par cleanShare / cleanFood.
   Envoi : fdShRec, fdShMeal, fdShDay. Réception : fdRxOpen (garder, ou noter aujourd'hui avec sa propre portion).
   Une recette peut avoir une préparation (r.st, une étape par ligne) et une photo (r.ph, rangée comme les autres photos du téléphone). */
const FD_ST_MAX = 4000;
const fdStepsOf = s => String(s || '').split(/\r?\n/).map(x => x.trim().replace(/^(?:\d{1,2}\s*[.)]\s+|[-•*]\s+)/, '')).filter(Boolean);
const fdStepsHtml = s => `<ol class="fjprep">${fdStepsOf(s).map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;

/* ---------- Dans l'écran d'une recette ---------- */
let fdStEd = null, fdStTm = 0; /* recette dont on écrit la préparation */
function fdRecPhotoBox(r) {
  const inp = `<input type="file" accept="image/*" data-fdrph="${r.id}" hidden>`;
  return r.ph ? `<div class="fjrph"><img data-ph="${esc(r.ph)}" alt=""><div class="row" style="gap:8px;margin-top:8px"><label class="btn sm" style="flex:1">${ic('camera', 15)} ${T('Changer la photo', 'Change photo')}${inp}</label><button class="btn sm ghost" data-act="fd-rec-phdel" data-id="${r.id}">${T('Retirer', 'Remove')}</button></div></div>`
    : `<label class="btn block" style="margin-top:12px">${ic('camera', 16)} ${T('Ajouter une photo du plat', 'Add a photo of the dish')}${inp}</label>`;
}
function fdRecStepsBox(r) {
  const has = fdStepsOf(r.st).length, ed = fdStEd === r.id;
  return `<div class="row between fjpreph"><div class="fjsec">${T('Préparation', 'Instructions')}</div>${has || ed ? `<button class="btn sm ghost" data-act="fd-rec-st" data-id="${r.id}">${ed ? T('Terminé', 'Done') : T('Modifier', 'Edit')}</button>` : ''}</div>
    ${ed ? `<textarea id="fdrst" data-fdrst="${r.id}" rows="6" maxlength="${FD_ST_MAX}" aria-label="${T('Préparation', 'Instructions')}" placeholder="${T('Une étape par ligne', 'One step per line')}">${esc(r.st || '')}</textarea><p class="small muted" style="margin:6px 0 0">${T('Une étape par ligne : les numéros s’ajoutent automatiquement.', 'One step per line: the numbers are added automatically.')}</p>`
      : has ? fdStepsHtml(r.st) : `<button class="btn block" data-act="fd-rec-st" data-id="${r.id}">${ic('pencil', 15)} ${T('Écrire les étapes', 'Write the steps')}</button>`}`;
}
function fdRecSt(id) { const on = fdStEd !== id; fdStEd = on ? id : null; fdRecDraw(id); if (on) { const t = $('#fdrst'); if (t) t.focus(); } }
document.addEventListener('input', e => { const t = e.target; if (!t || !t.dataset || !t.dataset.fdrst) return; const r = fdRecs().find(x => x.id === t.dataset.fdrst); if (!r) return;
  const v = t.value.slice(0, FD_ST_MAX); if (v.trim()) r.st = v; else delete r.st; r.keep = 1; clearTimeout(fdStTm); fdStTm = setTimeout(save, 500); });
const fdPhGone = id => { if (!id) return; phDel(id).catch(() => {}); delete phCache[id]; try { cpGone(id); } catch (e) {} };
async function fdRecPhSet(id, data) { const r = fdRecs().find(x => x.id === id); if (!r) return; const pid = 'fp' + uid(), old = r.ph; await phPut(pid, data); phCache[pid] = data; r.ph = pid; r.keep = 1; save(); fdPhGone(old); try { cpQueue(2000); } catch (e) {} fdRecDraw(id); }
async function fdRecPhAdd(file, id) { try { await fdRecPhSet(id, await shrinkImg(file, 1280, .82)); toast(T('Photo ajoutée', 'Photo added')); } catch (e) { toast(e && e.message ? e.message : T('Photo impossible', 'Photo failed')); } }
document.addEventListener('change', e => { const t = e.target; if (!t || !t.dataset || !t.dataset.fdrph || !t.files || !t.files[0]) return; const f = t.files[0]; t.value = ''; fdRecPhAdd(f, t.dataset.fdrph); });
function fdRecPhDel(id) { const r = fdRecs().find(x => x.id === id); if (!r || !r.ph) return; const p = r.ph; delete r.ph; r.keep = 1; save(); fdPhGone(p); fdRecDraw(id); }

/* ---------- Envoyer ---------- */
/* Les numéros propres à ce téléphone (aliment écrit à la main, portion d'une de mes recettes) ne veulent rien dire chez l'ami : retirés */
const fdShIt = L => (L || []).map(({id, m, ref, ...e}) => ({...e, ...(/^([gkor]:|q$)/.test(ref || '') ? {ref} : {})}));
const fdShBtn = (act, id) => `<button class="btn block" data-act="${act}" data-id="${id}" style="margin-top:14px">${ic('send', 16)} ${T('Envoyer à un ami', 'Send to a friend')}</button>`;
function fdShRec(id) {
  const r = fdRecs().find(x => x.id === id); if (!r) return; if (!r.it.length) { toast(T('Ajoute d’abord des ingrédients', 'Add ingredients first')); return; }
  closeAll(); shareItem('c', [{n: r.n, srv: Math.max(1, +r.srv || 1), it: fdShIt(r.it), ...(r.w ? {w: r.w} : {}), ...(r.wu ? {wu: r.wu} : {}), ...(r.st ? {st: r.st} : {}), ...(r.ph ? {ph: r.ph} : {})}], r.n);
}
function fdShMeal(n, L) { if (!L.length) return; closeAll(); shareItem('m', [{n, it: fdShIt(L)}], n); }

/* ---------- Recevoir ---------- */
let fdRx = null;
function fdRxOpen(d, sid) {
  const x = d.items[0], rec = d.k === 'c'; closeAll();
  fdRx = {rec, x, sid: sid || '', p: 1, m: fdMealNow(), kept: null};
  const old = sid && (rec ? fdRecs() : fdMeals()).find(r => r.sid === sid); if (old) fdRx.kept = old.id;
  modal(`${shHead(esc(x.n), esc(T(`De ${d.from || 'un ami'}`, `From ${d.from || 'a friend'}`)))}<div class="sbd" id="fdrxb"></div><div class="sft" id="fdrxf"></div>`, {fs: true, id: 'fdrx'});
  fdRxDraw(); if (x.ph) fdRxImg().then(v => { const i = $('#fdrxi'); if (v && i) { i.src = v; i.hidden = false; } });
}
/* La photo de l'ami, lue une seule fois */
function fdRxImg() { const R = fdRx; return R.img || (R.img = shImgGet(R.x.ph).then(v => v.length < 400000 && sImg(v)).catch(() => { R.img = null; return ''; })); }
const fdRxPer = () => { const s = fdSum(fdRx.x.it), k = fdRx.rec ? fdRx.p / fdRx.x.srv : fdRx.p; return {k: s.k * k, p: s.p * k, c: s.c * k, f: s.f * k}; };
function fdRxDraw() {
  const b = $('#fdrxb'), f = $('#fdrxf'), R = fdRx; if (!b || !f || !R) return; const x = R.x, t = fdRxPer(), im = $('#fdrxi'), src = im && im.getAttribute('src');
  b.innerHTML = `${x.ph ? `<img id="fdrxi" class="fjrxi" alt="" ${src ? `src="${esc(src)}"` : 'hidden'}>` : ''}
    <div class="fjmac"><div><b data-rx="k">${Math.round(t.k)}</b><span>kcal</span></div><div><b data-rx="p">${DN(r1(t.p))}</b><span>${T('Prot. (g)', 'Prot. (g)')}</span></div><div><b data-rx="c">${DN(r1(t.c))}</b><span>${T('Gluc. (g)', 'Carbs (g)')}</span></div><div><b data-rx="f">${DN(r1(t.f))}</b><span>${T('Lip. (g)', 'Fat (g)')}</span></div></div>
    <label>${T('Ma portion', 'My serving')}</label><div class="fjqt"><button data-act="fd-rx-st" data-v="-1" aria-label="${T('Moins', 'Less')}">${ic('minus', 18)}</button><input id="fdrxq" inputmode="decimal" value="${DN(R.p)}" aria-label="${T('Nombre de portions', 'Number of servings')}"><button data-act="fd-rx-st" data-v="1" aria-label="${T('Plus', 'More')}">${ic('plus', 18)}</button></div>
    <div class="chips fjqs">${[[.5, '½'], [1, '1'], [1.5, '1 ½'], [2, '2'], [3, '3']].map(([v, l]) => `<button class="chip${R.p === v ? ' on' : ''}" data-act="fd-rx-p" data-v="${v}">${l}</button>`).join('')}</div>
    <label>${T('Dans quel repas', 'Into which meal')}</label><div class="chips">${FDM().map((n, i) => `<button class="chip${R.m === i ? ' on' : ''}" data-act="fd-rx-m" data-i="${i}">${esc(T(...n))}</button>`).join('')}</div>
    <div class="fjsec">${R.rec ? T(`Ingrédients (${DN(x.srv)} ${x.srv >= 2 ? 'portions' : 'portion'})`, `Ingredients (${DN(x.srv)} ${x.srv === 1 ? 'serving' : 'servings'})`) : T('Aliments', 'Foods')}</div>
    ${x.it.map(e => `<div class="fjrow" style="cursor:default">${fdIco(e.n, e.per)}<span class="fjn"><b>${esc(e.n)}</b><span class="small muted">${e.b ? esc(e.b) + ' · ' : ''}${fdQty(e)}</span></span><span class="fjk">${Math.round(fdTot(e).k)}<small> kcal</small></span></div>`).join('')}
    ${fdStepsOf(x.st).length ? `<div class="fjsec">${T('Préparation', 'Instructions')}</div>${fdStepsHtml(x.st)}` : ''}`;
  f.innerHTML = `<div class="row" style="gap:8px"><button class="btn" style="flex:1" data-act="fd-rx-keep" ${R.kept ? 'disabled' : ''}>${R.kept ? ic('check', 16) + ' ' + (R.rec ? T('Recette enregistrée', 'Saved') : T('Repas enregistré', 'Saved')) : R.rec ? T('Enregistrer la recette', 'Save recipe') : T('Enregistrer le repas', 'Save meal')}</button><button class="btn primary" style="flex:1" data-act="fd-rx-log">${T('Noter aujourd’hui', 'Log today')}</button></div>`;
  try { iconize(b); iconize(f); } catch (e) {}
  const q = $('#fdrxq'); if (q) q.addEventListener('input', () => { const v = fdRxNum(q.value); if (!v) return; R.p = v; const t = fdRxPer(); /* sans redessiner : le bouton touché ensuite reste en place */
    b.querySelectorAll('[data-rx]').forEach(x => { x.textContent = x.dataset.rx === 'k' ? Math.round(t.k) : DN(r1(t[x.dataset.rx])); }); b.querySelectorAll('[data-act="fd-rx-p"]').forEach(x => x.classList.toggle('on', +x.dataset.v === v)); });
}
const fdRxNum = s => { const v = parseFloat(String(s).replace(',', '.')); return v > 0 ? Math.min(50, Math.max(.1, Math.round(v * 100) / 100)) : 0; };
function fdRxP(v) { if (!fdRx) return; fdRx.p = fdRxNum(v) || fdRx.p; fdRxDraw(); }
const fdRxIt = L => L.map(e => ({...e, ref: e.ref || 'm:' + uid()}));
function fdRxKeep() {
  const R = fdRx; if (!R || R.kept) return; const L = R.rec ? fdRecs() : fdMeals(), x = R.x;
  if (L.length >= 100) { toast(R.rec ? T('Tu as déjà 100 recettes : supprimes-en une d’abord', 'You already have 100 recipes: delete one first') : T('Tu as déjà 100 repas enregistrés : supprimes-en un d’abord', 'You already have 100 saved meals: delete one first')); return; }
  const o = {id: (R.rec ? 'c' : 'r') + uid(), n: x.n, it: fdRxIt(x.it), last: Date.now(), ...(R.sid ? {sid: R.sid} : {})};
  if (R.rec) { o.srv = x.srv; o.keep = 1; ['w', 'wu', 'st'].forEach(k => { if (x[k]) o[k] = x[k]; }); }
  L.unshift(o); R.kept = o.id; save(); fdRxDraw(); toast(R.rec ? T(`Recette enregistrée : ${x.n}`, `Recipe saved: ${x.n}`) : T(`Repas enregistré : ${x.n}`, `Meal saved: ${x.n}`));
  if (R.rec && x.ph) fdRxImg().then(v => v && fdRecPhSet(o.id, v)).catch(() => {});
}
function fdRxLog() {
  const R = fdRx; if (!R) return; if ($('#fdrxq') && !fdRxNum($('#fdrxq').value)) { toast(T('Entre une quantité', 'Enter an amount')); return; }
  const x = R.x, d = fdToday(); let es;
  if (R.rec) { const f = {...fdRecFood({...x, id: R.kept || ''}, 1), ...(R.kept ? {} : {id: 'm:' + uid()})}; es = [{...fdEntry(f, R.p, f.srv[0], R.m), q: R.p}]; }
  else es = fdRxIt(x.it).map(e => ({...e, id: 'f' + uid(), m: R.m, q: Math.round(e.q * R.p * 100) / 100}));
  const L = FD().log[d] = FD().log[d] || []; es.forEach(e => L.push(e)); fdSync(d); fdRx = null; save(); closeAll(); render(); toast(T(`Ajouté : ${x.n}`, `Added: ${x.n}`));
}
