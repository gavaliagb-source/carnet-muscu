/* ===================== État ===================== */
const DEF_FOLDER = 'Mes routines';
function ex(name, sets, reps, weight = '', note = '') { const o = {name, sets, reps, weight, note}; if (weight === '' && !/traction|dips|pull-up/i.test(name)) o.nw = true; return o; }
function seed() {
  const r = (name, exs) => ({id: uid(), name, exercises: exs});
  return {
    version: 2,
    settings: {unit: 'lb', rest: 150, failDefault: false, onboarded: false},
    routines: [
      r('Upper A', [ex('Développé couché', 2, '6-10'), ex('Rowing barre', 2, '8-12'), ex('Développé militaire haltères', 2, '8-12'), ex('Tirage vertical', 2, '8-12'), ex('Curl haltères', 2, '10-15'), ex('Extension triceps poulie', 2, '10-15')]),
      r('Lower A', [ex('Squat', 2, '6-10'), ex('Soulevé de terre roumain', 2, '8-12'), ex('Presse à cuisses', 2, '10-15'), ex('Leg curl', 2, '10-15'), ex('Mollets debout', 2, '10-15')]),
      r('Upper B', [ex('Développé incliné haltères', 2, '8-12'), ex('Tractions', 2, '6-10', '', 'PDC'), ex('Dips', 2, '8-12'), ex('Rowing poulie assis', 2, '10-12'), ex('Élévations latérales', 2, '12-15')]),
      r('Lower B', [ex('Soulevé de terre', 2, '5-8'), ex('Fentes bulgares', 2, '8-12'), ex('Leg extension', 2, '10-15'), ex('Hip thrust', 2, '8-12'), ex('Mollets assis', 2, '12-15')]),
      r('Bras / Épaules', [ex('Développé militaire', 2, '6-10'), ex('Élévations latérales', 2, '12-20'), ex('Oiseau (deltoïde arrière)', 2, '12-15'), ex('Curl barre EZ', 2, '8-12'), ex('Barre au front', 2, '8-12'), ex('Curl marteau', 2, '10-15')])
    ],
    history: [], body: [], links: {}, active: null
  };
}
/* Loi 25 art. 9.1 (2026-12-23) : avant, tout le monde était inscrit au classement mondial sans rien faire. Une seule fois : ceux qui n'ont pas
   choisi eux-mêmes (pas de lbJ, mis par « Rejoindre les ligues ») sortent ; lbDel fait effacer leur fiche publique lb/{uid} (lbClean). */
function lbMigS(s) { const t = s && s.settings; if (!t || t.lbMig) return; t.lbMig = 1; if (t.lbOn && !t.lbJ) { t.lbOn = null; t.lbDel = 1; } }
function migrate(s) {
  carnetRepare(s);
  s.version = 3;
  delete s.fragSpent; // ancien marchand à fragments (retiré en 9.182)
  delete s.raidTacticalClaims; delete s.raidBetaSessions; delete s.raidNotice; /* 12.128.0 : données de l'ancien raid, plus lues */
  if (!Array.isArray(s.folders)) s.folders = [DEF_FOLDER];
  s.settings = Object.assign({unit: 'lb', rest: 150, failDefault: false, theme: 'noir', sound: true, wake: true}, s.settings || {});
  if (!s.settings.effort) s.settings.effort = s.settings.failDefault ? 'fail' : 'normal';
  if (s.settings.onboarded == null) s.settings.onboarded = (s.history || []).length > 0 || (Array.isArray(s.routines) ? s.routines : []).some(r => r && r.folder && r.folder !== DEF_FOLDER); /* 12.128.0 : une sauvegarde sans routines ne plante plus la migration */
  if (!Array.isArray(s.history)) s.history = [];
  if (!Array.isArray(s.body)) s.body = [];
  if (!s.links || typeof s.links !== 'object') s.links = {};
  if (!s.settings.folded || typeof s.settings.folded !== 'object') s.settings.folded = {};
  if (s.settings.audioMute) { s.settings.sfx = false; delete s.settings.audioMute; } /* 12.17.9 : un seul interrupteur « Sons du jeu » */
  lbMigS(s); /* Loi 25 art. 9.1 (2026-12-23) : sortie unique de l'inscription automatique au classement mondial, voir classements-ligues.js */
  if (s.settings.wakeV !== 2) { s.settings.wake = false; s.settings.wakeV = 2; }
  if (!Array.isArray(s.schedule) || s.schedule.length !== 7) s.schedule = ['', '', '', '', '', '', ''];
  if (ECO_READY) ecoMigrate(s); // économie v2 : fragments → Or (une seule fois ; au démarrage, appelée à la fin du script)
  if (V2_READY) migrateToV2(s); /* Runelift 2.0 : matériaux, village, inventaire, familiers (au démarrage, appelée à la fin du script) */
  if (V2_READY) try { xpCompact(s); } catch (e) {} /* 12.128.0 : gains de plus d'un an regroupés par mois */
  return s;
}
/* Un carnet présent mais illisible (données abîmées, ou erreur d'une nouvelle version dans migrate) n'est JAMAIS écrasé : il est mis de côté
   sous KEY_SOS, l'appli s'ouvre quand même, et le carnet revient tout seul dès qu'une ouverture réussit à le lire (avec les séances faites entre-temps). */
