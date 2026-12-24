/* ===================== Consentement aux données de santé en ligne (2026-12-23) =====================
   Europe (RGPD art. 9 : consentement explicite pour les données de santé), État de Washington (My Health My Data Act : consentement
   avant de recueillir des données de santé) et Loi 25 (renseignements sensibles). Tant que le joueur n'a pas accepté (S.settings.hcons),
   la sauvegarde en ligne n'envoie rien (cbSyncBackup, cpSync) ; elle peut seulement relire une sauvegarde existante.
   Refuser coupe la sauvegarde automatique : tout reste sur le téléphone. Retirer son accord : Réglages > Sauvegarde, ou supprimer son compte. */
const hconsOk = () => !!S.settings.hcons;
let hconsRes = null, hconsT = 0;
function hconsAsk(quiet) {
  if (hconsOk()) return Promise.resolve(true);
  if ($('#hcons')) return new Promise(r => { const o = hconsRes; hconsRes = v => { if (o) o(v); r(v); }; });
  /* sauvegarde déclenchée toute seule : ne pas déranger en pleine séance ni par-dessus une autre fenêtre, et au plus une fois par heure */
  if (quiet && (S.active || modals.length || Date.now() - hconsT < 36e5)) return Promise.resolve(false);
  hconsT = Date.now();
  return new Promise(res => { hconsRes = res;
    modal(`${shHead(T('Sauvegarder tes données de santé en ligne?', 'Back up your health data online?'))}<div class="sbd">
      <p class="small" style="margin:0 0 8px">${T('La sauvegarde automatique garde une copie de tes données sur les serveurs de Google Firebase (Montréal, Canada), pour les retrouver sur un autre appareil. Cette copie contient des <b>données de santé</b> : poids et mesures, photos de progrès, douleurs notées, fréquence cardiaque, sommeil et récupération, alimentation, tracés de cardio.', 'Automatic backup keeps a copy of your data on Google Firebase servers (Montreal, Canada), so you can get it back on another device. This copy contains <b>health data</b>: weight and measurements, progress photos, pain notes, heart rate, sleep and recovery, food, cardio routes.')}</p>
      <p class="small muted" style="margin:0 0 12px">${T('Elle sert seulement à ta sauvegarde : jamais vendue, jamais de publicité. Tu peux retirer ton accord quand tu veux (Réglages > Sauvegarde, ou Supprimer mon compte). Sans accord, tout reste sur ce téléphone.', 'It is only used for your backup: never sold, never used for ads. You can withdraw your consent at any time (Settings > Backup, or Delete my account). Without consent, everything stays on this phone.')}</p>
      <button class="btn primary block" data-act="hcons-ok">${T('J’accepte la sauvegarde de mes données de santé', 'I agree to back up my health data')}</button>
      <button class="btn block" data-act="hcons-no" style="margin-top:8px">${T('Non, garder sur ce téléphone', 'No, keep it on this phone')}</button>
      <a class="small muted" href="sante.html" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:10px">${T('Politique sur les données de santé', 'Health data policy')}</a></div>`,
      {id: 'hcons', onclose: () => { const r = hconsRes; hconsRes = null; if (r) r(false); }});
  });
}
function hconsPick(ok) {
  if (ok) S.settings.hcons = new Date().toISOString().slice(0, 10);
  else { delete S.settings.hcons; try { if (S.cb) S.cb.on = false; } catch (e) {} }
  save(); const r = hconsRes; hconsRes = null; closeModal(); if (r) r(!!ok); render();
  if (!ok) toast(T('Sauvegarde en ligne désactivée : tout reste sur ce téléphone', 'Online backup off: everything stays on this phone'));
  else { try { cbQueue(500); } catch (e) {} }
}
/* Retirer son accord (bouton de la carte Sauvegarde) */
async function hconsOff() {
  if (!await askConfirm(T('Retirer ton accord? La sauvegarde en ligne s’arrête. Pour effacer aussi la copie déjà en ligne : Réglages > Confidentialité et compte > Supprimer mon compte.', 'Withdraw your consent? Online backup stops. To also erase the copy already online: Settings > Privacy and account > Delete my account.'), T('Retirer mon accord', 'Withdraw consent'))) return;
  delete S.settings.hcons; try { if (S.cb) S.cb.on = false; } catch (e) {} save(); render();
  toast(T('Accord retiré : sauvegarde en ligne arrêtée', 'Consent withdrawn: online backup stopped'));
}
