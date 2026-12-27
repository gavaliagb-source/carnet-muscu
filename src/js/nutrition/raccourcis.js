/* ===================== Journal alimentaire : dictée et roue de raccourcis =====================
   Demande du propriétaire (27 déc. 2026).
   Dictée : un micro dans « Noter avec le coach », dans le champ du texte. Ce que tu dis s'ajoute au texte, que tu peux corriger.
     1. appli Android : module RLVoice (branche android), qui ouvre la fenêtre de dictée du téléphone. Runelift ne demande donc
        aucun accès au micro. Réponse : {ok, text} ou {ok: false, err: 'cancel' | 'none' | 'unavailable'} ; iPhone : {ok: false, ios: true} ;
     2. sinon la reconnaissance vocale du navigateur (SpeechRecognition : Chrome, Edge, Safari) ;
     3. sinon on ouvre le clavier et on dit d'y toucher le micro.
   Raccourcis : garder le doigt sur « Ajouter un aliment » (bande du bas, fdFab dans food.js) fait apparaître quatre ronds en rangée
   au-dessus du bouton : Dicter, Photo, Scanner, Calories. On glisse vers l'un d'eux et on relâche ; relâcher sans en viser un
   referme tout (demande du propriétaire). Un toucher bref ajoute un aliment comme avant. (D'abord un éventail autour d'un bouton plus petit, à droite : le
   propriétaire a préféré le bouton en grand et les ronds en rangée, le 27 déc. 2026 ; d'où les noms « roue » restés dans le code.)
   Rien n'est gardé dans S : seul l'appareil retient que l'astuce a été vue. */
