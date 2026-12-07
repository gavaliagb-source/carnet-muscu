const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');

/* Centre de notifications : les toasts d'interface restent éphémères, seuls les vrais événements (notice) sont gardés. */
const source = readFileSync(join(__dirname, '..', 'index.html'), 'utf8');
const lines = source.split('\n');
function block(prefix) {
  const start = lines.findIndex(line => line.startsWith(prefix));
  assert.ok(start >= 0, prefix);
  if (lines[start].trimEnd().endsWith(';') || lines[start].trimEnd().endsWith('}')) return lines[start];
  return lines.slice(start, lines.indexOf('}', start + 1) + 1).join('\n');
}
function load(S = {}) {
  const kept = [];
  const code = ['const toastQ', 'function toast(', 'function notice(', 'const NTF_KEEP', 'const NTF_NOISE', 'const ntfShown', 'function ntfClean('].map(block).join('\n');
  const api = vm.runInNewContext(code + '\n({toast, notice, ntfClean, ntfShown})', {
    S, $: () => ({textContent: ''}), toastNext: () => {}, rememberToast: txt => kept.push(txt), saveLocal: () => {}
  });
  return {...api, kept, S};
}

test('Un toast de séance ne va pas dans le centre, une notice oui', () => {
  const {toast, notice, kept} = load();
  for (const msg of ['Série retirée', 'Échauffement retiré', 'Nouvelle charge appliquée, échauffement recalculé', '📋 Code copié : colle-le à ton ami', 'Lien vidéo enregistré'])
    toast(msg);
  assert.deepEqual(kept, []);
  notice('Séance terminée · +40 Or');
  assert.deepEqual(kept, ['Séance terminée · +40 Or']);
});

test('Nettoyage unique : les anciennes entrées parasites partent, les vrais événements restent', () => {
  const noise = ['Échauffement ajouté', 'Série supprimée', 'Set deleted', '💪 Nouvelle charge appliquée', 'New weight applied', '🎨 Thème mis à jour',
    '⚖️ 88,2 lb', 'Lien vidéo enregistré', 'Pas assez d\'Or', 'Tu es déjà dans cette guilde', '⏳ Recherche de ton ami…', 'Le serveur du raid est temporairement indisponible. Réessaie dans un instant.'];
  const real = ['Séance terminée · +40 Or', 'Workout complete · +40 Gold', '🏆 Nouveau record! 135×8', '✅ Léa ajouté à tes amis', 'Raid finalement gagné · 300 récupérés.',
    'Clé de Donjon gagnée (2/3)', 'Mise à jour v12.14-beta…', 'Ta classe évolue : tu deviens Paladin', 'Barnabé t\'offre 30 Or pour tes 4 séances déjà faites!',
    'Conflit de synchronisation : choisis la version à garder dans Réglages, Sauvegarde.', '⚠️ Sauvegarde impossible : la mémoire du navigateur est pleine. Exporte tes données dans Réglages.'];
  const S = {appMessages: [...noise, ...real].map((txt, i) => ({id: String(i), type: 'toast', txt})).concat({id: 'push', type: 'raid', txt: 'Le raid finit demain'})};
  const {ntfClean} = load(S);
  ntfClean();
  assert.deepEqual(S.appMessages.map(n => n.txt), [...real, 'Le raid finit demain']);
  assert.equal(S.ntfV, 1);
  S.appMessages.push({id: 'x', type: 'toast', txt: 'Série supprimée'});
  ntfClean();
  assert.equal(S.appMessages.length, real.length + 2, 'une seule passe ; l’affichage filtre ensuite');
  const {ntfShown} = load();
  assert.equal(ntfShown({type: 'toast', txt: 'Série supprimée'}), false);
  assert.equal(ntfShown({type: 'toast', imp: 1, txt: 'Séance terminée'}), true);
});

test('Le code garde les vrais événements en notice et les actions de séance en toast', () => {
  for (const event of ['Séance terminée · +', 'Nouveau record!', 'Mise à jour ${display', 'ajouté à tes amis', 'Ta classe évolue', 'Raid finalement gagné', 'Conflit de synchronisation : choisis'])
    assert.match(source, new RegExp('notice\\(T\\(`?\'?[^)]{0,40}' + event.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), event);
  for (const action of ['Nouvelle charge appliquée', 'Échauffement retiré', 'Série retirée', 'Lien vidéo enregistré', 'Version de cet appareil gardée'])
    assert.doesNotMatch(source, new RegExp('notice\\([^;]{0,80}' + action), action);
  assert.doesNotMatch(block('function undoToast('), /rememberToast/, 'Annuler reste éphémère');
  assert.match(block('function toast('), /keep = false/);
});
