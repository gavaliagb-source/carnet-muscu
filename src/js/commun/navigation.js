/* ---------- Navigation façon Hevy (pile d'écrans) ---------- */
var DV = 0, PC = {}; // cache gardé d'un affichage à l'autre tant que les données ne changent pas (DV monte à chaque sauvegarde)
const pcSig = () => DV + '|' + S.history.length + '|' + (S.body || []).length + '|' + LOC() + '|' + dkey(new Date()) + '|' + (S.settings.unit || '');
var RC = {}; // petit cache remis à zéro à chaque affichage et à chaque sauvegarde (évite de recalculer 50 fois la même chose)
const ROOT_TABS = ['day', 'train', 'stretch', 'cardio', 'timers', 'med', 'village', 'coach', 'friends', 'guild', 'profile'];
const TR_SUB = ['day', 'train', 'cardio', 'timers', 'stretch', 'med']; // l'onglet Entraînement : Jour, Muscu, Cardio (+ Intervalles), Récup (Étirements + Méditation) (12.101.0)
const tabOf = v => TR_SUB.includes(v) ? 'train' : v;
function lastTab() { try { const t = localStorage.getItem('cm-tab'); return ROOT_TABS.includes(t) && t !== 'coach' ? (t === 'guild' ? 'village' : t) : 'train'; } catch (e) { return 'train'; } }
let stack = S.active ? [{v: 'train'}, {v: 'workout'}] : [{v: 'day'}]; // 12.92 : l'appli s'ouvre sur Aujourd'hui (Muscu si une séance est en cours)
/* Garde l'onglet et la position quand on rafraîchit la page */
addEventListener('pagehide', () => { try { if (stack.length === 1) sessionStorage.setItem('cm-scroll', stack[0].v + ':' + Math.round(scrollY)); else sessionStorage.removeItem('cm-scroll'); } catch (e) {} });
const cur = () => stack[stack.length - 1];
let woY = 0;
/* 12.248.0 : touchers rapides. Un 2e toucher au même endroit, moins de 350 ms après le premier, est ignoré si l'écran a changé
   entre les deux (page, fenêtre, écran du Donjon) ou si ce n'est plus le même bouton sous le doigt : on ne peut pas viser un bouton
   qu'on n'a pas encore vu. Le même bouton resté en place (− / +, case à cocher) se touche aussi vite qu'on veut ; ← et × aussi.
   Le Puits des Runes a sa propre garde (rf-ui.js). Un clic lancé par le code (isTrusted faux) passe toujours.
   Tests automatisés (navigator.webdriver) : ils cliquent en quelques millisecondes, la garde ne sert que si le test pose window.rlTapOn (tests/taps-browser.js). */
