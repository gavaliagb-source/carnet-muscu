/* ===================== Stockage solide du carnet (24 déc. 2026) =====================
   La mémoire du navigateur (localStorage, environ 5 Mo) se remplit en un an ou deux chez un joueur qui note séances
   et repas tous les jours. Le carnet complet est donc aussi gardé dans IndexedDB (la vraie mémoire de l'appli, sans
   petite limite), et l'appli demande au téléphone de ne jamais l'effacer pour faire de la place (storage.persist).
   - Chaque sauvegarde écrit d'abord le carnet complet dans IndexedDB, puis dans localStorage.
   - localStorage plein : on y garde une version allégée (les 120 derniers jours de séances, 60 jours de repas), juste
     pour que l'appli s'ouvre tout de suite ; KEY_LITE dit que le carnet complet est dans IndexedDB.
   - À l'ouverture, si localStorage n'a que la version allégée, le carnet complet est relu dans IndexedDB en quelques
     millisecondes et remplace l'allégé (même chemin que l'arrivée d'un carnet du nuage). Rien n'est écrit avant.
   - Les joueurs dont le carnet tient dans localStorage ne voient aucune différence : IndexedDB est leur copie de plus. */
const KEY_LITE = KEY + '-allege';
const ST_DB = 'runelift-carnet', ST_STORE = 'etat';
let carDb = null, carReady = false, carWait = false;
function carOpen() {
  if (carDb) return Promise.resolve(carDb);
  return new Promise((ok, ko) => {
    try {
      const r = indexedDB.open(ST_DB, 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore(ST_STORE); } catch (e) {} };
      r.onsuccess = () => { carDb = r.result; ok(carDb); };
      r.onerror = () => ko(r.error); r.onblocked = () => ko(new Error('blocked'));
    } catch (e) { ko(e); }
  });
}
function carGet() { return carOpen().then(db => new Promise((ok, ko) => { const q = db.transaction(ST_STORE, 'readonly').objectStore(ST_STORE).get(KEY); q.onsuccess = () => ok(q.result || null); q.onerror = () => ko(q.error); })); }
function carPut(rec) { return carOpen().then(db => new Promise((ok, ko) => { const tx = db.transaction(ST_STORE, 'readwrite'); tx.objectStore(ST_STORE).put(rec, KEY); tx.oncomplete = () => ok(true); tx.onerror = () => ko(tx.error); tx.onabort = () => ko(tx.error); })); }
/* Version allégée : de quoi ouvrir l'appli et noter une séance, en attendant le carnet complet */
function carLite(o) {
  const L = {...o}, h0 = dkey(new Date(Date.now() - 120 * 864e5)), f0 = dkey(new Date(Date.now() - 60 * 864e5));
  if (Array.isArray(L.history)) L.history = L.history.filter(h => !h || !h.date || dkey(h.date) >= h0);
  if (L.food && L.food.log && typeof L.food.log === 'object') { const g = {}; Object.keys(L.food.log).forEach(d => { if (d >= f0) g[d] = L.food.log[d]; }); L.food = {...L.food, log: g}; }
  if (L.xpb && typeof L.xpb === 'object') L.xpb = {};
  return L;
}
/* Écrit le carnet. Cas courant : localStorage tout de suite (rien ne se perd si l'appli est tuée), puis la copie
   IndexedDB au plus toutes les 5 s. localStorage plein : IndexedDB d'abord, et seulement ensuite la version allégée,
   pour que l'allégé ne soit jamais plus récent que le carnet complet. */
let carChain = Promise.resolve(), carLast = 0, carT = 0, carJ = null;
function carIdb(json, t) { return carChain = carChain.then(() => carPut({t, j: json})); }
function carSave(json) {
  const t = Date.now();
  let lite = null; try { lite = localStorage.getItem(KEY_LITE); } catch (e) {}
  if (!carReady) { /* relecture du démarrage pas finie : on n'écrase jamais le carnet complet avec l'allégé */
    if (!lite) try { localStorage.setItem(KEY, json); tabWrote(json); } catch (e) {}
    carWait = true; return;
  }
  let ok = false; try { localStorage.setItem(KEY, json); ok = true; tabWrote(json); } catch (e) {}
  if (ok) {
    if (lite) try { localStorage.removeItem(KEY_LITE); } catch (e) {}
    carJ = json; if (carT) return; const run = () => { carT = 0; carLast = Date.now(); const j = carJ; carJ = null; if (tabStale()) return; /* un autre onglet a écrit depuis : il garde sa propre copie */ carIdb(j, Date.now()).catch(() => {}); };
    const wait = 5000 - (Date.now() - carLast); if (wait <= 0) run(); else carT = setTimeout(run, wait); return;
  }
  carIdb(json, t).then(() => { try { const l = JSON.stringify(carLite(S)); localStorage.setItem(KEY, l); tabWrote(l); localStorage.setItem(KEY_LITE, String(t)); } catch (e) {} },
    () => notice(T('Sauvegarde impossible : la mémoire du téléphone est pleine. Exporte tes données dans Réglages.', 'Could not save: phone storage is full. Export your data in Settings.'), false));
}
/* À l'ouverture : demande un stockage permanent, puis relit le carnet complet si localStorage n'a que l'allégé */
function carBoot() {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => { if (!p) navigator.storage.persist().catch(() => {}); }).catch(() => {}); } catch (e) {}
  let lite = null; try { lite = localStorage.getItem(KEY_LITE); } catch (e) {}
  const done = () => { carReady = true; if (carWait) { carWait = false; try { saveLocalNow(); } catch (e) {} } };
  if (!lite) { done(); return Promise.resolve(false); }
  return carGet().then(rec => {
    if (!rec || !rec.j || !(rec.t >= +lite)) { done(); return false; } /* carnet complet introuvable ou plus vieux : on garde l'allégé */
    let full = null; try { full = JSON.parse(rec.j); } catch (e) {}
    if (!full || typeof full !== 'object') { done(); return false; }
    S = migrate(full);
    try { RC = {}; PC = {}; DV++; prcMemo = null; bwMemo.clear(); autoMemo.clear(); } catch (e) {}
    done(); try { render(); } catch (e) {}
    return true;
  }).catch(() => { done(); return false; });
}
/* Tout effacer, suppression du compte : la copie IndexedDB part aussi */
function carClear() { try { clearTimeout(carT); carT = 0; carJ = null; localStorage.removeItem(KEY_LITE); } catch (e) {} return carOpen().then(db => new Promise(ok => { const tx = db.transaction(ST_STORE, 'readwrite'); tx.objectStore(ST_STORE).delete(KEY); tx.oncomplete = tx.onerror = () => ok(); })).catch(() => {}); }
setTimeout(() => { if (typeof render === 'function') carBoot(); }, 0);
