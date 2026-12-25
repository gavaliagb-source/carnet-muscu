'use strict';
const KEY = 'carnet-muscu-v1';
const KEY_TAB = KEY + '-onglet'; /* marque du dernier onglet qui a écrit (synchro/onglets.js), lue AVANT le carnet */
let tabLast = null, tabBase = null; try { tabLast = localStorage.getItem(KEY_TAB); tabBase = localStorage.getItem(KEY); } catch (e) {}
/* La liste des exercices (const EXOS) est dans exos.js, chargé juste avant ce script : un seul fichier, mis en cache, qu'on ne retélécharge pas à chaque mise à jour de l'appli. */
/* Instructions des exercices (même ordre que EXOS) : dans des fichiers à part (exos-fr.json / exos-en.json),
   chargés seulement au besoin et gardés hors ligne par le service worker. Ça rend l'appli 3 fois plus légère. */
const TXT = {fr: null, en: null}, txtP = {};
function loadTxt(lang = isEN() ? 'en' : 'fr') {
  if (TXT[lang]) return Promise.resolve(TXT[lang]);
  return txtP[lang] = txtP[lang] || fetch(`exos-${lang}.json`, {cache: 'no-cache'}).then(r => {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(d => {
    if (!Array.isArray(d) || d.length !== EXOS.length) throw new Error('Exercise instructions: invalid catalog length');
    return TXT[lang] = d;
  }).catch(() => { delete txtP[lang]; return null; });
}
const instrHtml = (L, lang) => { const a = L[lang]; return a.length ? `<details class="card" style="margin:10px 0" open><summary style="cursor:pointer;font-weight:700">Instructions</summary><ol style="margin:8px 0 0;padding-left:20px" class="small">${a.map(t => `<li style="margin:4px 0">${esc(t)}</li>`).join('')}</ol></details>` : ''; };

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* 12.248.0 : résultat gardé par texte. norm() est appelée des centaines de milliers de fois (une fois par série de l'historique à chaque record,
   bilan ou série cochée) : avec 1 000 séances, la page Bilans prenait plusieurs secondes. Même résultat qu'avant, lu en mémoire. */
const NORM_C = new Map();
const norm = s => { s = String(s); let v = NORM_C.get(s); if (v === undefined) { if (NORM_C.size > 6000) NORM_C.clear(); v = s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); NORM_C.set(s, v); } return v; };
const pad2 = n => String(n).padStart(2, '0');
const dkey = d => { d = new Date(d); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
