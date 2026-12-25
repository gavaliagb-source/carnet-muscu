/* ===================== Deux onglets ouverts ===================== */
/* Dans un navigateur, l'appli peut être ouverte deux fois (deux onglets, ou un onglet et l'appli installée) : même mémoire, mais chacun a son propre S.
   Sans protection, l'onglet resté derrière effaçait la séance de l'autre à son premier enregistrement. Chaque écriture laisse donc une marque
   (tabLast, demarrage.js) : une marque inconnue avant d'écrire, ou au retour sur l'onglet, veut dire qu'un autre onglet a écrit. On réunit alors les deux
   avec la fusion entre appareils (reconcileAccount) ; tabBase est la dernière version commune. Aucune lecture en ligne. */
const TAB_ID = Math.random().toString(36).slice(2, 8);
let tabN = 0, tabGone = false, tabPrev = null; /* tabPrev : version commune d'avant ma dernière écriture */
const tabMark = () => { try { return localStorage.getItem(KEY_TAB); } catch (e) { return tabLast; } };
const tabStale = () => tabMark() !== tabLast;
/* La marque dit qui a écrit et ce qu'il avait vu : « onglet.numéro|autre.numéro… », le dernier qui a écrit en premier.
   Deux écritures au même instant : l'autre n'a pas vu la mienne, donc ce qui lui manque n'est pas « effacé ». */
const tabVec = m => String(m || '').split('|').filter(Boolean).map(x => x.split('.'));
function tabSeen(mark) { if (!tabN) return true; const v = tabVec(mark), e = v.find(x => x[0] === TAB_ID); return e ? +e[1] >= tabN : v.length >= 8; }
/* Après chaque écriture réussie dans localStorage (stockage.js) */
function tabWrote(json) {
  tabPrev = tabBase; tabBase = json; const v = [...tabExtra, ...tabVec(tabLast).filter(x => !tabExtra.some(y => y[0] === x[0]))].filter(x => x[0] !== TAB_ID).slice(0, 7); tabExtra = [];
  tabLast = [[TAB_ID, ++tabN], ...v].map(x => x.join('.')).join('|');
  try { localStorage.setItem(KEY_TAB, tabLast); } catch (e) { tabLast = tabMark(); }
}
/* Avant d'écrire : faux = ne pas écrire (l'autre onglet a tout effacé). */
function tabReady() {
  if (tabGone) return false;
  if (!tabStale()) return true;
  let raw = null; try { raw = localStorage.getItem(KEY); } catch (e) { return true; }
  if (raw == null) { tabGone = true; setTimeout(() => location.reload(), 50); return false; } /* compte supprimé ou carnet effacé : ne pas le réécrire */
  const mark = tabMark(), seen = tabSeen(mark); if (!seen && tabPrev) tabBase = tabPrev; try { tabMerge(raw); } catch (e) { console.warn('onglets', e); }
  tabBase = raw; tabLast = mark; if (!seen) setTimeout(() => saveLocal(), 0); /* ma part manque encore dans la mémoire */ return true;
}
function tabMerge(raw) {
  const there = migrate(JSON.parse(raw)), base = tabBase ? migrate(JSON.parse(tabBase)) : null, here = S;
  const h = accountSnapshot(here), t = accountSnapshot(there), out = reconcileAccount(base && accountSnapshot(base), h, t);
  /* Une séance différente commencée dans chaque onglet : on garde celle où il y a le plus de séries faites. */
  const a = h.syncWorkout, b = t.syncWorkout, n = w => (w.exercises || []).reduce((k, e) => k + (e.sets || []).filter(s => s.done).length, 0);
  if (a && b && out.syncWorkout && a.syncId !== b.syncId) out.syncWorkout = n(b) > n(a) ? b : a;
  /* Champs propres à l'appareil, hors de la fusion entre appareils : ici c'est le même appareil. */
  const pick = (x, y, z) => sameData(x, z) ? y : x, own = {}, set = {};
  ['cb', 'cloud', 'gd', ...CB_DEVICE_FIELDS].forEach(k => { own[k] = pick(here[k], there[k], base ? base[k] : undefined); });
  CB_DEVICE_SETTINGS.forEach(k => { set[k] = pick(here.settings[k], there.settings[k], base ? base.settings[k] : undefined); });
  applyAccount(out);
  Object.keys(own).forEach(k => { if (own[k] === undefined) delete S[k]; else S[k] = own[k]; });
  Object.keys(set).forEach(k => { if (set[k] === undefined) delete S.settings[k]; else S.settings[k] = set[k]; });
  RC = {}; DV++; setTimeout(() => { try { render(); } catch (e) {} }, 0);
}
/* Onglet affiché : suit l'autre tout de suite. Onglet caché : attend d'être rouvert (ou d'écrire). */
function tabPull() { if (!document.hidden && !tabGone && tabStale()) tabReady(); }
/* J'ai écrit par-dessus l'autre onglet au même instant, et il s'est peut-être fermé depuis : son message contient encore sa version, je la réunis à la mienne. */
let tabTheirs = null, tabExtra = [];
function tabCrossed(mark) {
  const a = tabVec(mark)[0], raw = tabTheirs; tabTheirs = null;
  if (!raw || !a || a[0] === TAB_ID || tabGone || tabStale() || tabVec(tabLast).some(x => x[0] === a[0] && +x[1] >= +a[1])) return;
  const mine = tabBase; if (!tabSeen(mark) && tabPrev) tabBase = tabPrev;
  try { tabMerge(raw); } catch (e) { console.warn('onglets', e); }
  tabBase = mine; tabExtra.push(a); saveLocal(true);
}
window.addEventListener('storage', e => { if (e.key === KEY && e.newValue) tabTheirs = e.newValue; if (e.key === KEY_TAB && e.newValue) try { tabCrossed(e.newValue); } catch (x) {} if (e.key === KEY_TAB || e.key === null) setTimeout(tabPull, 30); });
document.addEventListener('visibilitychange', tabPull);
window.addEventListener('focus', tabPull); window.addEventListener('pageshow', tabPull);
window.addEventListener('blur', () => { if (saveT) saveLocalNow(); }); /* on passe à l'autre fenêtre : elle doit déjà tout avoir */
