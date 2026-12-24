/* ---------- Toast & modales ---------- */
let toastT;
let undoSnap = null, undoT = null;
function snap() { undoSnap = JSON.stringify(S); }
function undoToast(msg) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span> <button class="btn sm" data-act="undo" style="margin-left:10px">↩ ${T('Annuler', 'Undo')}</button>`;
  t.classList.add('show'); toastOn = true; clearTimeout(toastT);
  toastT = setTimeout(() => { undoSnap = null; toastNext(); }, 5000);
}
/* Messages : une file d'attente, chaque message a son temps d'affichage (les récompenses de fin de séance ne s'écrasent plus) */
const toastQ = [], toastHeld = []; let toastOn = false;
function toastFlush() { if (!toastHeld.length || document.querySelector('.modal [data-wfin]')) return; const L = toastHeld.splice(0); const more = L.length - 2; L.slice(0, 2).forEach(m => toast(m, false)); if (more > 0) toast(T(`+${more} autre${more > 1 ? 's' : ''} dans tes notifications`, `+${more} more in your notifications`), false); }
/* Toast = retour d'interface éphémère, jamais gardé. notice() = vrai événement (récompense, social, mise à jour, alerte) :
   affiché comme un toast ET gardé dans le centre de Notifications. */
function toast(msg, persist = true, keep = false) {
  msg = String(msg ?? ''); if (!msg) return; const cur = $('#toast');
  if ((toastOn && cur.textContent === msg) || toastQ.includes(msg)) return; // pas de doublon
  if (keep) rememberToast(msg, persist);
  /* 12.59.0 : pendant le bilan de séance, les notifications attendent sa fermeture (au plus 2 affichées ensuite, toutes gardées dans le centre) */
  if (keep && typeof document !== 'undefined' && document.querySelector('.modal [data-wfin]')) { if (!toastHeld.includes(msg)) toastHeld.push(msg); return; }
  toastQ.push(msg); if (toastQ.length > 5) toastQ.splice(0, toastQ.length - 5); if (!toastOn) toastNext();
}
function notice(msg, persist = true) { toast(msg, persist, true); }
function toastNext() {
  const t = $('#toast'), msg = toastQ.shift(); clearTimeout(toastT);
  if (msg == null) { toastOn = false; t.classList.remove('show'); return; }
  toastOn = true; t.textContent = msg; t.setAttribute('role', 'status'); t.classList.add('show');
  const ms = Math.min(7000, Math.max(2400, msg.length * 55)) - (toastQ.length ? 600 : 0); // plus court s'il y en a d'autres qui attendent
  toastT = setTimeout(() => { if (toastQ.length) { t.classList.remove('show'); toastT = setTimeout(toastNext, 220); } else { toastOn = false; t.classList.remove('show'); } }, ms);
}
/* Confirmation maison (remplace la boîte du téléphone, en anglais sur Android) */
function askConfirm(msg, ok, danger) {
  return new Promise(res => { let done = false; const fin = v => { if (done) return; done = true; res(v); };
    const m = modal(`<div class="askc"><p style="white-space:pre-line;margin:2px 0 14px">${esc(msg)}</p><div class="row" style="gap:8px"><button class="btn" style="flex:1" data-askc="0">${T('Annuler', 'Cancel')}</button><button class="btn ${danger || /supprim|abandon|retir|bloqu|remplac|quitt|delete|discard|remove|block|replace|quit/i.test(msg) ? 'danger' : 'primary'}" style="flex:1" data-askc="1">${esc(ok || T('Confirmer', 'Confirm'))}</button></div></div>`, {onclose: () => fin(false)});
    m.querySelectorAll('[data-askc]').forEach(x => x.addEventListener('click', ev => { ev.stopPropagation(); const v = x.dataset.askc === '1'; fin(v); closeModal(); }));
    setTimeout(() => { const f = m.querySelector('[data-askc="1"]'); if (f) f.focus(); }, 50); });
}
/* Saisie maison (remplace la boîte du téléphone prompt(), 12.252.0) : rend le texte écrit, ou null si on annule.
   o.max = longueur max, o.num = clavier de chiffres, o.ok = texte du bouton. Entrée valide, Échap ou toucher à côté annule. */
function askText(msg, def, o = {}) {
  return new Promise(res => { let done = false; const fin = v => { if (done) return; done = true; res(v); };
    const m = modal(`<div class="askc askt"><label for="asktin" style="display:block;margin:2px 0 8px;font-weight:600">${esc(msg)}</label><input id="asktin" type="text" autocomplete="off" autocapitalize="sentences" enterkeyhint="done"${o.num ? ' inputmode="numeric"' : ''} maxlength="${+o.max || 60}" value="${esc(def == null ? '' : String(def))}" style="width:100%"><div class="row" style="gap:8px;margin-top:14px"><button class="btn" style="flex:1" data-askc="0">${T('Annuler', 'Cancel')}</button><button class="btn primary" style="flex:1" data-askc="1">${esc(o.ok || 'OK')}</button></div></div>`, {onclose: () => fin(null)});
    const inp = m.querySelector('#asktin'), ok = () => { const v = inp.value; fin(v); if (modals[modals.length - 1] === m) closeModal(); };
    m.querySelectorAll('[data-askc]').forEach(x => x.addEventListener('click', ev => { ev.stopPropagation(); if (x.dataset.askc === '1') ok(); else if (modals[modals.length - 1] === m) closeModal(); }));
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); ok(); } });
    try { inp.focus({preventScroll: true}); inp.select(); } catch (e) {} });
}
/* ask() garde l'ancien fonctionnement « synchrone » de confirm() dans les actions : la 1re fois, il ouvre la confirmation maison et
   arrête l'action ; si on confirme, l'action est relancée et ask() répond oui. Hors d'une action (cas rares), la boîte du téléphone sert encore. */
/* 12.289.0 : la réponse est déjà donnée sur la montre (« Terminer », « Oui, abandonner ») : aucune question sur le téléphone. Avant, la question restait
   ouverte sur le téléphone, et une séance faite avec la montre seule était perdue s'il restait une série non cochée. */
let askYes = 0;
function sayYes(f) { askYes++; try { return f(); } finally { askYes--; } }
let actCtx = null, askPass = null; const askOpen = new Set();
/* Une action peut poser plusieurs questions de suite : chaque relance garde les réponses déjà données (askPass.msgs).
   Avant, la 2e question relançait l'action sans la 1re réponse : les deux confirmations alternaient sans fin. */
function ask(msg) {
  if (askYes) return true;
  if (askPass && askPass.msgs.includes(msg) && Date.now() - askPass.t < 4000) return true;
  if (!actCtx) return window.confirm(msg);
  const ctx = actCtx, prev = askPass ? askPass.msgs : [];
  if (askOpen.has(msg)) return false; askOpen.add(msg); /* 12.248.0 : deux touchers rapides n'empilent plus deux confirmations (la 2e relançait l'action une 2e fois) */
  setTimeout(() => askConfirm(msg).then(ok => { askOpen.delete(msg); if (!ok) return; askPass = {msgs: [...prev, msg], t: Date.now()}; try { onClickAct({target: ctx.b, preventDefault() {}, stopPropagation() {}, rerun: 1}); } finally { askPass = null; } }), 0);
  return false;
}
const modals = []; let exoTimer = null;
/* Accessibilité : un nom pour chaque bouton qui n'a qu'une icône ou un symbole */
const A11Y_LBL = {close: ['Fermer', 'Close'], back: ['Retour', 'Back'], 'ch-tx': ['Provoquer avec', 'Taunt with'], 'set-menu': ['Options de la série', 'Set options'], 'ex-menu': ['Options de l\'exercice', 'Exercise options'], done: ['Valider la série', 'Complete set'], 'rm-set': ['Retirer la série', 'Remove set']};
function a11yFix(root) {
  (root || document).querySelectorAll('button:not([aria-label]), [role=button]:not([aria-label])').forEach(b => {
    const t = (b.textContent || '').replace(/\s+/g, ''), act = b.dataset && b.dataset.act, L = A11Y_LBL[act];
    if (L && (t.length <= 2 || act === 'ch-tx')) b.setAttribute('aria-label', T(L[0], L[1]) + (act === 'ch-tx' ? ' ' + (b.dataset.e || '') : ''));
    else if (!t && b.title) b.setAttribute('aria-label', b.title);
  });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && modals.length && !document.getElementById('chesto')) { e.preventDefault(); closeModal(); } });
function modal(html, opts = {}) {
  const m = document.createElement('div'); m.className = 'modal' + (opts.fs ? ' fsm' : '');
  m.innerHTML = `<div class="sheet${opts.fs ? ' fs' : ''}" role="dialog" aria-modal="true"${opts.id ? ` id="${opts.id}"` : ''}>${html}</div>`;
  try { a11yFix(m); const h = m.querySelector('h1,h2,h3'); if (h) { h.id = h.id || 'mh' + Date.now().toString(36); m.firstChild.setAttribute('aria-labelledby', h.id); } setTimeout(() => { if (m.isConnected && modals[modals.length - 1] === m && !m.contains(document.activeElement)) { const f = m.querySelector('[data-askc="1"], input:not([type=hidden]), button, [tabindex]'); if (f && f.tagName !== 'INPUT') f.focus({preventScroll: true}); } }, 60); } catch (e) {}
  m._onclose = opts.onclose || null;
  m.addEventListener('click', e => { if (e.target === m) closeModal(); });
  document.body.appendChild(m); modals.push(m); try { iconize(m); } catch (e) {} { const fb = document.getElementById('fdfab'); if (fb) fb.hidden = true; } try { updRunbars(); } catch (e) {} return m;
}
function closeModal() {
  const m = modals.pop(); if (!m) return;
  m.remove(); clearInterval(exoTimer);
  if (m._onclose) m._onclose();
  if (!modals.length) { cbResumeDeferred(); const fb = document.getElementById('fdfab'); if (fb) fb.hidden = false; }
  if (toastHeld.length) setTimeout(toastFlush, 350);
  try { updRunbars(); } catch (e) {} /* 12.185.0 : la barre d'un lecteur fermé apparaît tout de suite */
}
function closeAll() { while (modals.length) closeModal(); }
/* Copier un texte : le message « copié » n'apparaît que si le téléphone a vraiment copié ; sinon le texte s'affiche pour être copié à la main */
async function copyTxt(txt, msg) {
  try { await navigator.clipboard.writeText(String(txt || '')); toast(msg || T('Copié', 'Copied')); return true; }
  catch (e) { modal(`<h2>${T('Copie manuelle', 'Copy manually')}</h2><p class="small muted">${T('Ton téléphone a bloqué la copie. Garde le doigt sur le texte pour le copier.', 'Your phone blocked the copy. Press and hold the text to copy it.')}</p><textarea readonly rows="5" style="width:100%">${esc(txt || '')}</textarea><button class="btn primary block" data-act="close" style="margin-top:10px">OK</button>`); return false; }
}
