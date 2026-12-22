/* ===================== Onglet Guilde (mode jeu) : tout ce qui touche au jeu au même endroit ===================== */
function pclRow() {
  if (!GAME()) return '';
  const k = clsCur(), fix = clsMode() === 'fix', top = 'margin-top:12px;padding-top:10px;border-top:1px solid var(--line, #ffffff18)';
  if (!k && !unl('cls')) return `<div class="pclrow" style="${top}"><div class="small muted">${T('Classe', 'Class')}</div><span class="small">${T(`Tu choisiras ta classe au niveau ${UNL.cls}.`, `You will pick your class at level ${UNL.cls}.`)}</span></div>`;
  if (!k) return `<div class="clsnag" style="${top}"><div style="flex:1;min-width:0"><b>${T('Choisis ta classe', 'Choose your class')}</b><br><span class="small muted">${(n => n > 0 ? T(`Ta classe fixe tes attributs de départ. Ensuite, place tes ${n} point${n > 1 ? 's' : ''}.`, `Your class sets your starting attributes. Then place your ${n} point${n > 1 ? 's' : ''}.`) : T('Ta classe fixe tes attributs de départ et tes talents.', 'Your class sets your starting attributes and talents.'))(attrPts())}</span></div><button class="btn primary" data-act="pcl-pick">${T('Choisir', 'Choose')}</button></div>`;
  const m = pclMast(k), hint = (n => n > 0 ? T(`${n} point${n > 1 ? 's' : ''} d'attribut à placer`, `${n} attribute point${n > 1 ? 's' : ''} to place`) : '')(attrPts() - attrSpent());
  return `<div class="pclrow" style="${top}"><div class="row" style="gap:10px;align-items:center">${pclImg(k, 52)}<div style="flex:1;min-width:0"><div class="small muted">${T('Classe', 'Class')} · ${T('Maîtrise', 'Mastery')} ${m.lv + 1}</div><b>${esc(clsTitle(k))}</b><div class="small muted">${m.nx ? T(`${m.pts.toLocaleString(LOC())} / ${m.nx.toLocaleString(LOC())} points de maîtrise`, `${m.pts.toLocaleString(LOC())} / ${m.nx.toLocaleString(LOC())} mastery points`) : T('Maîtrise maximale', 'Maximum mastery')}</div></div><button class="btn sm${attrPts() - attrSpent() > 0 ? ' primary' : ''}" data-act="pcl-pick">${T('Attributs', 'Attributes')}</button></div>${m.nx ? `<div class="goal sysbar" style="margin:8px 0 0"><div style="width:${m.pct}%"></div></div>` : ''}<div class="small muted" style="margin-top:6px">${T('Bonus de classe', 'Class bonus')}${ib(T('Bonus de classe', 'Class bonus'), T('Bonus : quêtes du jour adaptées et +25 % d\'XP sur les séances de ton style.', 'Bonus: tailored daily quests and +25% XP on workouts in your style.'))}${hint ? '<br>' + esc(hint) : ''}</div></div>`;
}
function statusCard() {
  const me = medalsEarned(), {st, defs} = me, n = Object.keys(me.got).length, hu = hunter(me), fmtN = v => Math.round(v).toLocaleString(LOC()), pct = Math.min(100, Math.round(hu.cur / hu.need * 100));
  return `<div class="card sysw gwin" id="gstatus" style="--rc:${hu.col}">
      <div class="sysh">[ ${T('STATUT', 'STATUS')} ]</div>
      <div class="row" style="gap:14px;align-items:center">${rkBadgeH(hu.rk, 'rkbig')}
        <div style="flex:1;min-width:0"><div class="muted small">${T('Niveau', 'Level')}</div><div class="lvl">${hu.lvl}${hu.p ? `<span class="pstars">${hu.p > 5 ? '🌟×' + hu.p : '🌟'.repeat(hu.p)}</span>` : ''}</div><div class="small" style="color:var(--rc);font-weight:700">${esc(hu.title)}${myTitle() ? ` · <span style="white-space:nowrap">« ${esc(myTitle())} »</span>` : ''}</div></div></div>
      <button class="gxp" data-act="xp-info"><div class="goal sysbar"><div style="width:${pct}%"></div></div>
      <div class="row between small muted"><span>${fmtN(hu.cur)} / ${fmtN(hu.need)} XP ⓘ</span><span>${hu.nextRank ? T(`${huTitle(hu.nextRank.rk)} au niveau ${hu.nextRank.lvl}`, `${huTitle(hu.nextRank.rk)} at level ${hu.nextRank.lvl}`) : T('Rang maximal atteint', 'Max rank reached')}</span></div></button>

      ${pclRow()}
      <button class="btn block" style="margin-top:10px" data-act="hero-look">${ic('user', 16)} ${T('Apparence : homme ou femme, teint', 'Look: man or woman, skin tone')}</button>
    </div>`;
}
/* Section de la Guilde : une ligne façon menu de jeu, qui s'ouvre en douceur (sans recharger la page) */
const GSB = {};
