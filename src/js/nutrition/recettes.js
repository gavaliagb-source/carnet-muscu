/* ===================== Recettes et batchs cuisinées d'avance =====================
   S.food.rec = [{id, n, srv, it, keep, last, st: préparation, ph: photo, sid: partage reçu (partage-repas.js), w: poids cuit en g, wu: 'lb' si écrit en livres, b: jour de la batch, bo: fraction déjà notée ce jour-là avant, lq: dernière quantité}].
   Le reste de la batch n'est pas gardé : il est recalculé à partir du journal, donc corriger ou effacer une portion le corrige aussi. */
/* Recette faite à partir d'aliments cochés : {id de la recette, d, m, ids, rm: les enlever de la journée} */
let fdRecSrc = null;
const fdRecDef = () => T('Ma recette', 'My recipe');
function fdRecNew(items, name, src) {
  const r = {id: 'c' + uid(), n: (name || fdRecDef()).slice(0, 50), srv: 1, it: (items || []).map(({id, m, ...x}) => x), last: Date.now()};
  fdRecs().unshift(r); if (fdRecs().length > 100) fdRecs().length = 100; save(); closeAll(); fdRecSrc = src ? {id: r.id, ...src, ids: (items || []).map(e => e.id), rm: true} : null; fdRecOpen(r.id);
}
function fdRecFromSel() { const c = fdSelOf(), L = fdSelList(); if (!c || !L.length) return; const d = c.d || fdToday(); fdSelEnd(); fdRecNew(L, '', {d, m: L[L.length - 1].m}); }
/* Les ingrédients cochés qui sont encore dans la journée */
const fdRecSrcOf = id => { const s = fdRecSrc; if (!s || s.id !== id) return null; const ids = fdDay(s.d).filter(e => s.ids.includes(e.id)).map(e => e.id); return ids.length ? {...s, ids} : null; };
/* Met la portion (ou rien) à la place des ingrédients cochés, avec « Annuler » */
function fdRecSwap(s, list) {
  const old = fdDay(s.d).slice(), rm = s.rm ? s.ids : []; FD().log[s.d] = [...old.filter(e => !rm.includes(e.id)), ...list]; fdRecSrc = null; fdSync(s.d); if (rm.length) { if (fdUndo) clearTimeout(fdUndo.tm); fdUndo = {d: s.d, old, t: T(`${fdNb(rm.length, 'ingrédient', 'ingredient')} retiré${rm.length > 1 ? 's' : ''} de ta journée`, `${fdNb(rm.length, 'ingrédient', 'ingredient')} removed from your day`)}; }
}
function fdRecOpen(id) {
  const r = fdRecs().find(x => x.id === id); if (!r) { render(); return; } fdStEd = null; const src = fdRecSrcOf(id);
  modal(`${shHead(T('Recette', 'Recipe'))}<div class="sbd" id="fdrecb"></div><div class="sft">${src ? `<div class="row" style="gap:8px"><button class="btn" style="flex:1" data-act="fd-rec-later" data-id="${id}">${T('Enregistrer seulement', 'Save only')}</button><button class="btn primary" style="flex:1.3" data-act="fd-rec-use" data-id="${id}">${T('Ajouter ma portion', 'Add my portion')}</button></div>` : `<button class="btn primary block" data-act="fd-rec-use" data-id="${id}">${T('Ajouter à ma journée', 'Add to my day')}</button>`}</div>`, {fs: true, id: 'fdrec', onclose: () => { const x = fdRecs().find(y => y.id === id); if (x && !x.keep && (!x.it.length || (fdRecSrc && fdRecSrc.id === id))) { FD().rec = fdRecs().filter(y => y !== x); fdRecSrc = null; save(); } setTimeout(render, 0); }});
  fdRecDraw(id);
}
function fdRecDraw(id) {
  const b = $('#fdrecb'), r = fdRecs().find(x => x.id === id); if (!b || !r) return; const s = fdSum(r.it), k = Math.max(1, +r.srv || 1), src = fdRecSrcOf(id), lb = r.wu === 'lb', per = fdRecFood(r, 1).per;
  b.innerHTML = `${src ? '' : fdRecPhotoBox(r)}<label for="fdrn">${T('Nom', 'Name')}</label><input id="fdrn" data-fdrn="${id}" maxlength="50" value="${r.n === fdRecDef() ? '' : esc(r.n)}" placeholder="${T('ex. Sauce à spaghetti', 'e.g. Spaghetti sauce')}">
    <div class="fjrg"><div><label for="fdrs">${T('Portions', 'Servings')}</label><input id="fdrs" data-fdrs="${id}" inputmode="decimal" value="${DN(k)}"></div>
      <div><label for="fdrw">${T('Poids total cuit', 'Total cooked weight')}</label><div class="fjrwt"><input id="fdrw" data-fdrw="${id}" inputmode="decimal" value="${r.w ? String(lb ? Math.round(r.w / 453.592 * 100) / 100 : r.w).replace('.', isEN() ? '.' : ',') : ''}" placeholder="${T('facultatif', 'optional')}"><select data-fdrwu="${id}" aria-label="${T('Unité', 'Unit')}"><option value="g">g</option><option value="lb" ${lb ? 'selected' : ''}>lb</option></select></div></div></div>
    <p class="small muted" style="margin:6px 0 0">${T('Pèse toute la recette une fois cuite, sans le plat. Tu pourras ensuite noter tes portions en grammes.', 'Weigh the whole recipe once cooked, without the pot. You can then log your servings in grams.')}</p>
    ${src ? `<label class="ptck fjrx"><input type="checkbox" data-fdrx="1" ${src.rm ? 'checked' : ''}><span><b>${T(`Enlever ${src.ids.length > 1 ? `ces ${src.ids.length} ingrédients` : 'cet ingrédient'} de ma journée`, `Remove ${src.ids.length > 1 ? `these ${src.ids.length} ingredients` : 'this ingredient'} from my day`)}</b><br><small class="muted">${T('Sinon, toute la recette compte dans tes calories du jour.', 'Otherwise, the whole recipe counts toward your day.')}</small></span></label>` : ''}
    ${fdRecBatch(r)}
    <div class="fjsec">${T('Ingrédients', 'Ingredients')}</div>
    ${r.it.length ? r.it.map((e, i) => `<div class="fjrw"><div class="fjrow" style="cursor:default"><span class="fjn"><b>${esc(e.n)}</b><span class="small muted">${fdQty(e)}</span></span><span class="fjk">${Math.round(fdTot(e).k)}<small> kcal</small></span></div><button class="btn sm ghost" data-act="fd-rec-rm" data-id="${id}" data-i="${i}" aria-label="${T('Retirer', 'Remove')}">${ic('x', 14)}</button></div>`).join('') : `<p class="small muted">${T('Ajoute les ingrédients de toute la recette, puis indique le nombre de portions qu’elle donne.', 'Add the ingredients of the whole recipe, then enter how many servings it makes.')}</p>`}
    <button class="btn block" data-act="fd-rec-add" data-id="${id}" style="margin-top:8px">${ic('plus', 15)} ${T('Ajouter un ingrédient', 'Add an ingredient')}</button>
    ${src ? '' : fdRecStepsBox(r)}
    <div class="fjsec">${k > 1 ? T('Une portion', 'One serving') : T('Recette entière', 'Whole recipe')}</div>
    <div class="fjmac"><div><b>${Math.round(per.k)}</b><span>kcal</span></div><div><b>${DN(per.p)}</b><span>${T('Prot. (g)', 'Prot. (g)')}</span></div><div><b>${DN(per.c)}</b><span>${T('Gluc. (g)', 'Carbs (g)')}</span></div><div><b>${DN(per.f)}</b><span>${T('Lip. (g)', 'Fat (g)')}</span></div></div>
    <p class="small muted" style="margin-top:6px">${k > 1 ? T(`Recette entière : ${fdKc(s.k)} kcal.`, `Whole recipe: ${fdKc(s.k)} kcal.`) : ''}${r.w ? ' ' + T(`Pour 100 g : ${Math.round(s.k / r.w * 100)} kcal.`, `Per 100 g: ${Math.round(s.k / r.w * 100)} kcal.`) : ''}</p>
    ${src ? '' : `${r.it.length ? fdShBtn('fd-rec-sh', id) : ''}<button class="btn block ghost" data-act="fd-rec-del" data-id="${id}" style="margin-top:8px;color:var(--danger,#e5534b)">${T('Supprimer la recette', 'Delete the recipe')}</button>`}`;
  try { iconize(b); } catch (e) {} phFill();
}
/* Poids cuit : le premier poids écrit commence le suivi de la batch */
function fdRecW(t) {
  const r = fdRecs().find(x => x.id === (t.dataset.fdrw || t.dataset.fdrwu)); if (!r) return; const i = $('#fdrw'), u = document.querySelector('[data-fdrwu]'); if (u.value === 'lb') r.wu = 'lb'; else delete r.wu;
  if (t.dataset.fdrw) { const v = parseFloat(String(i.value).replace(/[\s\u00a0\u202f]/g, '').replace(/,(?=\d{3}(\D|$))/g, isEN() ? '' : ',').replace(',', '.')) /* « 2,500 » en anglais = 2500 */, g = r1(v * (r.wu ? 453.592 : 1)); if (g >= 1 && g <= 1e5) { const first = !r.w; r.w = g; if (first && !r.b) fdRecCook(r); } else delete r.w; }
  r.keep = 1; save(); fdRecDraw(r.id);
}
/* ---------- La batch : ce qui reste ---------- */
/* Part de la recette (0 à 1) d'une portion notée */
const fdRecPart = (r, e, k) => e.cw && r.w > 0 ? e.q * e.ug / r.w : k > 0 ? fdTot(e).k / k : 0;
function fdRecEaten(r, from) { const id = 'c:' + r.id, k = fdSum(r.it).k, G = FD().log || {}; let u = 0; for (const d in G) if (d >= from) (G[d] || []).forEach(e => { if (e.ref === id) u += fdRecPart(r, e, k); }); return u; }
/* Nouvelle batch aujourd'hui ; ce qui est déjà noté aujourd'hui venait de l'ancienne */
function fdRecCook(r) { r.b = fdToday(); r.bo = Math.round(fdRecEaten(r, r.b) * 1e4) / 1e4; r.keep = 1; }
const fdRecLeft = r => r.b && r.it.length ? Math.max(0, Math.min(1, 1 - fdRecEaten(r, r.b) + (+r.bo || 0))) : null;
const fdRecQt = (r, p) => { const n = Math.max(1, +r.srv || 1); if (r.w) return r.wu === 'lb' ? `${DN(r1(p * r.w / 453.592))} lb` : `${Math.round(p * r.w / 10) * 10 >= 10 ? (Math.round(p * r.w / 10) * 10).toLocaleString(LOC()) : Math.round(p * r.w)} g`; const q = r1(p * n); return `${DN(q)} ${T(q >= 2 ? 'portions' : 'portion', q === 1 ? 'serving' : 'servings')}`; };
const fdRecById = id => fdRecs().find(x => 'c:' + x.id === id);
function fdRecRest(id) { const r = fdRecById(id), l = r ? fdRecLeft(r) : null; return l == null ? '' : ' · ' + (l < .01 ? T('terminée', 'all gone') : T(`reste ${fdRecQt(r, l)}`, `${fdRecQt(r, l)} left`)); }
function fdRecBar(r, l) { return `<div class="row between small"><b>${l < .01 ? T('Il n’en reste plus', 'None left') : T(`Il reste ${fdRecQt(r, l)}`, `${fdRecQt(r, l)} left`)}</b><span class="muted">${T('sur', 'of')} ${fdRecQt(r, 1)}</span></div><div class="goal" style="margin:6px 0 0"><div style="width:${Math.round(l * 100)}%"></div></div>`; }
function fdRecRestBox(id) { const r = fdRecById(id), l = r ? fdRecLeft(r) : null; return l == null ? '' : `<div class="fjrb">${fdRecBar(r, l)}</div>`; }
function fdRecBatch(r) {
  const l = fdRecLeft(r); if (l == null) return r.it.length && (+r.srv > 1 || r.w) ? `<button class="btn sm block" data-act="fd-rec-cook" data-id="${r.id}" style="margin-top:10px">${T('Je viens de la cuisiner : suivre ce qu’il en reste', 'I just cooked it: track what’s left')}</button>` : '';
  return `<div class="fjrb">${fdRecBar(r, l)}<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm" style="flex:1" data-act="fd-rec-cook" data-id="${r.id}">${T('J’en ai cuisiné à nouveau', 'I cooked it again')}</button><button class="btn sm ghost" style="flex:1" data-act="fd-rec-nob" data-id="${r.id}">${T('Ne plus suivre', 'Stop tracking')}</button></div></div>`;
}
