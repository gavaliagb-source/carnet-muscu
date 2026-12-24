/* ---------- Mes thèmes (préréglages de couleurs créés par l'utilisateur) ---------- */
const myThemes = () => (S.settings.myThemes = S.settings.myThemes || []);
const thmNow = () => ({theme: S.settings.theme || 'oled', accent: S.settings.accent || '', bg: S.settings.bg || ''});
const thmIsOn = t => { const n = thmNow(); return t.theme === n.theme && (t.accent || '') === n.accent && (t.bg || '') === n.bg; };
function thmSwatch() {
  const de = getComputedStyle(document.documentElement);
  return {sbg: de.getPropertyValue('--bg').trim() || '#0f1114', sacc: de.getPropertyValue('--accent').trim() || '#c6f135'};
}
function thmApply(t) {
  S.settings.theme = t.theme || 'noir';
  if (t.accent) S.settings.accent = t.accent; else delete S.settings.accent;
  if (t.bg) S.settings.bg = t.bg; else delete S.settings.bg;
  save(); applyTheme(); render();
}
function myThemesHtml() {
  const L = myThemes();
  return `<label style="margin-top:16px">${T('Mes thèmes', 'My themes')}</label>
    ${L.length ? `<div class="mythl">${L.map(t => `<div class="mythr ${thmIsOn(t) ? 'on' : ''}"><button class="mythb" data-act="mythm" data-id="${t.id}"><span class="sw2" style="background:linear-gradient(135deg,${esc(t.sbg)} 50%,${esc(t.sacc)} 50%)"></span><span class="mythn">${esc(t.n)}</span>${thmIsOn(t) ? `<span class="mythk">${ic('check', 16)}</span>` : ''}</button><button class="mythx" data-act="mythm-menu" data-id="${t.id}" aria-label="Options">${ic('more', 18)}</button></div>`).join('')}</div>`
      : `<p class="muted small" style="margin:2px 0 0">${T('Choisis tes couleurs plus bas, puis enregistre-les ici pour les remettre d’un seul toucher.', 'Pick your colors below, then save them here to switch back in one tap.')}</p>`}
    <button class="btn sm block" data-act="mythm-save" style="margin-top:8px">＋ ${T('Enregistrer mes couleurs actuelles', 'Save my current colors')}</button>`;
}
const THEMES = [['noir', 'Noir & lime', '#c6f135'], ['oled', 'Noir OLED', '#c6f135'], ['clair', 'Clair', '#1f9d55'], ['bleu', 'Bleu glace', '#4cc9f0'],
  ['hevy', 'Bleu électrique', '#1e88ff'], ['rouge', 'Rouge', '#ff5a5f'], ['violet', 'Violet', '#b388ff'], ['orange', 'Orange', '#ff9f1c'], ['rose', 'Rose', '#ff6fae'], ['menthe', 'Menthe', '#3ee6b0'], ['or', 'Or', '#f5c542'], ['foret', 'Forêt', '#7bc96f'], ['papier', 'Papier', 'linear-gradient(90deg,#ded5be 50%,#a82a16 50%)'], ['encre', 'Encre rouge', 'linear-gradient(90deg,#1f1814 50%,#e0452a 50%)'], ['presse', 'Bleu de presse', 'linear-gradient(90deg,#182c57 50%,#ece3cd 50%)'], ['auto', 'Auto (système)', 'linear-gradient(90deg,#f3f4f6 50%,#0f1114 50%)']];
