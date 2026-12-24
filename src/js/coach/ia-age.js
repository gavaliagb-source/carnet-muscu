/* ===================== IA intégrée : 18 ans et plus (2026-12-23) =====================
   Les conditions de l'API Gemini (Firebase AI Logic et clé perso) interdisent son usage par les moins de 18 ans.
   Avant la 1re demande, une fenêtre fait confirmer l'âge et explique ce que Google fait des demandes (Loi 25 : transparence).
   Moins de 18 ans : rien ne part à l'IA intégrée ; chaque fonction passe par Gemini en externe (copier-coller, gemDlg ext),
   comme avant l'IA intégrée. Date de naissance du profil (ageOf) prioritaire sur la réponse donnée ici. */
const aiAge = () => { try { return typeof ageOf === 'function' ? ageOf() : null; } catch (e) { return null; } };
const aiMinor = () => { const a = aiAge(); return a != null ? a < 18 : !!S.settings.aiU18; };
/* Europe (EEE), Royaume-Uni, Suisse : Google n'y permet que le palier payant ; Runelift est sur le palier sans frais, donc IA intégrée coupée là-bas */
const aiEU = () => { try { return typeof rgEU === 'function' && rgEU(); } catch (e) { return false; } };
const aiBlocked = () => aiMinor() || aiEU();
const aiWhy = () => aiEU() && !aiMinor() ? 'eu' : 'age';
const aiAdultOk = () => !aiBlocked() && !!S.settings.aiOk;
let aiGateRes = null;
function aiGate() {
  if (aiBlocked()) return Promise.resolve(false);
  if (S.settings.aiOk) return Promise.resolve(true);
  if (aiGateRes) aiGateRes(false);
  return new Promise(res => { aiGateRes = res;
    modal(`${shHead(T('L’IA dans Runelift', 'AI in Runelift'))}<div class="sbd">
      <p class="small" style="margin:0 0 8px">${T('Le coach, les repas en photo, les étiquettes et l’import de vidéos passent par Gemini, l’IA de Google. <b>Google la réserve aux 18 ans et plus.</b>', 'The coach, meal photos, labels and video import go through Gemini, Google’s AI. <b>Google only allows it for people 18 and older.</b>')}</p>
      <p class="small muted" style="margin:0 0 8px">${T('Ce que tu envoies à l’IA (texte, photos, tes données d’entraînement utiles à la réponse) est traité par Google, hors du Québec. Avec le palier sans frais de Google, Google peut s’en servir pour améliorer ses produits, et des personnes chez Google peuvent le lire. N’y mets rien que tu veux garder privé.', 'What you send to the AI (text, photos, the training data needed for the answer) is processed by Google, outside Quebec. With Google’s no-cost tier, Google may use it to improve its products, and people at Google may read it. Don’t include anything you want to keep private.')}</p>
      <p class="small muted" style="margin:0 0 12px">${T('Moins de 18 ans? Tu peux quand même utiliser Gemini toi-même : Runelift prépare la demande, tu la colles dans Gemini et tu colles la réponse ici.', 'Under 18? You can still use Gemini yourself: Runelift prepares the request, you paste it into Gemini and paste the answer back here.')}</p>
      <button class="btn primary block" data-act="ai-age-ok">${T('J’ai 18 ans ou plus, continuer', 'I’m 18 or older, continue')}</button>
      <button class="btn block" data-act="ai-age-no" style="margin-top:8px">${T('J’ai moins de 18 ans', 'I’m under 18')}</button>
      <a class="small muted" href="privacy.html#ia" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:10px">${T('Politique de confidentialité', 'Privacy policy')}</a></div>`,
      {id: 'aiage', onclose: () => { const r = aiGateRes; aiGateRes = null; if (r) r(false); }});
  });
}
function aiGateAct(ok) {
  if (ok) { S.settings.aiOk = 1; delete S.settings.aiU18; } else { S.settings.aiU18 = 1; delete S.settings.aiOk; }
  save(); const r = aiGateRes; aiGateRes = null; closeModal(); if (r) r(!!ok);
  if (!ok) toast(T('L’IA intégrée est réservée aux 18 ans et plus : utilise Gemini à l’extérieur de l’appli', 'Built-in AI is for 18 and older: use Gemini outside the app'));
}
