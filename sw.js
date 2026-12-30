const CACHE = 'carnet-muscu-v14'; /* 12.127.0 : nouveau nom = anciennes images (renommées ou retirées) effacées une fois */
const FILES = ['./', './index.html', './manifest.json', './manifest-en.json', './exos.js', './exos-plus.js', './runelift-config.js', './runelift-v2.js', './coach-prog.js', './coach-suivi.js', './village.js', './gear.js', './interiors.js', './grimoire.js', './guild.js', './i18n-en.js', './food-import.js', './restos.js', './cardio-track.js', './food-score.js', './food.js', './pose.js', './gage-cam.js', './coach.js', './exos-share.js', './moderation.js', './stats.js', './raid-talents.js', './raid-familiars.js', './raid-dice.js', './rogue-sfx.js', './rogue-music.js', './fam-voice.js', './rogue-ui.js', './rf-engine.js', './rf-icons.js', './rf-fx.js', './rf-ui.js', './garde-engine.js', './garde-arbres.js', './garde-ui.js', './icon-192.png', './icon-512.png']; /* 10.5.26 : les consignes (une seule langue) et l'historique des nouveautés se chargent après l'ouverture, puis restent hors ligne */
self.addEventListener('install', e => { e.waitUntil(/* 12.178.0 : « ?u= » = pris à la source, pas une vieille copie de GitHub */ caches.open(CACHE).then(c => Promise.all(FILES.map(path => fetch(path + '?u=sw' + Date.now(), {cache: 'no-store'}).then(r => { if (!r.ok) throw new Error(path); return c.put(path, r); }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'carnet-remind' && k !== 'carnet-img' && k !== 'carnet-med' && k !== 'carnet-lib').map(k => caches.delete(k))))
    .then(() => caches.open('carnet-img')).then(c => c.keys().then(rs => Promise.all(rs.map(rq => c.match(rq).then(r => { if (r && r.type === 'opaque') return c.delete(rq); })))))
    /* 12.248.0 : copies gardées par erreur, effacées une fois */
    .then(() => caches.open(CACHE)).then(c => c.keys().then(rs => Promise.all(rs.map(rq => { const u = new URL(rq.url); if ((u.origin === location.origin && u.searchParams.has('t')) || /^(api\.github\.com|(world|search)\.openfoodfacts\.org)$/.test(u.hostname) || (u.hostname === 'wger.de' && u.pathname.startsWith('/api/'))) return c.delete(rq); })))).catch(() => {})); /* 12.127.0 : anciennes réponses opaques retirées */
  self.clients.claim();
});
/* 12.178.0 : version complète installée par rlInstall (index.html) il y a moins de 15 minutes : ses fichiers sont servis du cache, car GitHub peut encore donner les vieux */
const pinned = () => caches.open(CACHE).then(c => c.match('./__pin.json')).then(r => r ? r.json() : null).then(p => !!p && Date.now() - p.t >= 0 && Date.now() - p.t < 15 * 60e3).catch(() => false);
// Réseau d'abord (pour recevoir les mises à jour), cache si hors ligne
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  /* 12.163.0 : outil de mesure du corps (pose.js), environ 19 Mo : gardé une fois pour toutes dans « carnet-lib » (un nouveau dossier pose<N> = une nouvelle version) */
  const pu = new URL(e.request.url);
  if (pu.origin === location.origin && pu.searchParams.has('u')) return; /* demande directe à la source (rlInstall) */
  if ((pu.origin === location.origin && /\/assets\/lib\/pose\d+\//.test(pu.pathname)) || (pu.hostname === 'storage.googleapis.com' && /\/mediapipe-models\//.test(pu.pathname))) {
    e.respondWith(caches.open('carnet-lib').then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  // Google (connexion et sauvegarde Drive) : jamais en cache, ce sont des données personnelles
  if (/(^|\.)google(apis)?\.com$/.test(new URL(e.request.url).hostname)) return;
  // La page elle-même : toujours vérifier auprès du serveur (sinon le cache du navigateur peut garder l'ancienne version ~10 min)
  const u = new URL(e.request.url), page = u.origin === location.origin && /\/(index\.html)?$/.test(u.pathname); // seulement la page de l'appli (pas privacy.html)
  if (page) {
    // 9.195 : la page s'ouvre tout de suite avec la copie en cache (même sans réseau, sans attendre).
    // La dernière version se télécharge en arrière-plan et sert à l'ouverture suivante. Pas de copie : on attend le réseau.
    const net = pinned().then(p => p && caches.match('./index.html')).then(hit => hit || fetch(e.request.url, {cache: 'no-cache', credentials: 'same-origin'})).then(r => { if (!r.ok) return r; const copy = r.clone(); return caches.open(CACHE).then(c => c.put('./index.html', copy)).then(() => r, () => r); }); /* 12.166.0 : l'écriture dans le cache est attendue (sur iPhone, le service worker s'arrêtait avant : la page restait vieille pour toujours) */
    e.respondWith(caches.match('./index.html').then(r => r || caches.match(e.request, {ignoreSearch: true})).then(hit => hit || net).catch(() => net));
    e.waitUntil(net.catch(() => {}));
    return;
  }
  /* 12.128.0 : méditation hors ligne. Réseau d'abord ; une réponse complète est gardée dans « carnet-med » : toutes les petites voix guidées,
     et seulement la dernière ambiance écoutée (~4 Mo). Sans réseau : la copie gardée, même pour une lecture par morceaux. */
  if (u.origin === location.origin && /\/assets\/meditation\/.+\.mp3$/i.test(u.pathname)) {
    const amb = /\/ambiances\//.test(u.pathname), key = u.origin + u.pathname;
    e.respondWith(fetch(e.request).then(r => {
      if (r.status === 200 && !e.request.headers.has('range')) {
        const copy = r.clone();
        e.waitUntil(caches.open('carnet-med').then(c => c.put(key, copy).then(() => amb ? c.keys().then(ks => Promise.all(ks.filter(q => /\/ambiances\//.test(q.url) && q.url !== key).map(q => c.delete(q)))) : 0)).catch(() => {}));
      }
      return r;
    }).catch(() => caches.open('carnet-med').then(c => c.match(key)).then(hit => hit || Response.error())));
    return;
  }
  /* Musique du Donjon et du Village : le navigateur la lit par morceaux (requêtes partielles), on ne s'en mêle pas et on ne la met pas dans le cache de l'appli */
  if (u.origin === location.origin && /\.(mp3|ogg|m4a)$/i.test(u.pathname)) return;
  // Images des exercices : elles ne changent jamais, donc cache d'abord (plus rapide, pas de mauvaise image qui clignote)
  if (/raw\.githubusercontent\.com$/.test(u.hostname) && /\/images\//.test(u.pathname)) {
    /* 12.127.0 : demandée en CORS (GitHub l'autorise) pour ne garder que de vraies réponses : une réponse opaque compte ~7 Mo dans le quota du téléphone */
    e.respondWith(caches.open('carnet-img').then(c => c.match(e.request).then(hit => hit || fetch(new Request(e.request.url, {mode: 'cors', credentials: 'omit'})).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => fetch(e.request)))));
    return;
  }
  // Images de l'appli (coffres, boss, bannières, armes…) : 12.128.0 : cache d'abord, sans revérifier (une image remplacée change toujours de nom
  // ou d'adresse, ?v=N). Si le réseau coupe, on ne renvoie jamais la page à la place d'une image (sinon : image cassée).
  if (u.origin === location.origin && /\.(webp|png|jpe?g|gif|svg)$/i.test(u.pathname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => Response.error()))));
    return;
  }
  /* 10.5.8 : les scripts de l'appli revalident toujours auprès du serveur (sinon le cache HTTP garde l'ancien script ~10 min) */
  const fresh = u.origin === location.origin && e.request.destination === 'script';
  e.respondWith((fresh ? pinned().then(p => p && caches.match(e.request)).then(hit => hit || fetch(e.request, {cache: 'no-cache'})) : fetch(e.request)).then(r => {
    if (!r.ok && u.origin === location.origin && e.request.destination === 'script') {
      return caches.match(e.request).then(hit => hit || r);
    }
    /* 12.248.0 : ne sont plus gardés : une demande d'appli à un autre site (recherche d'aliments, GitHub : données personnelles ou sans fin)
       et « version.json?t=… » (une copie de plus à chaque vérification de mise à jour) */
    const keep = r.ok && (u.origin === location.origin ? !u.searchParams.has('t') : e.request.destination !== '');
    if (keep) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r;
  }).catch(() => caches.match(e.request).then(r => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
// Toucher une notification (cell ou montre) ramène à l'appli, sur la séance
self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.notification.tag === 'carnet-raid') {
    e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => { const c = cs.find(x => 'focus' in x); return c ? c.focus() : self.clients.openWindow('./?go=guild'); }));
    return;
  }
  if (e.notification.tag === 'carnet-food') {
    e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => { const c = cs.find(x => 'focus' in x); if (c) { c.postMessage({type: 'open-food'}); return c.focus(); } return self.clients.openWindow('./?go=food'); }));
    return;
  }
  if (String(e.notification.tag || '').startsWith('carnet-coach')) {
    e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => { const c = cs.find(x => 'focus' in x); return c ? c.focus() : self.clients.openWindow('./?go=day'); }));
    return;
  }
  if (String(e.notification.tag || '').startsWith('carnet-ami')) {
    e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => { const c = cs.find(x => 'focus' in x); if (c) { c.postMessage({type: 'open-friends'}); return c.focus(); } return self.clients.openWindow('./?go=friends'); }));
    return;
  }
  if (e.notification.tag === 'carnet-remind') {
    e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => { const c = cs.find(x => 'focus' in x); return c ? c.focus() : self.clients.openWindow('./?go=quest'); }));
    return;
  }
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => {
    const c = cs.find(x => 'focus' in x);
    if (c) { c.postMessage({type: 'open-workout'}); return c.focus(); }
    return self.clients.openWindow('./?go=workout');
  }));
});
/* Un ami m'a envoyé quelque chose (notifications-web.js, serveur/notifications/). Le message ne contient que la sorte et l'identifiant de l'ami :
   le nom vient de MA liste (./__amis.json), jamais de lui. Toujours afficher quelque chose : l'iPhone coupe les notifications d'un site qui n'affiche rien. */
