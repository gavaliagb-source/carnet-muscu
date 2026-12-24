/* ---------- Sélecteur d'exercice (bibliothèque) ---------- */
const CHIPS = [['Pectoraux', ['pectorals']], ['Dos', ['lats', 'upper back', 'spine', 'traps']], ['Épaules', ['delts']], ['Biceps', ['biceps']],
  ['Triceps', ['triceps']], ['Quadriceps', ['quads']], ['Ischios', ['hamstrings']], ['Fessiers', ['glutes']], ['Mollets', ['calves']], ['Abdos', ['abs']], ['Avant-bras', ['forearms']]];
let pk = null, pkResults = [];
function myNames() {
  const seen = new Map();
  S.routines.forEach(r => r.exercises.forEach(e => { if (!seen.has(exerciseKey(e.name))) seen.set(exerciseKey(e.name), e.name); }));
  S.history.forEach(h => h.exercises.forEach(e => { if (!seen.has(exerciseKey(e.name))) seen.set(exerciseKey(e.name), e.name); }));
  return [...seen.values()];
}
function openPicker(o) {
  pk = {cb: o.cb, libOnly: !!o.libOnly, chip: -1, alt: o.alt || '', more: false, st: !!o.st, sh: !!o.sh};
  modal(`
    ${shHead(esc(o.title || T('Choisir un exercice', 'Choose an exercise')))}
    <div class="pksearch">${ic('search', 18)}<input id="pkq" placeholder="${T('Chercher (français ou anglais)…', 'Search (English or French)…')}" autocomplete="off"></div>
    <div class="chips pkchips" id="pkchips">${CHIPS.map((c, i) => `<button class="chip" data-act="pk-chip" data-i="${i}">${c[0]}</button>`).join('')}</div>
    <div id="pkres"></div>`);
  renderPicker();
  setTimeout(() => { const q = $('#pkq'); if (q) q.focus(); }, 80);
}
function renderPicker() {
  const inl = !!pk.inl, q = ($(inl ? '#rdq' : '#pkq') || {value: ''}).value.trim();
  document.querySelectorAll((inl ? '#rdchips' : '#pkchips') + ' .chip').forEach((c, i) => c.classList.toggle('on', i === pk.chip));
  const muscles = pk.chip >= 0 ? CHIPS[pk.chip][1] : null;
  pkResults = []; let html = '';
  const shown = new Set();
  const add = (kind, name, sub, id) => { pkResults.push({kind, name, id}); shown.add(exerciseKey(name)); return `<button class="pkrow" data-act="${inl ? 'rdk-pick' : 'pick'}" data-i="${pkResults.length - 1}">${kind === 'new' ? '<span class="th noimg" style="--s:36px"></span>' : kind === 'lib' ? thumbL(LIBMAP[id], 36) : thumb(name, 36)}<span>${esc(exerciseLabel(name))}${sub ? `<small>${esc(sub)}</small>` : ''}</span></button>`; };
  if (pk.alt && !q && !muscles) { const al = altExercises(pk.alt); if (al.length) html += `<div class="pkh">🔄 ${T('Suggestions : mêmes muscles', 'Suggestions: same muscles')}</div>` + al.map(L => add('lib', L.name, [L.p.map(m => musN(m)).join(', '), eqN(L.eq)].filter(Boolean).join(' · '), L.id)).join(''); }
  if (!pk.libOnly && !muscles) {
    const mine = [...new Set([...myNames(), ...(S.custom || []).filter(c => !c.st && c.df).map(c => c.name)])].filter(n => exerciseSearchMatches(n, q)).slice(0, q ? 8 : 40);
    if (mine.length) html += `<div class="pkh">${T('Mes exercices', 'My exercises')}</div>` + mine.map(n => add('mine', n, '')).join('');
  }
  if (q || muscles) {
    const used = new Set(myNames().map(n => libId(n)).filter(Boolean)), exact = q ? exerciseId(q) : null;
    const vis = L => !!rdOf(L) || used.has(L.id) || canonicalExId(L.id) === exact;
    const all = searchLib(q, {limit: 400, muscles}).filter(L => pk.st ? !!q || isStretch(L) : !L.st || (q && !muscles)).filter(L => !shown.has(exerciseKey(L.name))), res = all.filter(vis).slice(0, 40), rest = all.filter(L => !vis(L));
    if (res.length) html += `<div class="pkh">${T('Bibliothèque', 'Library')}</div>` + res.map(L => add('lib', L.name, [L.p.map(m => musN(m)).join(', '), eqN(L.eq)].filter(Boolean).join(' · '), L.id)).join('');
    if (rest.length) {
      if (pk.more) html += `<div class="pkh">${T('Sans illustration', 'No illustration')}</div>` + rest.slice(0, 40).map(L => add('lib', L.name, [L.p.map(m => musN(m)).join(', '), eqN(L.eq)].filter(Boolean).join(' · '), L.id)).join('');
      else html += `<button class="btn block sm" data-act="${inl ? 'rdk-more' : 'pk-more'}" style="margin:8px 0">${T(`Voir ${rest.length > 399 ? '400+' : rest.length} autres exercices (sans illustration)`, `Show ${rest.length > 399 ? '400+' : rest.length} more exercises (no illustration)`)}</button>`;
    }
    html += xsPicker(q, muscles);
    if (!res.length && !rest.length) html += `<p class="muted small xsnone">${T('Aucun exercice trouvé.', 'No exercise found.')}</p>`;
  } else if (pk.st) { /* 12.170.0 : les étirements illustrés se parcourent sans rien taper */
    const sl = LIB.filter(L => isStretch(L) && rdOf(L) && canonicalExId(L.id) === L.id).sort((a, b) => exerciseLabel(a.name).localeCompare(exerciseLabel(b.name), LOC()));
    html += xsPicker('stretch', null) + `<div class="pkh">${T('Étirements illustrés', 'Illustrated stretches')} (${sl.length})</div>` + sl.map(L => add('lib', L.name, L.p.map(m => musN(m)).join(', '), L.id)).join('');
  } else if (!pk.libOnly) html += `<p class="muted small">${T('Entre un nom ou choisis un muscle pour chercher dans la bibliothèque.', 'Type a name or pick a muscle to search the library.')}</p>`;
  else html += `<p class="muted small">${T('Entre un nom ou choisis un muscle.', 'Type a name or pick a muscle.')}</p>`;
  if (pk.st) { const own = (S.custom || []).filter(c => c.st && (/^(stretch|etirement)s?$/.test(norm(q)) || !q || exerciseSearchMatches(c.name, q))).slice(0, 20); if (own.length) html = `<div class="pkh">${T('Mes étirements', 'My stretches')}</div>` + own.map(c => add('mine', c.name, (c.p || []).map(musN).join(', '))).join('') + html; }
  if (pk.st && !/^(stretch|etirement)s?$/.test(norm(q))) html += `<div class="pkh">${T('Autre', 'Other')}</div>` + add('new', q, T('Créer un étirement, avec photo et consignes', 'Create a stretch, with a photo and instructions'));
  if (q && !pk.libOnly && !exerciseId(q) && !shown.has(exerciseKey(q))) html += `<div class="pkh">${T('Autre', 'Other')}</div>` + add('new', q, T('Créer cet exercice, avec photo et consignes', 'Create this exercise, with a photo and instructions'));
  const out = $(inl ? '#rdres' : '#pkres'); if (out) out.innerHTML = html;
}
/* Vue ordinateur : catalogue d'exercices à gauche de l'éditeur de routine (écrans de 1000 px et plus) */
let rdInl = {q: '', chip: -1, more: false, res: []}, rdWas = null;
const rdWide = () => innerWidth >= 1000;
function rdAddEx(p) {
  if (p.lib) S.links[norm(p.name)] = p.lib;
  rdraft.exercises.push({name: p.name, sets: defSets(), reps: defReps(), weight: '', note: '', sl: Array.from({length: defSets()}, () => ({w: '', r: defReps()}))});
  rdirty = true; render();
  if (!rdWide()) setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 50);
  else toast(T('Ajouté : ', 'Added: ') + p.name);
}
const rdPk = () => ({cb: rdAddEx, libOnly: false, chip: rdInl.chip, alt: '', more: rdInl.more, inl: true});
function rdCatRender() {
  if (!$('#rdres')) return;
  const keep = pk; pk = rdPk(); renderPicker(); rdInl.res = pkResults; pk = keep;
}
function rdCatHtml() {
  return `<aside class="rdcat"><h3 style="margin:0 0 8px">${T('Catalogue d\'exercices', 'Exercise catalog')}</h3>
    <input id="rdq" placeholder="${T('Chercher (français ou anglais)…', 'Search (English or French)…')}" autocomplete="off" value="${esc(rdInl.q)}">
    <div class="chips" id="rdchips">${CHIPS.map((c, i) => `<button class="chip ${i === rdInl.chip ? 'on' : ''}" data-act="rdk-chip" data-i="${i}">${c[0]}</button>`).join('')}</div>
    <div id="rdres"></div></aside>`;
}
/* 3 exercices qui travaillent les mêmes muscles (pour remplacer quand la machine est prise) */
function altExercises(name, n = 3) {
  const L0 = libEntry(name); if (!L0 || !L0.p || !L0.p.length) return [];
  const mine = new Set(myNames().map(x => libId(x)).filter(Boolean)), p0 = L0.p[0], hd = p0 === 'delts' ? deltHeads(name, L0).join() : '';
  return LIB.filter(L => !isStretch(L) && (!hd || deltHeads(L.name, L).join() === hd) && canonicalExId(L.id) === L.id && L.id !== canonicalExId(L0.id) && !exHidden(L.id) && L.p && L.p[0] === p0).map(L => {
    let sc = 0; if (mine.has(L.id)) sc += 1.5; if (POP.has(L.id)) sc += 1;
    sc += 3 * L.p.filter(m => L0.p.includes(m)).length / Math.max(L.p.length, L0.p.length); if (/pov|side view/i.test(L.name)) sc -= 2; const s0 = L0.s || [], s1 = L.s || []; if (s0.length || s1.length) sc += 3 * s1.filter(m => s0.includes(m)).length / Math.max(s0.length, s1.length, 1);
    if (L.eq !== L0.eq) sc += .5; return [sc, L];
  }).sort((a, b) => b[0] - a[0]).filter((x, i, arr) => arr.findIndex(y => norm(y[1].name) === norm(x[1].name)) === i).slice(0, n).map(x => x[1]);
}
const MUS_LIST = ['pectorals', 'delts', 'lats', 'upper back', 'traps', 'biceps', 'triceps', 'forearms', 'abs', 'quads', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors', 'spine'];
function doPick(i) {
  const it = pkResults[i]; if (!it || !pk) return;
  const cb = pk.cb, st = !!pk.st; closeModal();
  if (it.kind === 'sh') { const c = xsAdopt(it.f); cb({name: c.name, lib: null, c}); return; } /* 12.150.0 : fiche d'un joueur */
  if (it.kind === 'new' && !xsFind(it.name)) { xsOpen({name: it.name, st, cb}); return; }
  cb({name: it.name, lib: it.kind === 'lib' ? it.id : null});
}

