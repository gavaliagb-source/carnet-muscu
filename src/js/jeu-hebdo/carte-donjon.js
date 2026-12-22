/* ----- Carte du donjon : 5 salles, un coffre au bout ----- */
function dgMap(dg) {
  const n = 5, f = dg.done ? n : Math.min(n - 1, Math.floor(dg.cur / Math.max(1, dg.goal) * n));
  const cf = v => dg.id !== 'dur' && v >= 10000 ? Math.round(v / 1000).toLocaleString(LOC()) + ' k' : dg.fmt(v); // sous chaque salle : le total à atteindre (les salles sont des étapes du même objectif)
  const room = i => `<span class="dgr${i < f ? ' ok' : i === f ? ' cur' : ''}${i === n - 1 ? ' end' : ''}">${i === n - 1 ? chestSvg(dg.done ? 3 : 1, 20) : i < f ? '<b>✓</b>' : `<b>${i + 1}</b>`}${i === f && !dg.done ? '<i class="dghero"></i>' : ''}${(i === 1 || i === 3) && i > f - 1 && !dg.done && f < i + 1 ? `<i class="dgpot">${potSvg(i === 1 ? 'luck' : 'garde', 20)}</i>` : ''}<em class="dgv">${cf(Math.ceil(dg.goal * (i + 1) / n))}</em></span>`;
  const pv = POT_K.filter(k => potN(k) > 0);
  return `<div class="dgmap">${Array.from({length: n}, (_, i) => room(i)).join('<i class="dgl"></i>')}</div><div class="small muted" style="margin:2px 0 4px">${dg.done ? ((S.chests || []).some(c => c.id === 'dg' + dg.k && !c.open) ? T('Défi réussi : ton coffre t\'attend en haut de la Guilde.', 'Challenge complete: your chest waits at the top of the Guild.') : T('Défi réussi : coffre récupéré.', 'Dungeon cleared: chest looted.')) : (() => { // chaque salle = 1/5 de l'objectif : on dit combien il reste pour la suivante
      const tx = T(dg.t[0], dg.t[1]), u = (/#\s+(lb|kg|min|séries|sets|reps|répétitions|séances|workouts)\b/.exec(tx) || [])[1] || '', nx = f < n - 1 ? Math.ceil(dg.goal * (f + 1) / n) : dg.goal, rest = dg.fmt(Math.max(0, nx - dg.cur)) + (u ? ' ' + u : '');
      return f < n - 1 ? T(`Ce n'est pas 5 défis : c'est ton seul objectif de la semaine, coupé en 5 étapes. Tu avances d'une salle à chaque cinquième. Encore <b>${rest}</b> pour la salle ${f + 2}.`, `It is not 5 challenges: it is your single weekly goal, split into 5 steps. You move one room every fifth. <b>${rest}</b> more to reach room ${f + 2}.`)
        : T(`Dernière salle : encore <b>${rest}</b> pour ouvrir le coffre.`, `Last room: <b>${rest}</b> more to open the chest.`); })()}</div>
    <div class="small muted dgpots">${T('Salles 2 et 4 : une potion pour le dé des coffres.', 'Rooms 2 and 4: a potion for the chest dice.')}${pv.length ? ` ${T('Tes potions', 'Your potions')}${CLN()} ${pv.map(k => `<span class="dgpi">${potSvg(k, 18)}×${potN(k)}</span>`).join(' ')}` : ''}</div>`;
}

/* ----- Guilde (vraies guildes, chat, Ravitaillement, classement, onglet Guilde) : déplacée dans guild.js (12.34.0) ----- */
