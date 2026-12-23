/* ----- Rappels d'entraînement (le service worker les envoie, environ une fois par jour) ----- */
async function remindSync() {
  try {
    if (!('caches' in window)) return;
    const on = S.settings.remind === true && notifOn();
    const last = S.history.length ? S.history.reduce((m, x) => x.date > m ? x.date : m, S.history[0].date) : null;
    const days = {}; const di = dayIdx(new Date()), wp = weekPlan();
    wp.forEach((p, i) => { if (i < di || !p || !p.r || p.rest) return; const d = new Date(); d.setDate(d.getDate() + i - di); days[dkey(d)] = p.r.name; });
    const plan = {on, gap: +S.settings.remindGap || 3, plan: S.settings.remindPlan !== false, hour: S.settings.remindHour == null ? 17 : +S.settings.remindHour, last, days,
      tGap: T('Ça fait # jours sans entraînement', '# days without training'), tPlan: T('Séance prévue aujourd\'hui : #', 'Workout planned today: #'),
      body: T('La Guilde t\'attend, aventurier. Ta quête du jour est prête.', 'The Guild awaits, adventurer. Your daily quest is ready.'),
      ra: notifOn() && !LV() ? raBrief() : null, fd: fdRemPlan(!!LV() || notifOn()), co: (() => { try { return (LV() || notifOn()) ? coachNotifs().concat(ptRemind()) : []; } catch (e) { return []; } })(), tRa: T('Plus que # avant la fin du raid', 'Only # left in the raid'), bRa: T('Tu as # points d\'énergie à dépenser contre %.', 'You have # energy points to spend on %.'), d1: T('1 jour', '1 day'), d2: T('2 jours', '2 days')};
    if (natRemind()) { LV().remind({...plan, on: S.settings.remind === true, ra: null}).catch(() => {}); return; }
    const c = await caches.open('carnet-remind'); await c.put('./__remind.json', new Response(JSON.stringify(plan), {headers: {'Content-Type': 'application/json'}}));
    if ((on || plan.ra || plan.fd.on || (plan.co && plan.co.length)) && 'serviceWorker' in navigator) { const reg = await navigator.serviceWorker.ready; if (reg.periodicSync) { try { await reg.periodicSync.register('carnet-remind', {minInterval: 6 * 3600e3}); } catch (e) {} } }
  } catch (e) {}
}
async function remindTest() {
  if (natRemind()) { LV().remindTest({title: T('Séance prévue aujourd\'hui : Push A', 'Workout planned today: Push A'), body: T('La Guilde t\'attend, aventurier. Ta quête du jour est prête.', 'The Guild awaits, adventurer. Your daily quest is ready.')}).then(() => toast(T('Rappel envoyé', 'Reminder sent')), () => toast(T('⚠️ Notifications bloquées pour Runelift', '⚠️ Notifications blocked for Runelift'))); return; }
  if (!notifOn()) { toast(T('⚠️ Active d\'abord les notifications', '⚠️ Turn on notifications first')); return; }
  try { const reg = await navigator.serviceWorker.ready; await reg.showNotification(T('Séance prévue aujourd\'hui : Push A', 'Workout planned today: Push A'), {body: T('La Guilde t\'attend, aventurier. Ta quête du jour est prête.', 'The Guild awaits, adventurer. Your daily quest is ready.'), tag: 'carnet-remind', icon: 'icon-192.png', badge: 'icon-192.png', data: {go: 'today'}}); } catch (e) { toast(T('Notification impossible ici', 'Notification not possible here')); }
}

