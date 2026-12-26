/* ---------- Recettes de l'appli (demande du propriétaire, 26 déc. 2026) ----------
   300 recettes originales, écrites dans scripts/recettes/*.txt et fabriquées par scripts/build_recettes.js en recettes.json
   (valeurs de Santé Canada et de FD_GEN, jamais écrites à la main). Chargé seulement quand on ouvre la page (comme foods-ca.json).
   recettes.json = {ing: {alias: [source, fr, en, g par unité, unité fr, unité en]}, r: [[id, fr, en, sortes (p d r s), repas (0, 1, 3),
   portions, préparation, cuisson, [[alias, grammes, unités]], [étapes fr], [étapes en], [k, p, c, f, fi, su, na par portion]]]}.
   Vue `foodrec` (rendu.js), fiche #rqsheet. « Ajouter à ma journée » et « Garder » copient la recette dans Mes recettes (S.food.rec, sid 'b:<id>'),
   ce qui donne la portion, les restes de la batch (recettes.js) et l'épicerie du journal sans rien de nouveau dans S. */
let rqD = null, rqP = null, rqS = null;
function rqLoad() {
  if (rqD) return Promise.resolve(rqD);
  return rqP = rqP || fetch('recettes.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { d.by = new Map(d.r.map(x => [x[0], x])); const h = t => [...t].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7); d.mix = d.r.slice().sort((a, b) => h(a[0]) - h(b[0])); return rqD = d; }) /* « Tout » : un ordre mélangé, toujours le même */.catch(() => { rqP = null; return null; });
}
const rqName = x => T(x[1], x[2]);
const RQ_F = () => [['', T('Tout', 'All')], ['p', T('Protéinées', 'High protein')], ['d', T('À préparer d’avance', 'Make ahead')], ['r', T('Rapides', 'Quick')], ['0', T('Déjeuners', 'Breakfasts')], ['1', T('Repas', 'Meals')], ['s', T('Collations et desserts', 'Snacks and desserts')]];
const rqMin = x => x[6] + x[7] >= 120 ? T(`${Math.round((x[6] + x[7]) / 60)} h`, `${Math.round((x[6] + x[7]) / 60)} h`) : `${x[6] + x[7]} min`;
function rqMatch(x, f, q) {
  if (f === '0' || f === '1') { if (x[4] !== +f) return false; } else if (f && !x[3].includes(f)) return false;
  if (!q) return true; const s = norm(x[1] + ' ' + x[2] + ' ' + x[8].map(i => { const g = rqD.ing[i[0]]; return g ? g[1] + ' ' + g[2] : ''; }).join(' '));
  return norm(q).split(/\s+/).filter(Boolean).every(w => s.includes(w));
}
function vFoodRec() {
  const c = stack[stack.length - 1];
  if (!rqD) { rqLoad().then(d => { if (cur().v === 'foodrec') render(); if (!d) toast(T('Les recettes n’ont pas pu se charger. Vérifie ta connexion.', 'Recipes could not load. Check your connection.')); }); return `<p class="muted" style="text-align:center;margin:40px 0">${T('Chargement des recettes…', 'Loading recipes…')}</p>`; }
  const f = c.f || '', q = c.q || '', L = (f || q ? rqD.r : rqD.mix).filter(x => rqMatch(x, f, q)), n = c.n || 40;
  return `<input class="rqq" type="search" data-rqq="1" value="${esc(q)}" placeholder="${T('Chercher : poulet, gruau, lentilles…', 'Search: chicken, oatmeal, lentils…')}" aria-label="${T('Chercher une recette', 'Search a recipe')}">
    <div class="chips rqf" data-noswipe="1">${RQ_F().map(([k, l]) => `<button class="chip${f === k ? ' on' : ''}" data-act="rq-f" data-f="${k}">${l}</button>`).join('')}</div>
    <p class="small muted" style="margin:6px 0 8px">${T(`${L.length} recette${L.length > 1 ? 's' : ''} · valeurs par portion`, `${L.length} recipe${L.length > 1 ? 's' : ''} · values per serving`)}</p>
    ${L.length ? `<div class="card rql">${L.slice(0, n).map(rqRow).join('')}</div>${L.length > n ? `<button class="btn block" data-act="rq-more" style="margin-top:10px">${T('Voir plus', 'Show more')}</button>` : ''}` : `<p class="muted small">${T('Aucune recette ne correspond. Essaie un autre mot.', 'No recipe matches. Try another word.')}</p>`}
    <p class="small muted" style="margin:14px 0 90px">${T(rqD.src[0], rqD.src[1])}. ${T('Recettes de Runelift.', 'Runelift recipes.')}</p>`;
}
function rqRow(x) {
  const t = x[3], v = x[11];
  return `<button class="fjrow" data-act="rq-open" data-id="${x[0]}">${fdTl(x[4] === 0 ? 'sunrise' : x[4] === 3 ? 'cookie' : 'utensils', x[4] === 0 ? '#facc15' : x[4] === 3 ? '#f472b6' : '#34d399')}<span class="fjn"><b>${esc(rqName(x))}</b><span class="small muted">${rqMin(x)} · ${x[5]} ${x[5] > 1 ? T('portions', 'servings') : T('portion', 'serving')}${t.includes('d') ? ' · ' + T('d’avance', 'make ahead') : ''}</span></span><span class="fjk">${Math.round(v[0])}<small> kcal</small><br><small>${Math.round(v[1])} g ${T('prot.', 'prot.')}</small></span></button>`;
}
/* Quantité d'un ingrédient pour k fois la recette */
function rqQty(it, k) {
  const g = rqD.ing[it[0]], gr = it[1] * k;
  if (it[2] && g && g[3]) { const u = Math.round(it[2] * k * 4) / 4, w = T(g[4], g[5]); return `${DN(u)} ${u > 1 ? fdPl(w) : w}`; }
  return gr >= 1000 ? `${DN(Math.round(gr / 100) / 10)} kg` : `${Math.round(gr)} g`;
}
function rqOpen(id) {
  const x = rqD && rqD.by.get(id); if (!x) return; rqS = {id, srv: x[5]};
  modal(`${shHead(esc(rqName(x)))}<div class="sbd" id="rqb"></div><div class="sft"><button class="btn primary block" data-act="rq-day">${ic('plus', 16)} ${T('Ajouter à ma journée', 'Add to my day')}</button>
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn" style="flex:1" data-act="rq-shop">${ic('package', 15)} ${T('Épicerie', 'Groceries')}</button><button class="btn" style="flex:1" data-act="rq-keep">${ic('bookmark', 15)} ${T('Garder', 'Save')}</button></div></div>`, {fs: true, id: 'rqsheet'});
  rqDraw();
}
function rqDraw() {
  const b = $('#rqb'), x = rqS && rqD && rqD.by.get(rqS.id); if (!b || !x) return; const k = rqS.srv / x[5], v = x[11], st = isEN() ? x[10] : x[9];
  const tag = (i, l) => `<span class="rqtag">${ic(i, 14)} ${l}</span>`;
  b.innerHTML = `<div class="rqtags">${tag('clock', rqMin(x))}${x[6] ? tag('utensils', T(`préparation ${x[6]} min`, `prep ${x[6]} min`)) : ''}${x[3].includes('p') ? tag('dumbbell', T('protéinée', 'high protein')) : ''}${x[3].includes('d') ? tag('package', T('d’avance', 'make ahead')) : ''}</div>
    <div class="card rqmac"><b>${T('Par portion', 'Per serving')}</b><div class="rqmg">${[[Math.round(v[0]), 'kcal'], [Math.round(v[1]) + ' g', T('protéines', 'protein')], [Math.round(v[2]) + ' g', T('glucides', 'carbs')], [Math.round(v[3]) + ' g', T('lipides', 'fat')]].map(([a, l]) => `<span><b>${a}</b><small>${l}</small></span>`).join('')}</div>
      ${v[4] ? `<p class="small muted" style="margin:6px 0 0">${T(`Fibres ${DN(v[4])} g · sucres ${DN(v[5])} g · sodium ${Math.round(v[6])} mg`, `Fiber ${DN(v[4])} g · sugars ${DN(v[5])} g · sodium ${Math.round(v[6])} mg`)}</p>` : ''}</div>
    <div class="row between" style="margin:14px 0 6px"><b>${T('Ingrédients', 'Ingredients')}</b><span class="fjstep"><button class="btn sm" data-act="rq-srv" data-d="-1" aria-label="${T('Moins de portions', 'Fewer servings')}">${ic('minus', 16)}</button><span><b>${rqS.srv}</b> ${rqS.srv > 1 ? T('portions', 'servings') : T('portion', 'serving')}</span><button class="btn sm" data-act="rq-srv" data-d="1" aria-label="${T('Plus de portions', 'More servings')}">${ic('plus', 16)}</button></span></div>
    <div class="card">${x[8].map(it => { const g = rqD.ing[it[0]]; return `<div class="fjmh rqi"><span>${esc(g ? T(g[1], g[2]) : it[0])}</span><b>${rqQty(it, k)}</b></div>`; }).join('')}</div>
    <b style="display:block;margin:14px 0 6px">${T('Préparation', 'Instructions')}</b><ol class="rqst">${st.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
}
/* La recette dans Mes recettes (une seule copie par recette et nombre de portions) */
async function rqCopy() {
  const x = rqS && rqD && rqD.by.get(rqS.id); if (!x) return null; const srv = rqS.srv, sid = 'b:' + x[0];
  const old = fdRecs().find(r => r.sid === sid && +r.srv === srv); if (old) { old.last = Date.now(); old.keep = 1; return old; }
  await caLoad(); const k = srv / x[5], it = [];
  for (const [a, gr] of x[8]) {
    const g = rqD.ing[a]; if (!g || g[0] === '0') continue; let per = null, ref = '';
    if (g[0].startsWith('k:')) { const f = caById(g[0]); if (f) { per = f.per; ref = f.id; } }
    else if (g[0].startsWith('g:')) { const row = FD_GEN.find(r => r[0] === g[0].slice(2)); if (row) { per = fdGen(row).per; ref = 'g:' + row[0]; } }
    if (!per) continue; it.push({n: T(g[1], g[2]), ref, per, q: r1(gr * k), ul: 'g', ug: 1});
  }
  if (!it.length) { toast(T('Les aliments de Santé Canada n’ont pas pu se charger. Vérifie ta connexion.', 'Health Canada foods could not load. Check your connection.')); return null; }
  const r = {id: 'c' + uid(), n: rqName(x).slice(0, 50), srv, it, st: (isEN() ? x[10] : x[9]).join('\n').slice(0, FD_ST_MAX), sid, keep: 1, last: Date.now()};
  fdRecs().unshift(r); if (fdRecs().length > 100) fdRecs().length = 100; save(); return r;
}
function rqShop() {
  const x = rqS && rqD && rqD.by.get(rqS.id); if (!x) return; const k = rqS.srv / x[5], skip = new Set(['eau', 'sel', 'poivre', 'edulc']); let n = 0;
  x[8].forEach(it => { if (skip.has(it[0])) return; const g = rqD.ing[it[0]]; if (!g) return; const nm = T(g[1], g[2]), q = rqQty(it, k);
    const mine = fdShop().find(y => !y.done && norm(y.n) === norm(nm)); if (mine) mine.q = mine.q ? mine.q + ' + ' + q : q; else fdShop().unshift({id: 's' + uid(), n: nm, q}); n++; });
  FD().shop = fdShop().slice(0, 300); save();
  toast(T(`${n} ingrédient${n > 1 ? 's' : ''} dans ta liste d’épicerie`, `${n} ingredient${n > 1 ? 's' : ''} in your grocery list`));
}
function rqAct(act, b) {
  const c = cur();
  if (act === 'rq-f') { c.f = b.dataset.f; c.n = 40; render(); return true; }
  if (act === 'rq-more') { c.n = (c.n || 40) + 40; render(); return true; }
  if (act === 'rq-open') { rqOpen(b.dataset.id); return true; }
  if (act === 'rq-srv') { if (rqS) { rqS.srv = Math.max(1, Math.min(24, rqS.srv + +b.dataset.d)); rqDraw(); } return true; }
  if (act === 'rq-shop') { rqShop(); return true; }
  if (act === 'rq-keep') { rqCopy().then(r => { if (r) toast(T('Recette gardée dans Mes aliments → Recettes', 'Recipe saved in My foods → Recipes')); }); return true; }
  if (act === 'rq-day') { const d = c.d || fdToday(); rqCopy().then(r => { if (!r) return; fdCtx = {d, m: rqD.by.get(rqS.id)[4] === 0 ? 0 : rqD.by.get(rqS.id)[4] === 3 ? 3 : fdMealNow()}; closeAll(); fdPortion(fdRecFood(r)); }); return true; }
  return false;
}
/* Recherche : le texte reste dans la vue, la liste se redessine sans perdre le clavier */
document.addEventListener('input', e => { const t = e.target; if (!t || !t.dataset || !t.dataset.rqq) return; const c = cur(); if (!c || c.v !== 'foodrec') return; c.q = t.value; c.n = 40; clearTimeout(rqAct.tm);
  rqAct.tm = setTimeout(() => { const pos = t.selectionStart; render(); const el = document.querySelector('[data-rqq]'); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (er) {} } }, 250); });