let fdxV = null;  /* dictée en cours : {nat} ou {rec, fin, tmp, err}, avec auto = envoyer au coach dès la fin */
let fdxP = null;  /* doigt posé sur « Ajouter un aliment » : {id, x, y, tm, on} */
let fdxR = null;  /* raccourcis ouverts : {xs: centres des ronds, cy: leur hauteur, top: haut du bouton, pas: écart entre deux ronds, sel} */
let fdxSk = 0, fdxTipT = 0;
const FDX_IT = () => [['voix', 'mic', T('Dicter', 'Dictate')], ['photo', 'camera', T('Photo', 'Photo')], ['scan', 'scan', T('Scanner', 'Scan')], ['kcal', 'zap', T('Calories', 'Calories')]]; /* de gauche à droite */
const fdxNat = () => { try { return (isNative() && window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.RLVoice) || null; } catch (e) { return null; } };
const fdxWeb = () => window.SpeechRecognition || window.webkitSpeechRecognition || null;
const fdxLang = () => isEN() ? 'en-US' : 'fr-CA', fdxRien = () => T('Je n’ai rien entendu. Réessaie, ou écris-le.', 'I didn’t catch that. Try again, or type it.');
/* Une écoute compte si elle appartient à la fenêtre ouverte (fdAI) ; celle du téléphone, restée sans réponse plus d'une minute, est oubliée */
const fdxOn = () => !!fdxV && fdxV.ai === fdAI && !(fdxV.nat && Date.now() - fdxV.t > 60000);
/* Bouton du micro, posé dans le champ de texte par fdAiDraw (food.js) */
const fdxMic = () => `<button class="fdx-mic${fdxOn() ? ' on' : ''}" data-act="fdx-voix" aria-pressed="${fdxOn()}" aria-label="${fdxOn() ? T('Arrêter la dictée', 'Stop dictating') : T('Dicter', 'Dictate')}">${ic('mic', 20)}</button>`;
function fdxEtat(msg) {
  const b = $('.fdx-mic'), st = $('#fdaist'), on = fdxOn();
  if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? T('Arrêter la dictée', 'Stop dictating') : T('Dicter', 'Dictate')); }
  if (st) st.textContent = on ? T('J’écoute… Dis ce que tu as mangé.', 'Listening… Say what you ate.') : msg || '';
}
/* Pas de dictée ici : le clavier, qui a son propre micro. Appli Android d'avant le module RLVoice : on le dit. */
function fdxClavier(msg) {
  const vieux = isNative() && !isIOSApp() && !fdxNat(); fdxV = null;
  fdxEtat(msg || (vieux ? T('Mets à jour l’appli Android pour dicter d’un toucher. En attendant, touche le micro de ton clavier.', 'Update the Android app to dictate in one tap. Until then, tap the microphone on your keyboard.')
    : T('La dictée n’est pas offerte ici. Touche le micro de ton clavier pour dicter.', 'Dictation isn’t available here. Tap the microphone on your keyboard to dictate.')));
  const tx = $('#fdaitx'); if (tx) try { tx.focus(); } catch (e) {}
}
/* Le texte dicté s'ajoute à ce qui est déjà écrit */
const fdxJoin = (a, t) => { a = String(a || '').trim(); t = String(t || '').replace(/\s+/g, ' ').trim(); return (t ? (a ? a + (/[.,;:!?]$/.test(a) ? ' ' : ', ') : '') + t : a).slice(0, 1500); };
function fdxTexte(t, auto, base) {
  if (!fdAI || !String(t || '').trim()) return; fdAI.txt = fdxJoin(base == null ? fdAI.txt : base, t);
  const tx = $('#fdaitx'); if (tx) tx.value = fdAI.txt; fdxEtat();
  if (auto && !fdAI.busy && gemHas()) fdAiGo(); /* dictée lancée par la roue : le coach répond tout de suite */
}
function fdxLache(V) { if (fdxV === V) fdxV = null; if (V && V.rec) try { V.rec.abort(); } catch (e) {} }
function fdxVoix(auto) {
  if (!fdAI || !$('#fdaitx')) return; const V0 = fdxV;
  if (V0 && fdxOn()) { if (V0.rec) { try { V0.rec.stop(); } catch (e) {} } else { fdxV = null; fdxEtat(); } return; } /* un 2e toucher arrête l'écoute */
  if (V0) fdxLache(V0); /* écoute restée d'une fenêtre fermée */
  const N = fdxNat(); if (!N || typeof N.listen !== 'function') { fdxVoixWeb(auto); return; }
  const V = fdxV = {nat: 1, ai: fdAI, t: Date.now()}; fdxEtat();
  N.listen({lang: fdxLang(), prompt: T('Dis ce que tu as mangé', 'Say what you ate')}).then(r => { if (fdxV !== V) return; fdxV = null; if (fdAI !== V.ai || !$('#fdaitx')) return;
    if (r && r.ok && r.text) fdxTexte(r.text, auto); else if (!r || r.ios || r.err === 'unavailable') fdxVoixWeb(auto); /* pas de dictée native ici : celle du navigateur, sinon le clavier */ else fdxEtat(r.err === 'cancel' ? '' : fdxRien()); },
  () => { if (fdxV !== V) return; fdxV = null; if (fdAI === V.ai && $('#fdaitx')) fdxVoixWeb(auto); });
}
function fdxVoixWeb(auto) {
  const W = fdxWeb(); if (!W) { fdxClavier(); return; }
  let rec; try { rec = new W(); } catch (e) { fdxClavier(); return; }
  const V = fdxV = {rec, ai: fdAI, fin: '', tmp: '', err: '', base: fdAI.txt || '', vu: null}; /* vu : ce que la dictée a écrit dans le champ (si tu le changes à la main, elle n'y touche plus) */
  const ici = () => fdxV === V && fdAI === V.ai && !!$('#fdaitx');
  rec.lang = fdxLang(); rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
  rec.onresult = e => { if (fdxV !== V) return; if (!ici()) { fdxLache(V); return; } /* fenêtre fermée pendant l'écoute */
    let fin = '', tmp = ''; for (let i = 0; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) fin += x[0].transcript + ' '; else tmp += x[0].transcript; } V.fin = fin; V.tmp = tmp;
    const tx = $('#fdaitx'); if (tx.value === V.base || tx.value === V.vu) V.vu = tx.value = fdxJoin(V.base, fin + tmp); }; /* les mots s'écrivent à mesure */
  rec.onerror = e => { V.err = String((e && e.error) || 'err'); };
  rec.onend = () => { if (fdxV !== V) return; const ok = ici(); fdxV = null; if (!ok) return; /* fenêtre fermée : rien à écrire */
    const t = (V.fin || V.tmp).trim(), tx = $('#fdaitx'), main = tx.value !== V.base && tx.value !== V.vu;
    if (t && main) { fdAI.txt = tx.value.slice(0, 1500); fdxEtat(); } /* champ retouché pendant la dictée : on garde ce que tu as écrit */
    else if (t) fdxTexte(t, auto, V.base);
    else if (V.err === 'not-allowed') fdxClavier(T('Le micro est bloqué pour Runelift. Autorise-le dans ton navigateur, ou touche le micro de ton clavier.', 'The microphone is blocked for Runelift. Allow it in your browser, or tap the microphone on your keyboard.'));
    else if (['service-not-allowed', 'audio-capture', 'language-not-supported', 'network'].includes(V.err)) fdxClavier();
    else fdxEtat(fdxRien()); };
  try { rec.start(); } catch (e) { fdxClavier(); return; }
  fdxEtat();
}
/* ---------- Raccourcis de l'appui long ---------- */
function fdxFerme() { const el = document.getElementById('fdxroue'); if (el) el.remove(); fdxR = null; }
/* Quatre ronds en rangée au-dessus du bouton, sur toute la largeur de la bande (sur un grand écran : 384 px au plus, autour du doigt) */
function fdxOuvre(x) {
  fdxFerme(); const IT = FDX_IT(), bd = document.getElementById('fdfab'), bt = bd && bd.querySelector('.fjfb.add'), rb = bd ? bd.getBoundingClientRect() : {left: 0, right: innerWidth}, r = bt ? bt.getBoundingClientRect() : {top: innerHeight - 120};
  const L = rb.left + 16, W = Math.min(rb.right - 16 - L, 384), x0 = Math.max(L, Math.min(rb.right - 16 - W, x - W / 2)), pas = W / IT.length, cy = Math.max(40, Math.round(r.top - 52)), xs = IT.map((it, i) => Math.round(x0 + (i + .5) * pas));
  const el = document.createElement('div'); el.id = 'fdxroue'; el.className = 'fdx-roue'; el.setAttribute('role', 'menu'); el.setAttribute('aria-label', T('Raccourcis', 'Shortcuts'));
  el.innerHTML = `<div class="fdx-voile" data-act="fdx-ferme"></div>` + IT.map(([k, icn, lab], i) => `<button class="fdx-it" role="menuitem" data-act="fdx-go" data-k="${k}" style="left:${xs[i]}px;top:${cy}px">${ic(icn, 22)}<span>${lab}</span></button>`).join('');
  document.body.appendChild(el); fdxR = {xs, cy, top: r.top, pas, sel: ''};
  try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
  try { localStorage.setItem('rl-fdx', 'vu'); } catch (e) {} const tp = document.querySelector('.fdx-tip'); if (tp) tp.remove(); fdxTipT = 0;
}
/* Le doigt glisse : dès qu'il sort du bouton par le haut, le rond de sa colonne s'allume ; revenu sur le bouton, ou parti bien plus haut que les ronds, plus rien */
function fdxVise(x, y) {
  const R = fdxR; if (!R) return; let sel = '';
  if (y < R.top - 6 && y > R.cy - 84) { let best = 1e9, bi = -1; R.xs.forEach((cx, i) => { const d = Math.abs(x - cx); if (d < best) { best = d; bi = i; } }); if (bi >= 0 && best <= R.pas / 2 + 24) sel = FDX_IT()[bi][0]; }
  if (sel === R.sel) return; R.sel = sel; document.querySelectorAll('#fdxroue .fdx-it').forEach(b => b.classList.toggle('on', b.dataset.k === sel));
  if (sel) try { if (navigator.vibrate) navigator.vibrate(6); } catch (e) {}
}
function fdxGo(k) {
  const c = cur(), d = (c.v === 'food' && c.d) || fdToday(); fdxFerme();
  if (k === 'scan') { fakeAct('fd-scan0', {d}); return; }
  if (k === 'kcal') { fakeAct('fd-quick', {d}); return; }
  if (k !== 'voix' && k !== 'photo') return;
  fdCtx = {d, m: fdMealNow()}; if (fdPlOn() && d > fdToday()) fdCtx.pl = 1; /* un jour à venir se planifie, comme par « Ajouter » */
  closeAll(); fdAiOpen('meal', d, fdCtx.m);
  if (k === 'voix') fdxVoix(true);
  else { const i = document.querySelector('#fdaib input[data-fdaiimg]'); if (i) try { i.click(); } catch (e) {} } /* si le téléphone refuse d'ouvrir l'appareil photo d'ici, le bouton est sous le doigt */
}
function fdxAct(act, b) {
  if (act === 'fdx-voix') { fdxVoix(false); return true; }
  if (act === 'fdx-go') { fdxGo(b.dataset.k); return true; }
  if (act === 'fdx-ferme') { fdxFerme(); return true; }
  return false;
}
/* Astuce montrée au-dessus du bouton, une fois par ouverture de l'appli et quatre fois au plus, tant que la roue n'a jamais été ouverte */
function fdxTip(band) {
  if (!band) return; let left = fdxTipT ? 6000 - (Date.now() - fdxTipT) : 0;
  if (!fdxTipT) { try { const v = localStorage.getItem('rl-fdx'); if (v === 'vu' || +v >= 4) { fdxTipT = -1; return; } localStorage.setItem('rl-fdx', String((+v || 0) + 1)); } catch (e) { fdxTipT = -1; return; } fdxTipT = Date.now(); left = 6000; }
  if (left <= 0) return;
  const t = document.createElement('div'); t.className = 'fdx-tip'; t.textContent = T('Garde le doigt sur « Ajouter un aliment » : dicter, photo, scanner, calories.', 'Press and hold “Add a food”: dictate, photo, scan, calories.');
  band.appendChild(t); setTimeout(() => t.remove(), left);
}
(function () {
  document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('.fjfb.add'); if (!b || fdxR || (e.pointerType === 'mouse' && e.button !== 0)) return; if (fdxP) clearTimeout(fdxP.tm);
    const P = fdxP = {id: e.pointerId, x: e.clientX, y: e.clientY, on: false, tm: setTimeout(() => { if (fdxP !== P) return; P.on = true; fdxOuvre(P.x); }, 380)}; });
  document.addEventListener('pointermove', e => { const P = fdxP; if (!P || e.pointerId !== P.id) return;
    if (!P.on) { if (Math.hypot(e.clientX - P.x, e.clientY - P.y) > 14) { clearTimeout(P.tm); fdxP = null; } return; } fdxVise(e.clientX, e.clientY); });
  const fin = e => { const P = fdxP; if (!P || e.pointerId !== P.id) return; clearTimeout(P.tm); fdxP = null; if (!P.on) return;
    const k = fdxR && fdxR.sel; if (e.type === 'pointerup') { if (k) fdxGo(k); else fdxFerme(); } /* relâché sans rond visé : tout se referme (demande du propriétaire, 27 déc. 2026) */
    fdxSk = Date.now(); }; /* pointercancel (le téléphone a repris le geste, le doigt ne peut plus glisser) : les ronds restent, on en touche un, ou à côté pour fermer */
  document.addEventListener('pointerup', fin); document.addEventListener('pointercancel', fin);
  /* Le clic que le téléphone envoie juste après un appui long tombe sur ce qui se trouve alors sous le doigt : le voile de la roue (elle se
     fermerait), « Ajouter », ou un bouton de la fenêtre que le raccourci vient d'ouvrir. On ignore ce clic-là, et lui seul (les clics lancés par
     le code, comme l'appareil photo, ne sont pas « de confiance » et passent). */
  document.addEventListener('click', e => { if (fdxSk && e.isTrusted && Date.now() - fdxSk < 450) { fdxSk = 0; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.fjfb.add, #fdxroue')) e.preventDefault(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && fdxR) fdxFerme(); });
})();