const AMI = {
  sh: {r: ['te partage une routine', 'shared a routine with you'], f: ['te partage un programme', 'shared a program with you'], t: ['te partage un minuteur', 'shared a timer with you'], s: ['te partage des étirements', 'shared a stretching routine with you'], c: ['te partage une recette', 'shared a recipe with you'], m: ['te partage un repas', 'shared a meal with you']},
  req: ['veut être ton ami', 'wants to be your friend'], add: ['t’a ajouté en ami', 'added you as a friend'], acc: ['a accepté ta demande', 'accepted your request'], cheer: ['t’encourage', 'cheered you on'], ch: ['te lance un défi', 'challenged you'], cha: ['a accepté ton défi', 'accepted your challenge'], go: ['commence sa séance', 'is starting a workout']};
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json() || {}; } catch (x) {}
  e.waitUntil(caches.open('carnet-remind').then(c => c.match('./__amis.json')).then(r => r ? r.json() : null).catch(() => null).then(a => {
    const en = a && a.l === 'en' ? 1 : 0, k = Object.hasOwn(AMI, d.y) ? d.y : '', n = (a && a.n && Object.hasOwn(a.n, d.f) && a.n[d.f]) || (k === 'req' || k === 'add' || k === 'acc' ? ['Un joueur', 'A player'] : ['Un ami', 'A friend'])[en];
    const x = k === 'sh' ? (Object.hasOwn(AMI.sh, d.k) ? AMI.sh[d.k] : AMI.sh.r) : AMI[k];
    return self.registration.showNotification(k ? n + ' ' + x[en] : ['Tu as une nouvelle notification', 'You have a new notification'][en], {body: ['Touche pour ouvrir Runelift', 'Tap to open Runelift'][en], tag: 'carnet-ami-' + (k || 'x') + '-' + String(d.f || '').slice(0, 40), renotify: true, icon: 'icon-192.png', badge: 'icon-192.png', data: {go: 'friends'}});
  }));
});
// Fin du repos : la page confie l'heure de fin au service worker, qui envoie la notification à l'heure
// même si Chrome a mis la page en pause (écran éteint). Chrome garde le service worker en vie jusqu'à ~5 min.
let restJob = null, lastAt = 0;
const restShow = d => { if (d.at === lastAt) return Promise.resolve(); lastAt = d.at; return self.registration.getNotifications({tag: 'carnet-rest'}).then(ns => {
  if (ns.some(n => n.data && n.data.at === d.at && n.data.fired)) return; // déjà envoyée pour ce repos
  return self.registration.showNotification(d.title, {body: d.body, tag: 'carnet-rest', renotify: true, icon: 'icon-192.png', badge: 'icon-192.png',
    vibrate: [300, 120, 300], timestamp: d.at, requireInteraction: false, data: {go: 'workout', at: d.at, fired: true}});
}); };
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'precache' && Array.isArray(d.urls)) { // images des exercices de tes routines : gardées pour la salle sans réseau
    e.waitUntil(caches.open(CACHE).then(c => Promise.all(d.urls.slice(0, 300).map(u => c.match(u).then(hit => hit || fetch(u).then(r => { if (r.ok) return c.put(u, r); }).catch(() => {}))))));
    return;
  }
  if (d.type === 'rest-at' || d.type === 'rest-cancel') {
    if (restJob) { clearTimeout(restJob.t); restJob.done(); restJob = null; }
    if (d.type === 'rest-cancel') return;
    const wait = Math.max(0, d.at - Date.now());
    e.waitUntil(new Promise(done => {
      const job = {done};
      job.t = setTimeout(() => { if (restJob === job) restJob = null; restShow(d).finally(done); }, wait);
      restJob = job;
    }));
  } else if (d.type === 'rest-fire') {
    if (restJob) { clearTimeout(restJob.t); restJob.done(); restJob = null; }
    e.waitUntil(restShow(d));
  }
});

