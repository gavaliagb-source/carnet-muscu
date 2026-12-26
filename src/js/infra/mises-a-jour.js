/* ===== Mises à jour (12.167.0, choix du propriétaire) : à l'ouverture, la nouvelle version se met en place seule (jamais pendant une séance) ;
   appli déjà ouverte : bandeau « Mettre à jour » en haut, fermable ; APK Android plus vieux que la dernière version publiée : bandeau « Télécharger ».
   Numéro de l'APK : « RuneliftAPK/<build> » ajouté à l'agent utilisateur par la branche android (vide = APK d'avant 12.167.0) ; dernier build : titre de la Release android-test. ===== */
const UPD = {web: null, apk: null, hid: {}, t0: Date.now(), busy: false}, APK_URL = 'https://github.com/gavaliagb-source/carnet-muscu/releases/download/android-test/runelift-test.apk';
const apkBuild = () => { const m = navigator.userAgent.match(/RuneliftAPK\/(\d+)/); return m ? +m[1] : 0; };
/* 12.178.0 : recharge seulement si la nouvelle version est vraiment là (rlInstall) ; sinon le bandeau reste et on le dit */
async function updApply(auto) { /* auto = à l'ouverture : fonction appelée une fois la version installée */
  if (UPD.busy || !UPD.web) return; UPD.busy = true; updDraw();
  try { if ('serviceWorker' in navigator) { const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); } } catch (e) {}
  try { await window.rlInstall(UPD.web.v); } catch (e) { UPD.busy = false; updDraw(); if (!auto) toast(T('La mise à jour n’est pas encore prête. Réessaie dans une minute.', 'The update isn’t ready yet. Try again in a minute.')); return; }
  if (auto) auto(); setTimeout(() => location.reload(), auto ? 700 : 300);
}
async function apkCheck(force) {
  if (!isNative() || isIOSApp()) return; /* l'APK, c'est Android ; l'iPhone se met à jour par TestFlight ou l'App Store */ let L = null; try { L = JSON.parse(localStorage.getItem('rl-apk') || 'null'); } catch (e) {}
  if (force || !L || Date.now() - L.t > 6 * 3600e3) { try { const r = await fetch('https://api.github.com/repos/gavaliagb-source/carnet-muscu/releases/tags/android-test', {cache: 'no-store'}); if (r.ok) { const j = await r.json(), m = String(j.name || '').match(/build (\d+)/); L = {t: Date.now(), b: m ? +m[1] : 0}; localStorage.setItem('rl-apk', JSON.stringify(L)); } } catch (e) {} }
  const me = apkBuild(); UPD.apk = L && L.b && (!me || L.b > me) ? {b: L.b} : null; /* une seule vérification en ligne toutes les 6 h (GitHub : 60 par heure) */
}
async function checkUpdate(manual) {
  try {
    if (!navigator.onLine) { if (manual) toast(T('Pas de connexion.', 'No connection.')); return; }
    UPD.lc = Date.now(); const r = await fetch('version.json?t=' + Date.now(), {cache: 'no-store'}); if (!r.ok) return;
    const {v, display} = await r.json();
    if (v && verCmp(v, APP_VERSION) > 0) {
      const k = 'cm-upd-' + v, opening = Date.now() - UPD.t0 < 15000 && !S.active && !modals.length && !document.getElementById('chesto') && !sessionStorage.getItem(k);
      UPD.web = {v, display: display || v}; if (manual) delete UPD.hid.w;
      if (opening) { sessionStorage.setItem(k, '1'); updApply(() => notice(T(`Mise à jour ${display || v}…`, `Updating to ${display || v}…`))); return; }
      if (S.active && !UPD.ready && UPD.rv !== v) updWoPrep(); /* 12.206.0 : séance en cours = préparée tout de suite, appliquée au prochain repos */
    } else UPD.web = null;
    await apkCheck(manual); if (manual) delete UPD.hid.a;
    updDraw(); if (manual && !UPD.web && !UPD.apk) toast(T(`Tu as la dernière version (${APP_DISPLAY_VERSION}).`, `You have the latest version (${APP_DISPLAY_VERSION}).`));
  } catch (e) {}
}
function updDraw() {
  let b = document.getElementById('updbar'); const w = UPD.web && !UPD.hid.w, a = !w && UPD.apk && !UPD.hid.a;
  if (!w && !a) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'updbar'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
  b.innerHTML = w ? `${ic('refresh', 16)}<span><b>${T('Nouvelle version', 'New version')}</b><small>${esc(UPD.web.display)}${UPD.ready ? ' · ' + T('se fera à ton prochain repos', 'applies at your next rest') : ''}</small></span><button class="btn sm primary" data-act="upd-go" ${UPD.busy ? 'disabled' : ''}>${UPD.busy ? T('Mise à jour…', 'Updating…') : UPD.ready ? T('Maintenant', 'Now') : T('Mettre à jour', 'Update')}</button><button class="btn sm ghost" data-act="upd-x" data-k="w" aria-label="${T('Plus tard', 'Later')}">${ic('x', 15)}</button>`
    : `${ic('download', 16)}<span><b>${T('Appli Android', 'Android app')}</b><small>${T('Nouvelle version à installer', 'New version to install')}</small></span><button class="btn sm primary" data-act="upd-apk">${T('Télécharger', 'Download')}</button><button class="btn sm ghost" data-act="upd-x" data-k="a" aria-label="${T('Plus tard', 'Later')}">${ic('x', 15)}</button>`;
}
/* 12.206.0 (choix du propriétaire) : pendant une séance, la mise à jour se fait seule au bon moment.
   1) dès qu'une version est publiée, elle est téléchargée et installée en arrière-plan (rlInstall) sans toucher à l'écran ;
   2) la page se recharge seulement pendant un repos (plus de 4 s au minuteur), sans champ en cours de saisie ni fenêtre ouverte,
      et jamais pendant un cardio en direct, un minuteur d'intervalles ou des étirements. Séance, repos et chrono de série sont déjà gardés (restSave, runSave). */
