/* ===================== Sélecteur de couleur ===================== */
const hex2rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
const rgb2hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
function rgb2hsv([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let hh = 0;
  if (d) hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(hh * 60 + 360) % 360, mx ? d / mx : 0, mx]; }
function hsv2rgb(hh, s, v) { const f = n => { const k = (n + hh / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)].map(x => x * 255); }
let cpS = null;
function openColorPicker(k) {
  const raw = (k === 'accent' ? S.settings.accent || getComputedStyle(document.documentElement).getPropertyValue('--accent') : S.settings.bg || getComputedStyle(document.documentElement).getPropertyValue('--bg')).trim();
  const start = /^#[0-9a-f]{6}$/i.test(raw) ? raw.toLowerCase() : (k === 'accent' ? '#c6f135' : '#0f1114');
  const [hh, s, v] = rgb2hsv(hex2rgb(start));
  cpS = {k, old: S.settings[k], hh, s, v};
  const rec = (S.settings.recentColors || {})[k] || [], base = k === 'accent' ? ACCENTS : BGS;
  const m = modal(`<div class="row between"><h2 style="margin:0">🎨 ${k === 'accent' ? T('Couleur des boutons', 'Button color') : T('Couleur du fond', 'Background color')}</h2><button class="btn sm" data-act="cp-cancel">✕</button></div>
    <p class="muted small" style="margin:6px 0 10px">${T('Touche ou glisse dans le carré, puis choisis la teinte en dessous. L\'appli change immédiatement.', 'Tap or drag in the square, then pick the hue below. The app updates instantly.')}</p>
    <div class="cp-sv" id="cpsv"><div class="cp-dot" id="cpsvd"></div></div>
    <div class="cp-hue" id="cphue"><div class="cp-dot" id="cphued"></div></div>
    <div class="cp-row"><div class="cp-prev" id="cpprev"></div><input id="cphex" maxlength="7" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1;font-family:ui-monospace,Menlo,monospace"></div>
    ${rec.length ? `<p class="muted small" style="margin:12px 0 0">${T('Dernières couleurs', 'Recent colors')}</p><div class="cp-sw" style="margin-top:6px">${rec.map(c => `<button data-act="cp-set" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>` : ''}
    <p class="muted small" style="margin:12px 0 0">${T('Suggestions', 'Suggestions')}</p><div class="cp-sw" style="margin-top:6px">${base.map(c => `<button data-act="cp-set" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>
    <div class="row" style="margin-top:16px"><button class="btn" style="flex:1" data-act="cp-cancel">${T('Annuler', 'Cancel')}</button><button class="btn primary" style="flex:2" data-act="cp-ok">${T('Appliquer', 'Apply')}</button></div>`,
    {onclose: () => { if (cpS) { cpRestore(); } }});
  const sv = m.querySelector('#cpsv'), hue = m.querySelector('#cphue'), hx = m.querySelector('#cphex');
  const drag = (el, fn) => {
    const go = e => { const r = el.getBoundingClientRect(); fn(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))); };
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {} go(e); el._d = 1; });
    el.addEventListener('pointermove', e => { if (el._d) { e.preventDefault(); go(e); } });
    ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, () => { el._d = 0; }));
  };
  drag(sv, (x, y) => { cpS.s = x; cpS.v = 1 - y; cpDraw(true); });
  drag(hue, x => { cpS.hh = x * 359.9; if (cpS.s < .05 && cpS.v > .2) cpS.s = .8; cpDraw(true); });
  hx.addEventListener('input', () => { let t = hx.value.trim(); if (t[0] !== '#') t = '#' + t; if (/^#[0-9a-f]{6}$/i.test(t)) { [cpS.hh, cpS.s, cpS.v] = rgb2hsv(hex2rgb(t)); cpDraw(false); } });
  cpDraw(false);
}
function cpHex() { return rgb2hex(hsv2rgb(cpS.hh, cpS.s, cpS.v)); }
function cpDraw(setHex) {
  const c = cpHex(), m = modals[modals.length - 1]; if (!m) return;
  const q = s => m.querySelector(s);
  q('#cpsv').style.backgroundColor = `hsl(${cpS.hh},100%,50%)`;
  Object.assign(q('#cpsvd').style, {left: cpS.s * 100 + '%', top: (1 - cpS.v) * 100 + '%', background: c});
  Object.assign(q('#cphued').style, {left: cpS.hh / 360 * 100 + '%', background: `hsl(${cpS.hh},100%,50%)`});
  q('#cpprev').style.background = c;
  if (setHex !== false || document.activeElement !== q('#cphex')) q('#cphex').value = c;
  S.settings[cpS.k] = c; applyTheme(); // aperçu en direct
}
function cpRestore() { if (!cpS) return; if (cpS.old === undefined) delete S.settings[cpS.k]; else S.settings[cpS.k] = cpS.old; cpS = null; applyTheme(); }
function cpApply() {
  const c = cpHex(), k = cpS.k; cpS = null;
  S.settings[k] = c; const R = S.settings.recentColors = S.settings.recentColors || {};
  R[k] = [c, ...(R[k] || []).filter(x => x !== c)].slice(0, 8);
  save(); applyTheme(); closeAll(); render();
}