// Rappels d'entraînement : la page laisse son plan dans le cache, Chrome réveille le service worker environ une fois par jour.
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
async function remindCheck() {
  const c = await caches.open('carnet-remind'), r = await c.match('./__remind.json'); if (!r) return;
  const p = await r.json(); const now = new Date(), dk = ymd(now);
  await raidRemind(c, p, now);
  await foodRemind(c, p, now);
  await coachRemind(c, p, now);
  if (!p.on) return;
  const sr = await c.match('./__remind-shown'); if (sr && (await sr.text()) === dk) return;
  if (now.getHours() < p.hour || now.getHours() >= 23) return;
  if (p.last && ymd(new Date(p.last)) === dk) return;
  let title = null;
  if (p.plan && p.days && p.days[dk]) title = p.tPlan.replace('#', p.days[dk]);
  else if (p.last) { const gap = Math.floor((now - new Date(p.last)) / 864e5); if (gap >= p.gap) title = p.tGap.replace('#', gap); }
  if (!title) return;
  await self.registration.showNotification(title, {body: p.body, tag: 'carnet-remind', icon: 'icon-192.png', badge: 'icon-192.png', data: {go: 'quest'}});
  await c.put('./__remind-shown', new Response(dk));
}
// Rappel du journal alimentaire : une fois par jour après l'heure choisie, si rien n'est noté aujourd'hui
async function foodRemind(c, p, now) {
  const F = p.fd, dk = ymd(now), h = now.getHours(); if (!F || !F.on || h >= 23) return;
  if (h >= F.h && F.last !== dk) { const sr = await c.match('./__food-shown'); if (!sr || (await sr.text()) !== dk) {
    await self.registration.showNotification(F.t, {body: F.b, tag: 'carnet-food', icon: 'icon-192.png', badge: 'icon-192.png', data: {go: 'food'}});
    await c.put('./__food-shown', new Response(dk)); } }
  /* Un rappel par repas encore vide (12.113.0) : dans les 4 heures après l'heure choisie */
  const sm = await c.match('./__food-ms'); let shown = sm ? (await sm.text()).split(',').filter(k => k.startsWith(dk)) : [];
  for (const m of (F.ms || [])) { const key = dk + ':' + m.m; if (h < m.h || h >= m.h + 4 || (F.day === dk && m.done) || shown.includes(key)) continue;
    await self.registration.showNotification(m.t, {body: F.mb || F.b, tag: 'carnet-food', icon: 'icon-192.png', badge: 'icon-192.png', data: {go: 'food'}}); shown.push(key); }
  await c.put('./__food-ms', new Response(shown.join(',')));
}
// Avis du coach (12.139.0) : suivis, bilan du lundi, programme ; chacun une seule fois, entre 9 h et 21 h, le jour prévu ou après
async function coachRemind(c, p, now) {
  const L = p.co || [], dk = ymd(now), h = now.getHours(); if (!L.length || h < 9 || h >= 21) return;
  const sm = await c.match('./__coach-shown'); const shown = sm ? (await sm.text()).split(',').filter(Boolean) : [];
  for (const x of L) { if (!x || !x.id || x.d > dk || shown.includes(x.id)) continue;
    await self.registration.showNotification(x.t, {body: x.b, tag: 'carnet-coach-' + x.id, icon: 'icon-192.png', badge: 'icon-192.png', data: {go: 'day'}}); shown.push(x.id); }
  await c.put('./__coach-shown', new Response(shown.slice(-60).join(',')));
}
// Rappel de fin de raid : il reste 2 jours, puis 1 jour, et tu as encore de quoi attaquer
async function raidRemind(c, p, now) {
  const R = p.ra; if (!R || !R.can || now.getHours() < 10 || now.getHours() >= 22) return;
  const left = R.end - now.getTime(); if (left <= 0 || left > 48 * 3600e3) return;
  const key = R.wk + (left <= 24 * 3600e3 ? ':1' : ':2'), sr = await c.match('./__raid-shown'); if (sr && (await sr.text()) === key) return;
  await self.registration.showNotification(p.tRa.replace('#', left <= 24 * 3600e3 ? p.d1 : p.d2), {body: p.bRa.replace('#', R.en).replace('%', R.bn), tag: 'carnet-raid', icon: 'icon-192.png', badge: 'icon-192.png', data: {go: 'guild'}});
  await c.put('./__raid-shown', new Response(key));
}
self.addEventListener('periodicsync', e => { if (e.tag === 'carnet-remind') e.waitUntil(remindCheck()); });