/* Papier, encre rouge et bleu de presse sont des ensembles : les choisir enlève la couleur et le fond perso, sinon le thème ne se verrait pas. */
const THEME_SETS = ['papier', 'encre', 'presse'];
function themePick(k) {
  S.settings.theme = k;
  if (THEME_SETS.includes(k)) { delete S.settings.accent; delete S.settings.bg; }
}
function gcBubbleInk(accent) {
  const match = /^#([a-f0-9]{6})$/i.exec(accent);
  if (!match) return '#000000';
  const rgb = match[1].match(/../g).map(channel => {
    const value = parseInt(channel, 16) / 255;
    return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
  });
  const luminance = .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
  return (luminance + .05) / .05 >= 1.05 / (luminance + .05) ? '#000000' : '#ffffff';
}
function applyTheme() {
  try { document.body.style.zoom = {sm: '0.9', lg: '1.15', xl: '1.3'}[S.settings.fontScale] || ''; } catch (e) {}
  let t = S.settings.theme || 'oled';
  if (t === 'auto') t = matchMedia('(prefers-color-scheme: light)').matches ? 'clair' : 'noir';
  const de = document.documentElement;
  de.dataset.theme = t;
  de.classList.add('lux');
  const a = S.settings.accent;
  if (a && /^#[0-9a-f]{6}$/i.test(a)) {
    const n = parseInt(a.slice(1), 16), lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    de.style.setProperty('--accent', a); de.style.setProperty('--accent-ink', lum > 0.6 ? '#111111' : '#ffffff');
    de.style.setProperty('--has-bg', `color-mix(in srgb, ${a} 18%, var(--card))`); de.style.setProperty('--has-line', `color-mix(in srgb, ${a} 45%, var(--card))`);
  } else ['--accent', '--accent-ink', '--has-bg', '--has-line'].forEach(k => de.style.removeProperty(k));
  const bg = S.settings.bg, BGV = ['--bg', '--card', '--card2', '--line', '--text', '--muted', 'color-scheme', '--done-bg'];
  if (bg && /^#[0-9a-f]{6}$/i.test(bg)) {
    const n = parseInt(bg.slice(1), 16), lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255, light = lum > 0.55;
    const mix = (p, c) => `color-mix(in srgb, ${bg} ${100 - p}%, ${c})`;
    de.style.setProperty('--bg', bg);
    de.style.setProperty('--card', light ? mix(4, '#000') : mix(7, '#fff'));
    de.style.setProperty('--card2', light ? mix(8, '#000') : mix(12, '#fff'));
    de.style.setProperty('--line', light ? mix(15, '#000') : mix(18, '#fff'));
    de.style.setProperty('--text', light ? '#14181f' : '#eef0f3'); de.style.setProperty('--muted', light ? '#5f6b7a' : '#9aa3b0');
    de.style.setProperty('--done-bg', `color-mix(in srgb, ${bg} 80%, #22c55e)`);
    de.style.setProperty('color-scheme', light ? 'light' : 'dark');
    if (light) {
      const acc = (S.settings.accent || getComputedStyle(de).getPropertyValue('--accent').trim() || '').toLowerCase();
      if (/^#[0-9a-f]{6}$/.test(acc)) {
        // Fond clair : on fonce la couleur juste assez pour qu'elle reste lisible (contraste ≥ 3), sans changer sa teinte.
        const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(1 + i, 3 + i), 16)), lin = c => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };
        const L = c => .2126 * lin(c[0]) + .7152 * lin(c[1]) + .0722 * lin(c[2]), cr = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
        const lb = L(rgb(bg)), a0 = rgb(acc); let k = 1, c = a0;
        while (k > .45 && cr(L(c), lb) < 3) { k -= .04; c = a0.map(v => Math.round(v * k)); }
        if (k < 1) { const hx = '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); de.style.setProperty('--accent', hx); de.style.setProperty('--accent-ink', L(c) > .4 ? '#111111' : '#ffffff'); }
      }
    }
  } else BGV.forEach(k => de.style.removeProperty(k));
  const computed = getComputedStyle(de);
  de.style.setProperty('--gc-ink', gcBubbleInk(computed.getPropertyValue('--accent').trim()));
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = computed.getPropertyValue('--bg').trim();
  if (typeof updAppIcon === 'function') updAppIcon();
}

