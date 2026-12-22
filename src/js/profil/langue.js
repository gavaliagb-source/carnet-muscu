/* ===================== Langue (français / anglais) ===================== */
const isEN = () => !!(typeof S !== 'undefined' && S && S.settings && S.settings.lang === 'en');
const LOC = () => isEN() ? 'en-CA' : 'fr-CA';
/* 12.286.0 : « 3 séance(s) » s'écrit « 3 séances » : l'accord suit le dernier nombre écrit avant ; sans nombre avant, le texte reste tel quel. */
const plurS = (t, en) => { let n = null, last = 0; return t.replace(/\(s\)/g, (m, at) => {
  const nums = t.slice(last, at).match(/\d+(?:[ \u00a0\u202f]\d{3})*(?:[.,]\d+)?/g); last = at;
  if (nums) n = parseFloat(nums[nums.length - 1].replace(/[ \u00a0\u202f]/g, '').replace(',', '.'));
  return n == null ? m : (en ? n !== 1 : n >= 2) ? 's' : ''; }); };
const T = (fr, en) => { const x = isEN() ? en : fr; return typeof x === 'string' && x.includes('(s)') ? plurS(x, isEN()) : x; };
/* 12.127.0 : table UI_EN dans i18n-en.js */
window._miss = new Set();
function tr(s) {
  if (!isEN() || s == null) return s;
  s = String(s);
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2];
  if (!core || !/[A-Za-zÀ-ÿ]/.test(core)) return s;
  if (trCache.has(core)) return m[1] + trCache.get(core) + m[3];
  let out = UI_EN[core];
  if (out == null) {
    const nums = []; const key = core.replace(/\d+(?:[.,]\d+)?/g, x => { nums.push(x); return '#'; });
    if (nums.length && UI_EN[key] != null) { let k = 0; out = UI_EN[key].replace(/#/g, () => nums[k++] ?? '#'); }
  }
  if (out == null && UI_EN0[core] != null) out = UI_EN0[core];
  if (out == null) { const nums = []; const key = core.replace(/\d+(?:[.,]\d+)?/g, x => { nums.push(x); return '#'; }); if (nums.length && UI_EN0[key] != null) { let k = 0; out = UI_EN0[key].replace(/#/g, () => nums[k++] ?? '#'); } }
  if (out == null) for (const [re, rp] of RX_EN) { if (rp != null && re.test(core)) { out = core.replace(re, rp); break; } }
  if (out == null) { if (/[éèàçêûôîœ]|\b(le|la|les|des|du|une?|et|pour|avec|ton|ta|tes|cette|séance|série)\b/i.test(core)) window._miss.add(core); out = core; }
  trCache.set(core, out);
  return m[1] + out + m[3];
}
const TR_ATTR = ['placeholder', 'title', 'aria-label'];
function trText(n) { const p = n.parentNode; if (!p || p.nodeName === 'TEXTAREA' || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || (p.closest && p.closest('[data-notr]'))) return; const v = n.nodeValue, t = tr(v); if (t !== v) n.nodeValue = t; }
function trEl(el) {
  if (!isEN() || !el) return;
  if (el.nodeType === 3) { trText(el); return; }
  if (el.nodeType !== 1 || el.nodeName === 'SCRIPT' || el.nodeName === 'STYLE') return;
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; const ns = [];
  while ((n = w.nextNode())) ns.push(n);
  ns.forEach(trText);
  [el, ...el.querySelectorAll('[placeholder],[title],[aria-label]')].forEach(x => TR_ATTR.forEach(a => { if (x.hasAttribute && x.hasAttribute(a)) { const v = x.getAttribute(a), t = tr(v); if (t !== v) x.setAttribute(a, t); } }));
}
let trObs = null;
function applyLang() {
  { const l = isEN() ? 'en' : 'fr', de = document.documentElement; if (de.lang !== l) de.lang = l; } /* 12.269.0 : réécrire la même langue faisait recalculer le style de toute la page à chaque affichage */
  if (!isEN() || trObs) return;
  trEl(document.body);
  trObs = new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') trText(m.target); else m.addedNodes.forEach(trEl); }));
  trObs.observe(document.body, {childList: true, subtree: true, characterData: true});
}
const _cf = window.confirm.bind(window), _pr = window.prompt.bind(window);
window.confirm = m => _cf(tr(m));
window.prompt = (m, d) => _pr(tr(m), d == null ? d : tr(d));
const DAYS_FR = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'], DAYS_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const days = () => isEN() ? DAYS_EN : DAYS_FR;
const sunFirst = () => !!(typeof S !== 'undefined' && S.settings && S.settings.weekSun);
const wOff = d => sunFirst() ? d.getDay() : (d.getDay() + 6) % 7;
const wdl = () => { const a = isEN() ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['L', 'M', 'M', 'J', 'V', 'S', 'D']; return sunFirst() ? [a[6], ...a.slice(0, 6)] : a; };
const BWL = () => isEN() ? 'BW' : 'PDC';
const dec1 = v => { const s = (Math.round(v * 10) / 10).toString(); return isEN() ? s : s.replace('.', ','); };
/* Minutes → « 50 min » ou « 1 h 20 » */
const hm = m => { m = Math.round(+m || 0); return m < 60 ? m + ' min' : `${Math.floor(m / 60)} h${m % 60 ? ' ' + pad2(m % 60) : ''}`; };
const DTF = {}; const dateFr = iso => { const d = new Date(iso); if (isNaN(d)) return ''; try { return (DTF[LOC()] || (DTF[LOC()] = new Intl.DateTimeFormat(LOC(), {day: 'numeric', month: 'short'}))).format(d); } catch (e) { return d.toLocaleDateString(); } };
const toLocalInput = iso => { const d = new Date(iso); return `${dkey(d)}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
const e1rm = (w, r) => (+w > 0 && +r > 0) ? +w * (1 + +r / 30) : 0;
const clone = o => JSON.parse(JSON.stringify(o));

