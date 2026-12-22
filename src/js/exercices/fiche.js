/* ---------- Fiche exercice (animation) ---------- */
function openExo(name) {
  const L = exerciseGuideEntry(name), own = exMediaImg(name), lang = T('fr', 'en');
  const noImage = T('Aucune illustration fournie pour cet exercice. Tu peux ajouter une photo ou un lien vidéo ci-dessous.', 'No illustration is available for this exercise. You can add a photo or video link below.');
  const loading = T('Chargement des instructions…', 'Loading instructions…');
  const unavailable = T('Instructions indisponibles pour le moment.', 'Instructions are currently unavailable.');
  const guide = L && !L.custom;
  let body = '';
  if (L && L.custom) {
    body = `<div class="chips">${musChips(name, L)}</div>${instrHtml(L, lang)}<p class="muted small">${T('Cet exercice personnel compte dans tes statistiques et ta récupération.', 'This custom exercise counts toward your stats and recovery.')}</p>`;
  } else if (guide) {
    const animation = !own && gifUrl(L);
    body = `${animation ? `<div class="exoimg" data-exercise-animation><img alt="" referrerpolicy="no-referrer" src="${animation}"></div>` : own ? '' : `<p class="muted small" style="margin:0 0 6px">${noImage}</p>`}
      <div class="chips">${musChips(name, L)}</div>
      <p class="muted small" style="margin:4px 0">${L.eq ? T('Équipement : ', 'Equipment: ') + esc(eqN(L.eq)) + ' · ' : ''}<b style="color:var(--accent)">${T('Muscle principal', 'Main muscle')}</b> / ${T('secondaires', 'secondary')}<br>${T('Bibliothèque : ', 'Library: ')}${esc(exerciseLabel(L.name))}</p>
      <div data-exercise-instructions>${instrHtml(L, lang) || `<p class="muted small" role="status">${TXT[lang] ? unavailable : loading}</p>`}</div>
      <p class="muted small" style="font-size:11px">${animation ? `Exercise data by <a href="https://repdb.co" target="_blank" rel="noopener" style="color:inherit">RepDB (repdb.co)</a> · ` : ''}${T('Base', 'Dataset')} <a href="https://github.com/${REPO}" target="_blank" rel="noopener" style="color:inherit">${REPO}</a> (MIT)</p>`;
  } else {
    body = `<p class="muted">${T('Choisis l’exercice correspondant dans la bibliothèque pour afficher ses instructions.', 'Choose the matching exercise from the library to see its instructions.')}</p>`;
  }
  if (own) body = `<div class="exoimg own"><img alt="" src="${own}"></div>` + body;
  const m = modal(`
    <div class="row between"><h2>${esc(exerciseLabel(name))}</h2><button class="btn sm" data-act="close">✕</button></div>
    ${body}${xsFoot(name)}${exmBox(name)}
    <div class="row wrap"><button class="btn sm" data-act="exo-link" data-n="${esc(name)}">${T(L ? 'Changer l’exercice lié' : 'Choisir l’exercice lié', L ? 'Change linked exercise' : 'Choose linked exercise')}</button>
    ${L ? `<button class="btn sm" data-act="exo-unlink" data-n="${esc(name)}">${T('Retirer le lien', 'Remove link')}</button>` : ''}</div>`);
  if (guide && !TXT[lang] && !L[lang].length) {
    const box = m.querySelector('[data-exercise-instructions]');
    loadTxt(lang).then(() => {
      if (m.isConnected) box.innerHTML = instrHtml(L, lang) || `<p class="muted small">${unavailable}</p>`;
    });
  }
  const animation = m.querySelector('[data-exercise-animation]');
  if (animation) {
    const failure = T('L’animation n’a pas pu être chargée.', 'The animation could not be loaded.');
    const img = animation.querySelector('img');
    img.addEventListener('error', () => {
      animation.innerHTML = `<div class="fail">${failure}</div>`;
    }, {once: true});
  }
}

