/* ===================== Sports (basketball, hockey, natation…) : comptés comme du cardio =====================
   Un sport s'enregistre comme une séance « Cardio » dont l'exercice s'appelle « Cardio · <nom> » : le nom que portent déjà
   les séances venues d'une montre (HCX_T), reconnu partout comme du cardio par CARDIO_RE. Rien de neuf dans S : les sports
   déjà faits et le dernier choisi se relisent dans l'historique.
   Dépense en MET [effort léger, modéré, intense], tirée du Compendium of Physical Activities 2024 (pacompendium.com) ; les
   numéros sont ceux de ses lignes. Une valeur marquée * n'y a pas de ligne : c'est la valeur « modéré » × 0,8 ou × 1,25.
   Pickleball : absent du Compendium, 4,1 MET mesurés (Smith et coll., Int J Res Exerc Physiol, 2018).
   L'effort est gardé dans la série : eff = 1 (léger) ou 3 (intense), rien pour modéré. Pour le calcul il devient le niveau d'une
   machine (SPORT_NIV : 3, rien, 18) : un sport au nom libre (« Autre sport ») passe ainsi par la formule des machines,
   6 MET × 0,79, × 1 ou × 1,25. */
const SPORTS = [
  ['aqua', 'Aquaforme', 'Water aerobics', [3.8, 5.5, 7.5]],                 /* 18356, 18355, 18358 */
  ['martial', 'Arts martiaux', 'Martial arts', [5.3, 10.3, 11.3]],          /* 15425, 15430, 15433 */
  ['badminton', 'Badminton', 'Badminton', [4.4, 5.5, 7]],                   /* *, 15030, 15020 */
  ['baseball', 'Baseball ou balle-molle', 'Baseball or softball', [4, 5, 6]], /* 15625, 15620, 15640 */
  ['basket', 'Basketball', 'Basketball', [6, 7.5, 9.3]],                    /* 15050, 15055, 15072 */
  ['boxe', 'Boxe', 'Boxing', [5.8, 7.8, 9.3]],                              /* 15110, 15120, 15125 */
  ['curling', 'Curling', 'Curling', [3.2, 4, 5]],                           /* *, 15170, * */
  ['danse', 'Danse', 'Dance', [3, 5, 6.8]],                                 /* 03040, 03010, 03012 */
  ['escalade', 'Escalade', 'Climbing', [4.6, 5.8, 7.3]],                    /* *, 15537, 15535 */
  ['football', 'Football', 'Football', [4, 8, 10]],                         /* 15232, 15230, * */
  ['golf', 'Golf', 'Golf', [3.5, 4.5, 5.6]],                                /* 15290, 15255, * */
  ['hockey', 'Hockey', 'Hockey', [6.4, 8, 10]],                             /* *, 15360, 15362 */
  ['kayak', 'Kayak ou canot', 'Kayak or canoe', [3.5, 5, 6.3]],             /* 18070, 18100, * */
  ['natation', 'Natation', 'Swimming', [4.8, 6, 9.8]],                      /* 18255, 18310, 18230 */
  ['patin', 'Patin', 'Skating', [5.5, 7, 9]],                               /* 19020, 19030, 19040 */
  ['pickleball', 'Pickleball', 'Pickleball', [3.3, 4.1, 5.1]],              /* *, étude de 2018, * */
  ['snowboard', 'Planche à neige', 'Snowboarding', [6, 7.5, 9.4]],          /* *, 19201, * */
  ['rando', 'Randonnée', 'Hiking', [5.3, 6, 7.8]],                          /* 17082, 17080, 17012 */
  ['raquette', 'Raquette à neige', 'Snowshoeing', [4.2, 5.3, 10]],          /* *, 19190, 19192 */
  ['rugby', 'Rugby', 'Rugby', [5, 6.3, 8.3]],                               /* *, 15562, 15560 */
  ['ski', 'Ski alpin', 'Downhill skiing', [4.3, 6.3, 8]],                   /* 19150, 19160, 19170 */
  ['skifond', 'Ski de fond', 'Cross-country skiing', [6.8, 8.5, 11.3]],     /* 19080, 19090, 19100 */
  ['soccer', 'Soccer', 'Soccer', [5.6, 7, 9.5]],                            /* *, 15610, 15605 */
  ['squash', 'Squash', 'Squash', [5.8, 7.3, 12]],                           /* *, 15652, 15650 */
  ['tennis', 'Tennis', 'Tennis', [5, 6.8, 8]],                              /* 15695, 15675, 15690 */
  ['pingpong', 'Tennis de table', 'Table tennis', [3.2, 4, 5]],             /* *, 15660, * */
  ['ultimate', 'Ultimate', 'Ultimate', [6.4, 8, 10]],                       /* *, 15250, * */
  ['volley', 'Volleyball', 'Volleyball', [3, 4, 6]]                         /* 15720, 15710, 15711 */
];
/* Autres façons d'écrire un sport (nom tapé dans « Autre sport », séance venue d'une montre) : même dépense, le nom écrit est gardé */
const SPORT_ALIAS = {
  martial: ['karaté', 'judo', 'jiu-jitsu', 'jiu jitsu', 'jujitsu', 'taekwondo', 'kung-fu', 'kung fu', 'kickboxing', 'muay thaï', 'aïkido', 'krav maga', 'arts martiaux mixtes'],
  baseball: ['baseball', 'balle-molle', 'balle molle', 'softball'], basket: ['basket', 'basket-ball'], boxe: ['boxe anglaise'], escalade: ['escalade de bloc', 'bloc'],
  football: ['football américain', 'flag-football', 'flag football'], hockey: ['hockey sur glace', 'dek hockey', 'hockey balle', 'hockey cosom', 'ringuette'],
  kayak: ['kayak', 'canot', 'canoë'], natation: ['nage', 'piscine'], patin: ['patinage', 'patin à glace', 'patinage artistique'], pingpong: ['ping-pong', 'ping pong'],
  rando: ['randonnée pédestre', 'marche en montagne'], raquette: ['raquette', 'raquettes'], ski: ['ski', 'ski alpin'], skifond: ['ski nordique'], soccer: ['futsal'],
  ultimate: ['ultimate frisbee'], volley: ['volley', 'volley-ball'], aqua: ['aquagym']
};
const SPORT_PRE = 'Cardio · ', SPORT_NIV = [0, 3, 0, 18], SPORT_EFF = [['Léger', 'Light'], ['Modéré', 'Moderate'], ['Intense', 'Hard']];
const SPORT_BY = new Map(), SPORT_MET = {};
SPORTS.forEach(s => { SPORT_MET[s[0]] = s[3]; SPORT_BY.set(norm(s[1]), s); SPORT_BY.set(norm(s[2]), s); });
Object.keys(SPORT_ALIAS).forEach(k => { const s = SPORTS.find(x => x[0] === k); SPORT_ALIAS[k].forEach(n => { if (!SPORT_BY.has(norm(n))) SPORT_BY.set(norm(n), s); }); });
/* « Cardio · Natation » → « Natation » ; rien si le nom n'a pas cette forme */
const sportReste = n => { const m = /^cardio\s*·\s*(\S.*)$/i.exec(String(n == null ? '' : n).trim()); return m ? m[1].trim() : ''; };
const sportDe = n => { const r = sportReste(n); return (r && SPORT_BY.get(norm(r))) || null; };
const sportVrai = (s, r) => !!s && (norm(r) === norm(s[1]) || norm(r) === norm(s[2])); /* le nom même de la liste, pas une autre façon de l'écrire */
/* Nom affiché d'un cardio : sans « Cardio · », et dans la langue de l'appli pour un sport de la liste */
const cdNom = n => { const r = sportReste(n); if (!r) return n; const s = SPORT_BY.get(norm(r)); return sportVrai(s, r) ? T(s[1], s[2]) : r; };
const sportNom = r => { const s = SPORT_BY.get(norm(r || '')); return sportVrai(s, r) ? T(s[1], s[2]) : (r || ''); };
/* Niveau de machine → effort 1, 2 ou 3 */
const sportEffDe = inc => !(+inc > 0) ? 2 : +inc <= 5 ? 1 : +inc >= 15 ? 3 : 2;
const sportMet = (k, lv) => { const m = SPORT_MET[k]; return m ? m[sportEffDe(lv) - 1] : 0; };
/* Sports déjà faits, du plus récent au plus ancien (lus dans l'historique : rien à garder ailleurs) */
function sportsFaits(max) {
  const out = [], vu = new Set(), H = S.history || [];
  for (let i = H.length - 1; i >= 0 && out.length < (max || 6); i--) for (const e of H[i].exercises || []) {
    const r = sportReste(e.name), k = norm(r); if (!r || vu.has(k) || !(e.sets || []).some(x => x.u === 'c')) continue;
    const s = SPORT_BY.get(k); vu.add(k); if (s || !/^(aviron|hiit)$/.test(k)) out.push(sportVrai(s, r) ? s[1] : r); /* aviron et HIIT viennent de la montre : pas des sports de cette liste */
  }
  return out.slice(0, max || 6);
}
function sportChoisi() { if (cv.sp == null) cv.sp = sportsFaits(1)[0] || ''; return cv.sp; }
const sportKind = () => { const s = SPORT_BY.get(norm(sportChoisi())); return s ? s[0] : 'other'; };
/* Nom tapé à la main : espaces et « Cardio · » retirés, majuscule au début ; un sport de la liste reprend son nom de la liste */
function sportPropre(v) {
  let r = String(v || '').replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim(); r = sportReste(r) || r; r = r.replace(/^[·\s]+|[·\s]+$/g, '').slice(0, 30).trim(); if (!r || /^cardio$/i.test(r)) return '';
  const s = SPORT_BY.get(norm(r)); return sportVrai(s, r) ? s[1] : r.charAt(0).toUpperCase() + r.slice(1);
}
function sportSet(r) { if (norm(r) !== norm(cv.sp || '')) cv.eff = 2; /* autre sport : l'effort repart à « Modéré » */ cv.sp = r; cv.k = clK = 'sport'; const y = scrollY, sl = ($('.cd-kinds') || {}).scrollLeft || 0; render(); window.scrollTo(0, y); const kk = $('.cd-kinds'); if (kk) kk.scrollLeft = sl; }
/* Ligne sous les activités : le sport choisi, à toucher pour en changer */
function sportRow() {
  const r = sportChoisi();
  return `<button class="cd-gps cdsp-row" data-act="sport-pick"><span class="cd-gt"><b>${r ? esc(sportNom(r)) : T('Choisir un sport', 'Choose a sport')}</b><span class="sh-sub">${r ? T('Durée, pouls et calories', 'Time, heart rate and calories') : T('Basketball, hockey, natation…', 'Basketball, hockey, swimming…')}</span></span><span class="cdsp-ch">${r ? T('Changer', 'Change') : ''}${ic('chevr', 18)}</span></button>`;
}
function sportSheet() {
  const cur0 = norm(sportChoisi()), b = r => `<button class="cdsp-b${norm(r) === cur0 ? ' on' : ''}" data-act="sport-set" data-n="${esc(r)}">${esc(sportNom(r))}</button>`;
  const mine = sportsFaits(6), all = SPORTS.map(s => s[1]).sort((x, y) => sportNom(x).localeCompare(sportNom(y), LOC()));
  modal(`${shHead(T('Choisir un sport', 'Choose a sport'), T('Il compte comme un cardio : calories, semaine et historique.', 'It counts as cardio: calories, week and history.'))}
    ${mine.length ? `<div class="cdsp-h">${T('Tes sports', 'Your sports')}</div><div class="cdsp-grid cdsp-mine">${mine.map(b).join('')}</div><div class="cdsp-h">${T('Tous les sports', 'All sports')}</div>` : ''}
    <div class="cdsp-grid">${all.map(b).join('')}</div>
    <button class="btn block cdsp-autre" data-act="sport-autre">${ic('plus', 18)} ${T('Autre sport', 'Another sport')}</button>`, {id: 'sportsheet'});
}
/* Pouls moyen de la séance en direct (montre) → effort proposé : sous 64 % du maximum léger, à partir de 77 % intense (repères de l'ACSM) */
function sportPouls() { try { const H = (clTrGet() || {}).h || []; return H.length < 6 ? 0 : Math.round(H.reduce((t, x) => t + x[1], 0) / H.length); } catch (e) { return 0; } }
const sportEffPouls = bpm => { if (!bpm) return 0; const f = bpm / clMaxHr(); return f < .64 ? 1 : f < .77 ? 2 : 3; };
let sportFinE = 2;
const sportSeg = (act, on) => `<div class="seg cd-seg cdsp-seg" role="radiogroup" aria-label="${T('Effort', 'Effort')}">${SPORT_EFF.map((n, i) => `<button class="${on === i + 1 ? 'on' : ''}" data-act="${act}" data-v="${i + 1}" role="radio" aria-checked="${on === i + 1}">${T(n[0], n[1])}</button>`).join('')}</div>`;
/* Fin d'une séance de sport en direct : on demande l'effort, puis clSave enregistre. Fermer la fenêtre enregistre aussi (comme pour le tapis). */
function sportFin(min) {
  const a = S.active, c = a && a.cl; if (!c) return;
  const nom = a.exercises[0].name, k = CARDIO_KIND(nom), bpm = sportPouls(); sportFinE = sportEffPouls(bpm) || 2;
  if (!c.pat) c.pat = Date.now(); clStop(); save();
  window._sportCalc = () => { const el = $('#sportkc'); if (!el) return; const r = cardioCalc(k, min, '', SPORT_NIV[sportFinE], bodyKg()); el.innerHTML = r ? `<b style="font-size:22px">${r.kcal.toLocaleString(LOC())}</b> kcal` : ''; };
  modal(`<h2 style="margin:0 0 4px">${esc(cdNom(nom))}</h2>
    <p class="muted small" style="margin:0 0 12px">${hm(min)} · ${bpm ? T(`Effort proposé d’après ton pouls moyen (${bpm} bpm).`, `Effort suggested from your average heart rate (${bpm} bpm).`) : T('Choisis l’effort pour des calories plus justes.', 'Pick the effort for more accurate calories.')}</p>
    <label>${T('Effort', 'Effort')}</label>${sportSeg('sport-fin-eff', sportFinE)}
    <div class="card" style="margin:2px 0 0;text-align:center;padding:12px"><div class="muted small">${T('Résultat', 'Result')}</div><div id="sportkc"></div></div>
    <button class="btn primary block" data-act="sport-fin-ok" style="margin-top:12px">${T('Enregistrer', 'Save')}</button>`, {id: 'sportfin', onclose: () => { window._sportCalc = null; const eff = sportFinE; setTimeout(() => clSave(min, 0, 0, eff), 0); }});
  window._sportCalc();
}
function sportAct(act, b) {
  if (act === 'sport-pick') { sportSheet(); return true; }
  if (act === 'sport-set') { const r = b.dataset.n || ''; closeModal(); if (r) sportSet(r); return true; }
  if (act === 'sport-autre') { askText(T('Nom du sport :', 'Sport name:'), '', {max: 30}).then(v => { const r = sportPropre(v); if (!r) return; if ($('#sportsheet')) closeModal(); sportSet(r); }); return true; }
  if (act === 'sport-eff') { cv.eff = +b.dataset.v || 2; b.parentNode.querySelectorAll('button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); const r = $('#cvres'); if (r) r.innerHTML = cvResult(); return true; }
  if (act === 'sport-fin-eff') { sportFinE = +b.dataset.v || 2; b.parentNode.querySelectorAll('button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); if (window._sportCalc) window._sportCalc(); return true; }
  if (act === 'sport-fin-ok') { closeModal(); return true; }
  return false;
}