let appIconT = null;
function updAppIcon() { clearTimeout(appIconT); appIconT = setTimeout(updAppIconNow, 600); }
async function updAppIconNow() {
  // Icône aux couleurs de l'utilisateur retirée : on nettoie l'ancien cache et on garde l'icône d'origine.
  try {
    if (S.settings.iconKey) { delete S.settings.iconKey; saveLocal(); }
    if ('caches' in window && await caches.has('carnet-user-icon')) await caches.delete('carnet-user-icon');
  } catch (e) {}
}
applyTheme();
try { matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (S.settings.theme === 'auto') { applyTheme(); render(); } }); } catch (e) {}
const BGS = ['#000000', '#0f1114', '#111827', '#0b1a2e', '#1a1030', '#0f2018', '#2a1414', '#1c1917', '#f3f4f6', '#fff7ed', '#eef6ff'];
const ACCENTS = ['#c6f135', '#1e88ff', '#4cc9f0', '#3ee6b0', '#7bc96f', '#f5c542', '#ff9f1c', '#ff5a5f', '#ff6fae', '#b388ff', '#ffffff'];
const incr = () => +S.settings.inc > 0 ? +S.settings.inc : (S.settings.unit === 'kg' ? 2.5 : 5);
/* Petits muscles (épaules, bras) : saut plus petit par défaut. Modifiable par exercice. */
const SMALL_MUS = ['delts', 'biceps', 'triceps', 'forearms', 'abductors', 'adductors'];
function isDB(name) { const L = typeof libEntry === 'function' ? libEntry(name) : null; return (L && L.eq === 'dumbbell') || /halt[eè]re|dumbbell/i.test(name); }
/* Charge écrite par côté : tu écris les disques d'un seul côté, l'appli garde le vrai total (côté × 2 + barre) pour le volume, les records et les stats */
const sideOf = n => { const x = exercisePreference(S.side, n); return x && x.on ? x : null; };
const sideBarDef = n => {
  const eq = LIBMAP[exerciseId(n)]?.eq;
  const bar = eq ? /barbell|smith machine|trap bar/.test(eq)
    : /barre|barbell|smith|\bez\b|trap bar|hex/i.test(n || '') && !/halt[eè]re|dumbbell|poulie|c[aâ]ble|cable/i.test(n || '');
  return bar ? (S.settings.bar != null ? +S.settings.bar : (U() === 'kg' ? 20 : 45)) : 0;
};
const weightText = w => w === '' || w == null || !Number.isFinite(+w) ? w : String(Math.round(+w * 100) / 100);
const sideText = (w, bar) => String(Math.round(((+w - bar) / 2) * 100) / 100);
const wShow = (n, w) => { const x = sideOf(n); return !x || w === '' || w == null || isNaN(+w) ? weightText(w) : sideText(w, +x.bar || 0); };
/* Dans un champ, même écriture que le reste de l'écran : « 174,5 » en français (la saisie accepte les deux). */
const wIn = (n, w) => { const x = wShow(n, w); return isEN() || x == null ? x : String(x).replace('.', ','); };
const wSave = (n, v) => { const x = sideOf(n); if (!x || v === '' || v == null) return v; const t = +String(v).replace(',', '.'); return isNaN(t) ? v : String(Math.round((t * 2 + (+x.bar || 0)) * 100) / 100); };
/* Les charges préremplies sont déjà des totaux. Seule une saisie manuelle peut être réinterprétée lors du changement de mode. */
function setLiveWeight(st, w, entry) {
  st.w = w;
  if (entry && w !== '' && Number.isFinite(+w)) st.weightEntry = entry;
  else delete st.weightEntry;
}
function sideUpdateLive(n, previousBar, keepTotal = false) {
  const x = sideOf(n), k = exerciseKey(n);
  for (const e of S.active?.exercises || []) {
    if (exerciseKey(e.name) !== k) continue;
    for (const st of e.sets) {
      if (!st.weightEntry) continue;
      if (!x || keepTotal) delete st.weightEntry;
      else if (previousBar == null && st.weightEntry === 'total') setLiveWeight(st, wSave(n, st.w), 'side');
      else if (previousBar != null && st.weightEntry === 'side') setLiveWeight(st, wSave(n, sideText(st.w, previousBar)), 'side');
    }
  }
}
function incFor(name) {
  const v = exercisePreference(S.incs, name); if (+v > 0) return +v;
  const L = typeof libEntry === 'function' ? libEntry(name) : null;
  if (L && L.p.some(m => SMALL_MUS.includes(m))) return S.settings.unit === 'kg' ? 1 : 2.5;
  return incr();
}
const INC_OPTS = () => S.settings.unit === 'kg' ? [0.5, 1, 1.25, 2, 2.5, 5] : [1, 2.5, 5, 10];
/* Sauvegarde différée : plusieurs actions rapprochées (séries cochées) = une seule écriture, 400 ms après la dernière.
   Écriture immédiate quand l'appli passe en arrière-plan ou se ferme, pour ne rien perdre. */
let saveT = 0;
function saveLocalNow() { clearTimeout(saveT); saveT = 0; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { notice(T('⚠️ Sauvegarde impossible : la mémoire du navigateur est pleine. Exporte tes données dans Réglages.', '⚠️ Could not save: browser storage is full. Export your data in Settings.'), false); } }
function saveLocal(now) { if (now) { saveLocalNow(); return; } clearTimeout(saveT); saveT = setTimeout(saveLocalNow, 400); }
window.addEventListener('pagehide', () => { if (saveT) saveLocalNow(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && saveT) saveLocalNow(); });
function save() {
  if (S.active && !S.active.syncId) S.active.syncId = 'workout-' + uid();
  if (S.cb && S.cb.on) S.cb.lt = Date.now(); /* heure du dernier changement sur cet appareil, montrée en cas de conflit de synchro */
  RC = {}; DV++; saveLocal(); if (typeof queueCloud === 'function') queueCloud(); if (typeof gdQueue === 'function') gdQueue(); cbQueue();
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

