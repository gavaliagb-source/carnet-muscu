/* Lit une clé de compte de service collée depuis un téléphone : espaces invisibles, guillemets courbes, retours de ligne ajoutés, texte collé deux fois.
   Rend {client_email, private_key} ou {err}. « err » dit la forme du texte, jamais son contenu : le journal des Actions est public. */
export function lireCle(raw) {
  const t = String(raw || '').replace(/[\uFEFF\u200B-\u200D\u2060]/g, '').replace(/\u00A0/g, ' ').replace(/[“”„«»]/g, '"').trim();
  const mail = (t.match(/[a-z0-9-]+@[a-z0-9-]+\.iam\.gserviceaccount\.com/) || [])[0], k = t.match(/-----BEGIN PRIVATE KEY-----([\s\S]*?)-----END PRIVATE KEY-----/);
  if (mail && k) { const b = k[1].replace(/\\[nr]/g, '').replace(/\s/g, '');
    if (/^[A-Za-z0-9+/]{1000,}={0,2}$/.test(b) && b.length % 4 === 0) return {client_email: mail, private_key: '-----BEGIN PRIVATE KEY-----\n' + b.match(/.{1,64}/g).join('\n') + '\n-----END PRIVATE KEY-----\n'};
    return {err: `clé abîmée (${b.length} caractères utiles)`}; }
  return {err: [`${t.length} caractères`, `${t.split('\n').length} lignes`, 'adresse du compte : ' + (mail ? 'oui' : 'non'), 'début de clé : ' + (/BEGIN PRIVATE KEY/.test(t) ? 'oui' : 'non'), 'fin de clé : ' + (/END PRIVATE KEY/.test(t) ? 'oui' : 'non'), 'compte de service : ' + (/service_account/.test(t) ? 'oui' : 'non'), 'fichier Google de l\'appli : ' + (/mobilesdk_app_id|client_info/.test(t) ? 'oui' : 'non')].join(', ')};
}
