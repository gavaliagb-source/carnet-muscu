/* ===================== 12.16.7 : historique d'une activité (Cardio, Étirements, Méditation) =====================
   Une seule vue `ahist` ({k}) : période Semaine | Mois | Année, totaux et graphique en barres, calendrier mensuel, détail du jour ou du mois.
   Chaque activité fournit ses séances par AH_SRC[k]() → [{id, date, name, short, min, kc, st, ic}]. */
const AH_SHORT = {walk: ['Tapis', 'Treadmill'], run: ['Course', 'Run'], bike: ['Vélo', 'Bike'], ell: ['Ellip.', 'Ellip.'], stair: ['Escaliers', 'Stairs'], row: ['Rameur', 'Rower'], rope: ['Corde', 'Rope']};
const ahShort = n => { const w = String(n || '').replace(/^(routine|après|after|mes|my)\s+/i, '').split(/[\s—–\-·,]+/).filter(Boolean)[0] || ''; return w.length > 8 ? w.slice(0, 7) + '.' : w; };
const AH_SRC = {
  cardio: () => S.history.flatMap(h => h.exercises.filter(e => e.sets.some(s => s.u === 'c')).map((e, i) => {
    const sets = e.sets.filter(s => s.u === 'c'), k = CARDIO_KIND(e.name), kv = CV_KINDS.find(x => x[0] === k), nm = cdNom(e.name); /* un sport : « Natation », pas « Cardio · Natation » */
    return {id: h.id + ':' + i, date: h.date, name: nm, short: T(...(AH_SHORT[k] || [ahShort(nm), ahShort(nm)])), min: sets.reduce((a, s) => a + (+s.r || 0), 0), kc: sets.reduce((a, s) => a + (+s.kc || 0), 0), st: sets.reduce((a, s) => a + (+s.st || 0), 0), ic: kv ? kv[3] : sportReste(e.name) ? 'csport' : 'heart', k, tk: (sets.find(s => s.tk) || {}).tk, steps: sets.reduce((a, s) => a + (+s.steps || 0), 0), km: Math.round(sets.reduce((a, s) => a + (+s.km || 0), 0) * 100) / 100};
  })),
  stretch: () => (S.stretchLog || []).map(x => ({id: x.id || x.date, date: x.date, name: x.name || T('Étirements', 'Stretching'), short: x.rid === 'st_free' ? T('Libre', 'Free') : ahShort(x.name), min: (+x.sec || 0) / 60, ic: 'person'})),
  med: () => (S.medLog || []).map(x => ({id: x.id, date: x.date, name: x.name || T('Méditation', 'Meditation'), short: x.kind === 'free' ? T('Libre', 'Free') : ahShort(x.name), min: (+x.sec || 0) / 60, ic: x.kind === 'free' ? 'moon' : 'wind'}))
};
const AH_TITLE = {cardio: ['Historique de cardio', 'Cardio history'], stretch: ['Historique des étirements', 'Stretching history'], med: ['Historique des méditations', 'Meditation history']};
const AH_MET = {cardio: [['min', 'Min', 'Min'], ['kc', 'Kcal', 'Kcal'], ['st', 'Pas', 'Steps']], stretch: [['min', 'Min', 'Min'], ['n', 'Séances', 'Sessions']], med: [['min', 'Min', 'Min'], ['n', 'Séances', 'Sessions']]};
const ahSt = {};
const ahS = k => ahSt[k] = ahSt[k] || (() => { const n = new Date(); return {p: 'month', m: 'min', y: n.getFullYear(), mo: n.getMonth(), sel: null}; })();