async function updWoPrep() {
  if (UPD.busy || !UPD.web) return; const v = UPD.web.v; UPD.rv = v; UPD.busy = true; updDraw();
  try { if ('serviceWorker' in navigator) { const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update(); } } catch (e) {}
  try { await window.rlInstall(v); UPD.ready = v; } catch (e) { UPD.rv = null; } /* échec : on réessaiera à la prochaine vérification */
  UPD.busy = false; updDraw();
}
function updWoSafe() {
  const A = S.active; if (!A || A.cl || (tmp && !tmp.done) || (stp && !stp.done)) return false;
  if (!(timerEnd - Date.now() > 4000)) return false;
  const el = document.activeElement; if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return false;
  return !modals.length && !document.querySelector('.modal.show') && !document.getElementById('chesto') && !document.getElementById('ob') && !document.getElementById('tour');
}
function updWoGo() {
  try { saveLocalNow(); runSave(); if (timerEnd > Date.now()) restSave(); sessionStorage.setItem('rl-updwo', (UPD.web && UPD.web.display) || ''); } catch (e) {}
  location.reload();
}
setInterval(() => {
  if (!S.active || document.visibilityState !== 'visible') return;
  if (UPD.ready && UPD.web && UPD.ready === UPD.web.v && updWoSafe()) { updWoGo(); return; }
  if (Date.now() - (UPD.lc || 0) > 2 * 60e3) checkUpdate(); /* séance en cours : version vérifiée toutes les 2 min (petit fichier de GitHub, pas Firebase) */
}, 3000);
setTimeout(() => { try { const d = sessionStorage.getItem('rl-updwo'); if (d === null) return; sessionStorage.removeItem('rl-updwo'); toast(T(`Mise à jour ${d} faite : ta séance continue`, `Updated to ${d}: your workout continues`)); } catch (e) {} }, 1200);
setTimeout(() => { try { FamVoice.warm(); } catch (e) {} }, 4000); /* 12.208.0 : phrases du familier actif, chargées une fois */
setTimeout(checkUpdate, 2500); setInterval(() => { if (document.visibilityState === 'visible') checkUpdate(); }, 20 * 60e3);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(checkUpdate, 800); });