const KEY_SOS = KEY + '-secours';
let loadErr = null;
function loadText(txt) {
  const s = JSON.parse(txt); if (s && typeof s === 'object' && !Array.isArray(s) && s.routines == null && s.history == null) return null; /* seulement des réglages : rien à perdre, comme un nouveau joueur */
  if (!s || !(Array.isArray(s.routines) || Array.isArray(s.history))) throw new Error('carnet sans routines ni séances');
  if (!Array.isArray(s.routines)) s.routines = []; /* 12.128.0 : sans routines, la sauvegarde n'est plus ignorée */
  return migrate(s);
}
function load() {
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const raw = get(KEY), sos = get(KEY_SOS); let now = null;
  if (raw) try { now = loadText(raw); rpKeep(); } catch (e) {
    loadErr = e;
    if (!sos) try { localStorage.removeItem(KEY); localStorage.setItem(KEY_SOS, raw); } catch (x) { try { localStorage.setItem(KEY, raw); } catch (y) {} }
  }
  if (sos || loadErr) try {
    const old = loadText(sos || raw); if (!old) throw new Error('vide');
    const best = now && now.history.length >= old.history.length ? now : old, other = best === old ? now : old; /* déjà restauré depuis le cloud : on garde cette version */
    const ids = new Set(best.history.map(h => h && h.id));
    if (other) best.history.push(...other.history.filter(h => h && !ids.has(h.id)));
    best.history.sort((a, b) => new Date(a.date) - new Date(b.date));
    localStorage.setItem(KEY, JSON.stringify(best)); localStorage.removeItem(KEY_SOS); loadErr = null; return best;
  } catch (e) { loadErr = loadErr || e; }
  if (now) return now;
  const s = migrate(seed()); if (loadErr) { s.settings.onboarded = true; s.routines = []; } return s; /* pas un nouveau joueur : pas d'accueil */
}
let S = load();
// Langue d'un nouvel utilisateur : celle du lien (?lang=), sinon celle choisie sur la page du site, sinon celle du téléphone. Ensuite, c'est son réglage qui compte.
(function () { try {
  if (S.settings.lang || S.settings.onboarded) return;
  let q = (/[?&]lang=(fr|en)\b/.exec(location.search) || [])[1];
  if (!q) try { const v = localStorage.getItem('rl-lang'); if (v === 'fr' || v === 'en') q = v; } catch (e) {}
  const ls = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'fr']).map(x => String(x).toLowerCase());
  S.settings.lang = q || (ls.some(x => x.indexOf('fr') === 0) ? 'fr' : 'en');
} catch (e) {} })();
try { if (isEN()) { const ml = document.querySelector('link[rel="manifest"]'); if (ml) ml.href = 'manifest-en.json'; } } catch (e) {} // installation et raccourcis d'icône dans la langue du joueur
