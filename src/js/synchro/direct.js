/* ===================== Synchro en direct entre les appareils d'un même compte ===================== */
/* Avant : un changement partait après 8 s et l'autre appareil le voyait au mieux 10 minutes plus tard. Maintenant, quand le compte sert sur
   plus d'un appareil (S.cb.multi, noté par cbSyncBackup dès qu'un carnet venu d'ailleurs est réuni), chaque appareil affiché écoute la petite
   fiche private/<uid> (une seule lecture par changement) et relit le carnet dès qu'elle change. Budget Firebase (plan Spark) :
   - un compte sur un seul appareil : rien de plus, aucune écoute ;
   - l'envoi ne passe de 8 s (5 minutes pendant une séance) à 1,2 s que si un autre appareil est là (cbFast) : sa présence est une entrée de la
     carte « lv » de la fiche ({appareil: heure}, 20 au plus dans les règles), écrite à l'ouverture puis au plus toutes les 4 minutes, et seulement
     tant que des changements arrivent de l'autre appareil ;
   - écran caché : écoute coupée. Aucune lecture en boucle. */
const CB_MULTI = 30 * 864e5, CB_HERE = 5 * 60000, CB_BEAT = 4 * 60000;
let cbLiveOff = null, cbLiveBusy = false, cbLiveT = 0, cbPullRT = 0, cbOthers = {}, cbLvAll = {}, cbBeat = 0, cbRevSeen = '', cbToastT = 0;
const cbDevId = () => { const c = CB(); return c.dev || (c.dev = Math.random().toString(36).slice(2, 8)); };
const cbMulti = () => Date.now() - (+CB().multi || 0) < CB_MULTI;
function cbLiveStamp() {
  cbBeat = Date.now(); const me = cbDevId(), lv = {[me]: cbBeat};
  /* un appareil pas vu depuis 30 jours (réinstallé, vendu) sort de la carte */
  try { const FV = firebase.firestore.FieldValue; if (FV && FV.delete) Object.keys(cbLvAll).forEach(k => { if (k !== me && cbBeat - (+cbLvAll[k] || 0) > CB_MULTI) lv[k] = FV.delete(); }); } catch (e) {}
  return {lv};
}
/* Un autre appareil du compte est ouvert en ce moment : les envois partent tout de suite. */
function cbFast() { const now = Date.now(); return !!cbLiveOff && Object.values(cbOthers).some(o => now - o.at < CB_HERE); }
function cbLiveStop() { if (cbLiveOff) { try { cbLiveOff(); } catch (e) {} cbLiveOff = null; } cbOthers = {}; }
async function cbLiveWatch() {
  clearTimeout(cbLiveT);
  if (!(cbOn() && cbMulti() && document.visibilityState === 'visible' && navigator.onLine)) { cbLiveStop(); return; }
  if (cbLiveOff || cbLiveBusy) return;
  cbLiveBusy = true;
  try {
    const u = await fbSignIn(false); if (typeof fbNetP !== 'undefined' && fbNetP) await fbNetP;
    const c = CB(); if (!u || !cbOn() || cbLiveOff || (c.uid && c.uid !== u.uid) || document.visibilityState !== 'visible') return;
    const ref = fbDb().collection('private').doc(u.uid); if (typeof ref.onSnapshot !== 'function') return;
    let first = true;
    cbLiveOff = ref.onSnapshot(doc => {
      if (doc.metadata && (doc.metadata.hasPendingWrites || doc.metadata.fromCache)) return;
      const m = doc.exists ? doc.data() : null; if (!m) return;
      const me = cbDevId(), now = Date.now(), lv = m.lv && typeof m.lv === 'object' ? m.lv : {}; let came = false;
      cbLvAll = lv;
      Object.keys(lv).forEach(k => { if (k === me) return; const v = +lv[k] || 0, o = cbOthers[k];
        /* À l'ouverture, l'heure écrite par l'autre appareil décide ; ensuite, c'est le moment où le changement arrive (horloges différentes). */
        if (!o || o.v !== v) { const at = first ? (Math.abs(now - v) < CB_HERE ? now : 0) : now; if (at && !(o && now - o.at < CB_HERE)) came = true; cbOthers[k] = {v, at}; } });
      /* L'autre appareil vient d'arriver : ce qui attendait ici (5 minutes pendant une séance) part tout de suite */
      if (came) { try { if (!cbClean(CB())) cbQueue(600); } catch (e) {} }
      first = false;
      cbRevSeen = cbRevision(m);
      const k = CB(); if (cbRevSeen && cbRevSeen !== k.hash && cbRevSeen !== k.rh) { cbLiveBeat(ref); cbLivePull(); }
    }, () => { cbLiveStop(); cbLiveT = setTimeout(cbLiveWatch, 60000); });
    cbLiveBeat(ref);
  } catch (e) {} finally { cbLiveBusy = false; }
}
/* « Je suis là » : au plus une écriture toutes les 4 minutes. */
function cbLiveBeat(ref) { if (Date.now() - cbBeat < CB_BEAT) return; try { ref.set(cbLiveStamp(), {merge: true}).catch(() => {}); } catch (e) {} }
/* Le carnet a changé ailleurs : on le relit. Pendant une saisie ou une fenêtre ouverte, on attend sans rien lire. */
function cbLivePull() {
  clearTimeout(cbPullRT);
  const k = CB(); if (!cbLiveOff || !cbRevSeen || cbRevSeen === k.hash || cbRevSeen === k.rh) return;
  const wait = cbBusy || modals.length || document.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]');
  if (wait) { cbPullRT = setTimeout(cbLivePull, cbBusy ? 300 : 1500); return; }
  cbAutoPull().then(() => { const c = CB(); if (cbLiveOff && cbRevSeen !== c.hash && cbRevSeen !== c.rh && !c.conflict && !c.err) cbPullRT = setTimeout(cbLivePull, 1500); });
}
/* Message « Synchronisé depuis ton autre appareil » : en direct, une fois par 10 minutes au lieu d'à chaque série. */
function cbLiveToast() { if (cbLiveOff && Date.now() - cbToastT < 600000) return false; cbToastT = Date.now(); return true; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') cbLiveStop(); else setTimeout(cbLiveWatch, 300); });
window.addEventListener('online', () => setTimeout(cbLiveWatch, 500)); window.addEventListener('offline', cbLiveStop);
setTimeout(cbLiveWatch, 5000);