const tapG = {t: -1e9, x: 0, y: 0, k: '', c: ''};
function tapKey(t) {
  let c = t && t.closest && t.closest('[data-act],[data-tab],[data-ar],[data-askc],button,a,summary,label,input,select,textarea,[role=button]');
  if (!c) return t && t.classList && t.classList.contains('modal') ? 'fond' : '';
  /* toucher le texte d'une étiquette envoie un 2e clic à sa case : les deux comptent pour le même bouton */
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(c.tagName) && c.labels && c.labels[0]) c = c.labels[0];
  const d = c.dataset; return c.tagName + '|' + (d.act || d.tab || d.ar || Object.keys(d)[0] || '') + '|' + (c.id || '');
}
function tapCtx() {
  let a = ''; try { if (typeof RFUI === 'object' && document.getElementById('rf')) { const s = RFUI._state(), r = s.run; a = s.screen + ':' + (r ? r.ante + ':' + r.kind + ':' + (r.over || '') : ''); } } catch (e) {}   /* 12.255.0 : le Donjon est le Puits des Runes */
  /* la fenêtre du dessus, reconnue par son titre (ou son texte) sans les chiffres : une fenêtre qui se redessine à chaque + reste « la même » */
  const m = modals.length ? modals[modals.length - 1] : null, sh = m && m.firstChild, h = sh && sh.querySelector ? sh.querySelector('h1,h2,h3') : null;
  const sig = sh ? (sh.id || '') + ':' + String((h ? h.textContent : sh.textContent) || '').replace(/[\d\s]+/g, '').slice(0, 40) : '';
  let o = ''; try { o = ['pick', 'dpk', 'chesto', 'vidp'].filter(id => document.getElementById(id)).join() + (obSt ? 'ob' + obSt.i : '') + (tourSt ? 'tour' + (tourSt.i == null ? '' : tourSt.i) : ''); } catch (e) {}
  return stack.length + '|' + (stack.length ? cur().v : '') + '|' + modals.length + '|' + sig + '|' + o + '|' + a;
}
document.addEventListener('click', e => {
  if (!e.isTrusted || !e.target || (navigator.webdriver && !window.rlTapOn) || (e.target.closest && e.target.closest('#rf, .rf, #bastion'))) return;
  const now = e.timeStamp || performance.now(), /* l'heure du toucher lui-même : sur un téléphone lent, le 2e toucher attend la fin du 1er avant d'être traité */ k = tapKey(e.target), c = tapCtx(), near = Math.hypot(e.clientX - tapG.x, e.clientY - tapG.y) < 28;
  /* écran changé : tout toucher au même endroit est ignoré, même hors d'un bouton (le dé d'un coffre qui vient de s'ouvrir se lançait tout seul) */
  if (near && now - tapG.t < 350 && (c !== tapG.c || (k && k !== tapG.k)) && !(k && k === tapG.k && /\|(back|close)\|/.test(k))) { tapG.t = now; e.stopImmediatePropagation(); e.preventDefault(); return; }
  if (k || now - tapG.t >= 350) { tapG.t = now; tapG.x = e.clientX; tapG.y = e.clientY; tapG.k = k; tapG.c = c; }
}, true);
function go(v, p = {}) { secEdit = null; navAnim = 'fwd'; if (cur().v === 'workout') woY = scrollY; cur().y = Math.round(scrollY); stack.push({v, ...p}); render(); window.scrollTo(0, 0); hSync(); }
function back() {
  if (stack.length < 2) return; secEdit = null;
  if (cur().v === 'redit' && rdirty && !ask('Quitter sans enregistrer les modifications?')) return;
  stack.pop(); navAnim = 'back'; render(); const _y = cur().y || 0; window.scrollTo(0, _y); if (_y) setTimeout(() => window.scrollTo(0, _y), 60);
  if (cur().v === 'workout') setTimeout(() => { if (woY) window.scrollTo(0, woY); else scrollCur(); }, 30);
}
const TABY = {};
function setRoot(v) { if (v === 'guild') { stack = [{v: 'village'}, {v: 'guild'}]; secEdit = null; return; } stack = [{v}]; secEdit = null; } /* 12.46.0 : la carte du Village est verrouillée ; l'ancien contenu de la Guilde (Aventure) s'ouvre par-dessus */ /* 12.40.0 : l'onglet Guilde est fusionné au Village (son contenu s'affiche sous la carte) */
var GM_SKIN = ['village', 'vint', 'trophies', 'ranks', 'grim', 'world', 'bosslab', 'gchat', 'guild', 'ghero', 'gquests', 'graid', 'gguild', 'gleague', 'gseason', 'garmory', 'shadows', 'bestiary', 'medals'];
const onGV = () => ['guild', 'village'].includes(cur().v);
/* Geste « retour » du téléphone : une seule entrée d'historique « sentinelle », armée seulement quand il y a quelque chose à fermer
   (fenêtre ouverte ou sous-page). Le geste fait alors exactement comme la flèche ←; sinon il quitte l'appli. */
let hArmed = false, hIgnore = false;
const hNeed = () => modals.length > 0 || stack.length > 1 || !!document.getElementById('dpk') || !!document.getElementById('pick');
function hSync() {
  if (hIgnore) return;
  try {
    if (hNeed() && !hArmed) { history.pushState({rl: 1}, ''); hArmed = true; }
    else if (!hNeed() && hArmed) { hIgnore = true; hArmed = false; history.back(); }
  } catch (e) {}
}
window.addEventListener('popstate', () => {
  hArmed = false;
  if (hIgnore) { hIgnore = false; hSync(); return; }
  if (document.getElementById('pick')) document.getElementById('pick').remove(); /* 12.158.0 : menu Photo */
  else if (document.getElementById('dpk')) dpClose(); /* 12.151.0 : retour du téléphone = fermer notre calendrier seulement */
  else if (modals.length) closeModal(); else if (stack.length > 1) back();
  hSync();
});
setInterval(hSync, 250);
let histMode = 'list', progTab = 'ex', volPeriod = 'cur', bodyMetric = 'w', progEx = null;
const now0 = new Date();
let cal = {y: now0.getFullYear(), m: now0.getMonth(), sel: null};

