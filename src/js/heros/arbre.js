/* ===== Arbre du héros (9.190) : attributs (1 point par niveau) → talents aux niveaux 10 à 50 → pouvoir ultime au bout de la branche de la classe ===== */
const POW_NEED = 20, TREE_RESET = 100; // pouvoir : 20 dans l'attribut de ta classe · réinitialisation : 100 Or (gratuite si tu as une Pierre d'âme ou un replacement offert)
function clsBranch(k) { k = k || clsCur(); if (!k) return ''; const ps = pclParts(k).filter(Boolean), A = attrSt(), m = A.from && ps.includes(A.from) ? A.from : ps[0]; return ATTR_C[m] || ''; }
function powOk() { return false; /* 12.53.0 : Pouvoir de la semaine retiré */ const b = clsBranch(); return !!b && attrV(b) >= POW_NEED; }
const CT_COL = {dmg: 'f', wp: 'f', raid: 'f', parry: 'e', hp: 'e', nrg: 'e', posture: 'e', roll1: 'd', poison: 'd', pay: 'd', heal: 's', fam: 's'}; // colonne de chaque talent selon ce qu'il renforce
function treeGrid(eff, left, A) { // les 4 branches côte à côte
  const b0 = clsBranch(), cols = ATTR_K.map(k => { const v = attrV(k), a = ATTR[k];
    return `<div class="trcol" style="--c:${TR_C[k]}"><div class="trhead${k === b0 ? ' main' : ''}"><small>${esc(T(a[0], a[1]))}</small><b>${v}${atD[k] ? `<i>+${atD[k]}</i>` : ''}</b>${A.pm !== 'auto' ? `<span class="trbtns"><button class="trm" data-act="at-d" data-k="${k}" ${atD[k] > 0 ? '' : 'disabled'} aria-label="−">−</button><button class="trp" data-act="at-u" data-k="${k}" ${left > 0 ? '' : 'disabled'} aria-label="+">+</button></span>` : ''}</div>
      <div class="trgauge"><i style="height:${Math.min(100, v / 40 * 100)}%"></i><em style="bottom:50%">20</em></div><div class="treff">${eff[k]()}</div></div>`; }).join('');
  return `<div class="trgrid">${cols}</div>`;
}
const TR_C = {f: '#f87171', e: '#4ade80', d: '#60a5fa', s: '#a78bfa'};
function treePower(cl) { return ''; /* 12.53.0 */
  const b = clsBranch(cl), P = POW[cl], v = attrV(b); if (!P || !b) return '';
  return `<div class="trult${powOk() ? '' : ' lock'}" style="--c:${TR_C[b]}"><span class="trgem">${esc(T(P[1], P[2]))}</span><div style="min-width:0"><b>${esc(T(P[1], P[2]))}</b><small>${esc(T(P[3], P[4]))}</small>${powOk() ? `<div style="margin-top:6px">${powRow()}</div>` : `<small class="trneed">${T(`Se débloque à ${POW_NEED} en ${ATTR[b][0]} : encore ${POW_NEED - v} point${POW_NEED - v > 1 ? 's' : ''}`, `Unlocks at ${POW_NEED} ${ATTR[b][1]}: ${POW_NEED - v} more point${POW_NEED - v > 1 ? 's' : ''}`)}</small><div class="trgauge h"><i style="width:${Math.min(100, v / POW_NEED * 100)}%"></i></div>`}</div></div>`;
}
function treeResetTxt(A) { return A.free ? T('Replacer mes points (offert)', 'Respec my points (free)') : matN('soulStone') > 0 ? T(`Replacer mes points (Pierre d'âme · ${matN('soulStone')})`, `Respec my points (Soul stone · ${matN('soulStone')})`) : T(`Replacer mes points · ${TREE_RESET} Or`, `Respec my points · ${TREE_RESET} Gold`); }
let atD = {}; // points en cours de placement (pas encore confirmés)
const atDT = () => Object.values(atD).reduce((a, v) => a + v, 0);
function attrRe() { if (typeof Grimoire === 'object' && Grimoire.live()) { Grimoire.refresh(); return; } /* 12.47.0 : depuis le grimoire */ const o = document.getElementById('attr'), y = o ? o.scrollTop : 0; closeAll(); attrOpen(true); const n = document.getElementById('attr'); if (n) n.scrollTop = y; }
/* 12.40.0 : Miroir de la Maison (Village) : choisir son héros (classe, homme ou femme, teint), héros en pied */
var mirrorOn = false;
function heroMirror() { /* 12.52.0 : fenêtre illustrée (assets/village/mirror.webp) ; zones en % de l'image 1449 × 2576 */
  mirrorOn = true; const k = clsCur(), shown = k || 'g', on = pclSkin() || PCL_ART[pclArt(shown, null, 0)] || 1, lk = pclLook();
  const sk = k ? pclSkill(k) : null, cls = k ? `<b>${esc(pclName(k))}</b><span>${esc(pclDesc(k))}</span>${sk ? `<span><i>${T('Trait', 'Trait')} : ${esc(sk.d)}</i></span>` : ''}` : `<span>${unl('cls') ? T('Tu n’as pas encore choisi ta classe.', 'You haven’t chosen your class yet.') : T(`Ta classe se débloque au niveau ${UNL.cls}.`, `Your class unlocks at level ${UNL.cls}.`)}</span>`;
  const z = (c, l, t, w, h, inner, more = '') => `<${more.startsWith('button') ? 'button' : 'div'} class="mz ${c}" style="left:${l}%;top:${t}%;width:${w}%;height:${h}%"${more.replace(/^button/, '')}>${inner}</${more.startsWith('button') ? 'button' : 'div'}>`;
  const look = (l, x) => z('mzlook' + (lk === l ? ' on' : ''), x, 68.71, 25.67, 4.27, l === 'm' ? T('Homme', 'Male') : T('Femme', 'Female'), `button data-act="at-look" data-v="${l}"${lk === l ? ' aria-pressed="true"' : ''}`);
  const skin = (v, x) => z('mzskin' + (on === v ? ' on' : ''), x - 3.8, 78.42, 7.59, 4.27, `<img src="hero/b/${pclArt(shown, null, v)}.webp" alt="" decoding="async" draggable="false">`, `button data-act="at-skin" data-v="${v}" aria-label="${[T('Clair', 'Light'), T('Moyen', 'Medium'), T('Foncé', 'Dark')][v - 1]}"${on === v ? ' aria-pressed="true"' : ''}`);
  const m = modal(`<div class="mirst">
    ${z('mzplate', 31.2, 7.57, 37.7, 4.46, `<h2>${T('Miroir', 'Mirror')}</h2>`)}
    ${z('mzglass', 22.43, 14.44, 55.56, 41.15, pclImg(shown, 260, undefined, undefined, true))}
    ${z('mzscroll', 27.2, 55.9, 45.9, 7.3, `<div>${cls}</div>`)}
    ${z('mzlab', 37.82, 64.75, 24.43, 2.87, T('Apparence', 'Look'))}${look('m', 22.64)}${look('f', 51.55)}
    ${z('mzlab', 37.82, 74.34, 24.43, 2.72, T('Teint', 'Skin tone'))}${skin(1, 36.58)}${skin(2, 50.03)}${skin(3, 63.15)}
    ${z('mzbtn ember', 31.06, 86.37, 37.96, 4.66, T('Les classes', 'The classes'), 'button data-act="at-classes"')}
    ${z('mzbtn', 31.4, 92.59, 37.27, 4.66, T(`Niveau ${hunter().lvl}`, `Level ${hunter().lvl}`), `button data-act="mir-stat" aria-label="${T('Ton niveau et ton XP', 'Your level and XP')}"`)}
    <button class="mz mzx" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 20)}</button>
  </div>`);
  m.classList.add('mirmodal');
}
function attrOpen(keep, list) {
  mirrorOn = false;
  if (!keep && !list && typeof Grimoire === 'object' && GAME() && clsCur()) { Grimoire.open('attr'); return; } /* 12.47.0 : l'Arbre du héros s'ouvre en grimoire ; list = ancienne vue en liste */
  if (!keep) atD = {};
  const A = attrSt(), cur = clsCur(); if (!cur && !unl('cls')) { toast(T(`Ta classe se débloque au niveau ${UNL.cls}. Encore quelques séances!`, `Your class unlocks at level ${UNL.cls}. A few more workouts!`)); return; } if (!cur) return clsChoose(); attrAuto(); if (A.pm === 'auto') atD = {};
  const P0 = {...A.p}, dt = atDT(); Object.keys(atD).forEach(k => { A.p[k] = (+A.p[k] || 0) + atD[k]; }); RC = {}; // aperçu : les effets s'affichent avec les points pas encore confirmés
  try { attrOpen0(A, cur, attrPts() - attrSpent(), dt); } finally { A.p = P0; RC = {}; }
}
function attrOpen0(A, cur, left, dt) {
  const det = !!S.settings.atDet, base = clsBase(cur), e = eqCur();
  /* 12.256.0 : effets de chaque attribut dans le Puits des Runes (mêmes calculs que puitsHero) */
  const eff = {f: () => T(`+${attrB.str()} point${attrB.str() > 1 ? 's' : ''} par carte comptée dans le Puits (5 au plus)`, `+${attrB.str()} chip${attrB.str() === 1 ? '' : 's'} per scored card in the Well (5 at most)`),
    e: () => T(`+${dec1(attrB.hp() * 100)} % de vie au Donjon et au raid · ${attrB.nrg() ? `+${attrB.nrg()} énergie de raid stockable` : 'énergie de raid +1 à 20 points'}`, `+${dec1(attrB.hp() * 100)}% health in the Dungeon and the raid · ${attrB.nrg() ? `+${attrB.nrg()} storable raid energy` : 'raid energy +1 at 20 points'}`),
    d: () => T(`Esquive ${(attrB.dodge() * 100).toFixed(1).replace('.', ',')} % : chance d’esquiver une attaque`, `Dodge ${(attrB.dodge() * 100).toFixed(1)}%: chance to dodge an attack`),
    s: () => T(`La Parade de ton familier te rend +${Math.round(attrB.fam() * 100)} % de PV`, `Your familiar’s Parry restores +${Math.round(attrB.fam() * 100)}% HP`)};
  const row = k => { const v = attrV(k), a = ATTR[k], cap = v >= 40 ? T('palier 40 : bonus ÷ 4', 'cap 40: bonus ÷ 4') : v >= 20 ? T('palier 20 : bonus ÷ 2', 'cap 20: bonus ÷ 2') : ''; return `<div class="atrow"><span style="flex:1;min-width:0"><b>${esc(T(a[0], a[1]))}</b>${det ? ` <span class="small muted">${base[k]}${attrPl(k) ? ` + ${attrPl(k)}` : ''}</span><br><span class="small muted">${esc(T(a[3], a[4]))}</span>` : ''}<br><span class="small" style="color:var(--accent)">${eff[k]()}</span>${cap && det ? ` <span class="small" style="color:#facc15">· ${cap}</span>` : ''}</span><b class="atv">${v}${atD[k] ? `<span class="small" style="color:var(--accent);display:block;text-align:center">+${atD[k]}</span>` : ''}</b>${A.pm !== 'auto' ? `<button class="btn sm" data-act="at-d" data-k="${k}" ${atD[k] > 0 ? '' : 'disabled'} aria-label="−">−</button><button class="btn sm primary" data-act="at-u" data-k="${k}" ${left > 0 ? '' : 'disabled'} aria-label="+">+</button>` : ''}</div>`; };
  const sb = stBase(cur), sX = sb ? stState(sb) : null, sN = sb ? STORY[sb][1].length : 0;
  modal(`<div class="row between"><h2 style="margin:0">${T('Arbre du héros', 'Hero tree')}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>
    <div class="atcls">${pclImg(cur, 64)}<div><span class="small muted">${T('Ta classe', 'Your class')} · ${T('niveau', 'level')} ${attrLvl()}</span><br><b style="font-size:20px">${esc(pclName(cur))}</b><br><span class="small muted">${T('Niveau de puissance', 'Power level')} <b>${ATTR_K.reduce((t, k) => t + attrV(k), 0)}</b> · ${T('change de classe en tout temps', 'switch class any time')}</span></div></div>
    ${sb ? `<details class="ercard trstory"${S.settings.trSt ? ' open' : ''}><summary data-act="tr-story"><b>${T('Histoire de classe', 'Class story')}</b> <span class="small muted">· ${sX.ch >= sN ? T('Légende', 'Legend') : `${T('chapitre', 'chapter')} ${sX.ch + 1} / ${sN}`}</span></summary><div style="margin-top:8px">${S.settings.trSt ? storyFull() : ''}</div></details>` : ''}
    ${clsCanEvo() ? `<button class="card clsnag" data-act="at-evoopen" style="width:100%;text-align:left;margin-top:10px"><span style="flex:1;min-width:0"><b>${T('Ta classe peut évoluer', 'Your class can evolve')}</b><br><span class="small muted">${T('Choisis ta classe avancée.', 'Pick your advanced class.')}</span></span><span class="btn sm primary" style="flex:none">${T('Voir', 'See')}</span></button>` : ''}
    ${!A.pm ? `<div class="ercard"><b>${T('Comment veux-tu placer tes points?', 'How do you want to place your points?')}</b><div class="row" style="gap:8px;margin-top:8px"><button class="btn sm primary" style="flex:1" data-act="at-pm" data-v="man">${T('Je les place moi-même', 'I place them myself')}</button><button class="btn sm" style="flex:1" data-act="at-pm" data-v="auto">${T('Placement automatique', 'Automatic placement')}</button></div><p class="small muted" style="margin:6px 0 0">${T('Tu pourras changer plus tard.', 'You can change later.')}</p></div>` : ''}
    <div class="trsec"><span>1 · ${T('ATTRIBUTS', 'ATTRIBUTES')}</span><span>${T('1 point par niveau', '1 point per level')}</span></div>
    <div class="row between" style="margin:10px 0 6px;gap:8px"><span class="small">${A.pm !== 'auto' ? T(`Points à placer : <b>${left}</b>`, `Points to place: <b>${left}</b>`) : T('Tes points se placent automatiquement selon ta classe.', 'Your points are placed for you based on your class.')}</span></div>
    ${treeGrid(eff, left, A)}
    ${dt ? `<div class="row atok" style="gap:8px;margin:10px 0 4px"><button class="btn" data-act="at-x">${T('Annuler', 'Cancel')}</button><button class="btn primary" style="flex:1" data-act="at-ok">${T(`Confirmer ${dt} point${dt > 1 ? 's' : ''}`, `Confirm ${dt} point${dt > 1 ? 's' : ''}`)}</button></div>` : ''}
    <div class="trsec"><span>2 · ${T('TALENTS DE COMBAT', 'COMBAT TALENTS')}</span><span>${T('Donjon', 'Dungeon')}</span></div>${ctTree()}
    ${attrSpent() && A.pm !== 'auto' ? `<button class="btn block" data-act="tree-reset" style="margin-top:14px" ${A.free || matN('soulStone') > 0 || goldN() >= TREE_RESET ? '' : 'disabled'}>${ic('refresh', 15)} ${treeResetTxt(A)}</button>` : ''}${txCan() ? `<button class="btn block" data-act="at-tx" style="margin-top:8px">${T('Transférer des points entre mes classes', 'Transfer points between my classes')} · ${T('Pierre d\'âme', 'Soul stone')}</button>` : ''}
    <div class="ercard"><div class="row between"><b>${T('Arme équipée', 'Equipped weapon')}</b><button class="btn sm" data-act="eq-open">${T('Changer', 'Change')}</button></div>${e ? `<p class="small" style="margin:6px 0 0"><b>${esc(e.name)}${e.fl ? ` +${e.fl}` : ''}</b> ${Gear.tag(e.item)}</p><p class="small" style="margin:2px 0 0">${esc(Gear.fxLines(e.item).join(' · '))}</p>` : `<p class="small muted" style="margin:6px 0 0">${T('Aucune. Les armes viennent du butin et des boutiques du Village.', 'None. Weapons come from loot and the Village shops.')}</p>`}</div>
    <button class="btn sm ghost block" data-act="at-det" style="margin-top:10px">${det ? T('Masquer les détails', 'Hide details') : T('Voir les détails (pour les joueurs avancés)', 'Show details (for advanced players)')}</button>
    ${det ? `<p class="small muted" style="margin:6px 0 0">${T('Chaque arme monte avec 1 ou 2 attributs : la lettre S monte le plus, E le moins. Les armes de rang C et plus demandent un minimum dans leur attribut principal, sinon leur bonus est divisé par 2. Après 20 points dans un attribut, chaque point compte pour moitié, et après 40, pour un quart.', 'Each weapon scales with 1 or 2 attributes: S scales most, E least. Rank C+ weapons require a minimum in their main attribute, otherwise their bonus is halved. Past 20 points in an attribute each point counts half, past 40 a quarter.')}</p>` : ''}
    <div class="row" style="gap:6px;margin:14px 0 4px;align-items:center"><span class="small muted">${T('Apparence', 'Look')}</span>${['m', 'f'].map(l => `<button class="btn sm ${pclLook() === l ? 'primary' : ''}" data-act="at-look" data-v="${l}">${l === 'm' ? T('Homme', 'Male') : T('Femme', 'Female')}</button>`).join('')}</div>
    ${(() => { const ck = cur || 'g', b = pclArt(ck, null, 0); if (!b) return ''; const on = pclSkin() || PCL_ART[b]; return `<div class="row atskin" style="gap:8px;margin:6px 0 4px;align-items:center"><span class="small muted">${T('Teint', 'Skin tone')}</span>${[1, 2, 3].map(v => `<button class="atsk${on === v ? ' on' : ''}" data-act="at-skin" data-v="${v}" aria-label="${[T('Clair', 'Light'), T('Moyen', 'Medium'), T('Foncé', 'Dark')][v - 1]}"${on === v ? ' aria-pressed="true"' : ''}><img src="hero/b/${pclArt(ck, null, v)}.webp" width="44" height="44" alt="" decoding="async"></button>`).join('')}</div>`; })()}
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn sm" style="flex:1" data-act="lore-world">${ic('book', 15)} ${T('Histoire d\'Aldrun', 'Story of Aldrun')}</button><button class="btn sm" style="flex:1" data-act="at-classes">${T('Les classes', 'The classes')} ›</button></div>`, {id: 'attr'});
}
function attrClasses() { // toutes les classes et comment les obtenir
  const how = k => { const o = clsBase(k); return ATTR_K.map(a => `${T(ATTR[a][0], ATTR[a][1]).slice(0, 3)} ${o[a]}`).join(' · '); };
  modal(`<div class="row between"><h2 style="margin:0">${T('Les classes', 'The classes')}</h2><button class="btn sm" data-act="close">✕</button></div><p class="small muted">${T('10 classes, toutes au choix. Chacune a son niveau, ses points et son équipement : change quand tu veux.', '10 classes, all available. Each has its own level, points and gear: switch any time.')}</p>
    <div class="menu">${PCL_ALL.map(k => `<button class="btn block" style="text-align:left;display:flex;gap:10px;align-items:center" data-act="pcl-info" data-k="${k}"><span style="flex:none">${pclImg(k, 44)}</span><span style="min-width:0"><b>${esc(pclName(k))}</b>${(attrSt().cx || {})[k] != null ? ` <span class="small" style="color:var(--accent)">${clsCur() === k ? T('jouée', 'active') : T('niv.', 'lv.') + ' ' + pclLvl(k)}</span>` : ''} <span class="small muted">· ${esc(how(k))}</span><br><span class="small muted" style="font-weight:500">${esc(pclDesc(k))}</span><br><span class="small" style="color:var(--accent);font-weight:700">${T('Son histoire et ses attaques', 'Story and attacks')} ›</span></span></button>`).join('')}</div>`, {id: 'attrcls'});
}
function clsSync() { if (GAME()) attrSt(); }
/* Pourquoi cette classe (texte court) */
/* Points de maîtrise (toute ton histoire) : séries lourdes, cardio, jours actifs, étirements et variété */
function clsPts() {
  if (PC.cpt) return PC.cpt; const s = clsStats(0);
  return (PC.cpt = {g: s.heavy, r: Math.round(s.cm / 4) + s.hirep, m: s.days * 4, s: s.st * 8 + s.varied * 3});
}
function pclMast(k) { /* 12.53.0 : la maîtrise vient des combats (pclWin), plus de l'entraînement ; les points d'avant sont gardés une fois */
  if (!PCL[k]) return {lv: 0, pts: 0, title: T('Novice', 'Novice'), nx: 0, pct: 0};
  const A = attrSt(); if (!A.mw) { A.mw = {}; const c = A.cls; if (c && PCL[c]) { const P = clsPts(); A.mw[c] = Math.round(pclParts(c).reduce((a, x) => a + (P[x] || 0), 0) / pclParts(c).length); } }
  const pts = Math.round(+A.mw[k] || 0);
  let lv = 0; PCL_LV.forEach((x, i) => { if (pts >= x[0]) lv = i; });
  const nx = PCL_LV[lv + 1], from = PCL_LV[lv][0];
  return {lv, pts, d: pts, title: T(PCL_LV[lv][1][0], PCL_LV[lv][1][1]), nx: nx ? nx[0] : 0, pct: nx ? Math.round((pts - from) / (nx[0] - from) * 100) : 100};
}
/* Une séance « dans ton style » ? (pour le bonus de 25 % d'XP) */
const CLS_XP = .25;
function clsBonus(h) { // appelée à la fin d'une séance
  const k = clsCur(); if (!k || !h) return 0; h.cls = k;
  return 0; /* 12.53.0 : plus de bonus d'XP selon le style de séance */
  const xp = Math.round((100 + work(h.exercises.flatMap(x => x.sets)).length * 5) * CLS_XP);
  return giveXp('cls', h.id, xp, '') ? xp : 0;
}
/* Quêtes du jour préférées par chaque classe de base */
const CLS_Q2 = {g: ['over', 'pr', 'volp'], r: ['cmin', 'over', 'volp'], m: ['over', 'stretch', 'pr'], s: ['stretch', 'over', 'volp']}; // quêtes du jour depuis la v9.109
function pclInfo(k) { // fiche d'une classe : grand portrait, style, attaques de raid, pouvoir et histoire
  if (!PCL[k]) return; const M = pclMast(k), b = stBase(k), cb = clsBase(k);
  closeAll();
  modal(`<div class="row between"><button class="btn sm" data-act="at-classes">‹ ${T('Classes', 'Classes')}</button><button class="btn sm" data-act="close">✕</button></div>
    <div class="pclinf-hd">${pclImg(k, 230, undefined, undefined, true)}<h2 style="margin:6px 0 2px">${esc(pclName(k))}</h2><div class="small muted">${esc(pclDesc(k))}</div>
    <div style="margin-top:6px">${loreBtn('lore-c', k, T('Lire sa légende', 'Read its legend'))}</div><div class="small" style="margin-top:6px">${T('Ta maîtrise', 'Your mastery')} : <b>${esc(M.title)}</b> · ${M.pts.toLocaleString(LOC())} ${T(M.pts > 1 ? 'points' : 'point', M.pts > 1 ? 'points' : 'point')}</div></div>
    <div class="pclinf-s"><div class="sysh" style="font-size:11px">[ ${T('ATTRIBUTS DE DÉPART', 'STARTING ATTRIBUTES')} ]</div><div class="erbars" style="margin-top:6px">${ATTR_K.map(a => `<span class="ersb"><span class="small muted">${esc(T(ATTR[a][0], ATTR[a][1]))}</span><b>${cb[a]}</b><i style="width:${cb[a] / 16 * 100}%"></i></span>`).join('')}</div></div>
    ${(() => { const sk = pclSkill(k); return sk ? `<div class="pclinf-s"><div class="sysh" style="font-size:11px">[ ${T('TRAIT DE CLASSE', 'CLASS TRAIT')} ]</div><p class="small" style="margin:4px 0 0"><b>${esc(sk.n)}</b> : ${esc(sk.d)} ${T('Au Donjon et au raid, ton 4e dé est celui de ta classe et ce trait est toujours actif.', 'In the Dungeon and the raid, your 4th die is your class die and this trait is always active.')}</p></div>` : ''; })()}
    <div class="pclinf-s"><div class="sysh" style="font-size:11px">[ ${T('BONUS', 'BONUS')} ]</div><p class="small" style="margin:4px 0 0">${T('Ses attributs de départ, ses propres talents aux niveaux 10 à 50, et une maîtrise qui monte avec tes victoires au Donjon et au raid.', 'Its starting attributes, its own talents from level 10 to 50, and a mastery that grows with your Dungeon and raid victories.')}</p></div>
    ${b ? `<div class="pclinf-s"><div class="sysh" style="font-size:11px">[ ${T('HISTOIRE', 'STORY')} ]</div><p class="small" style="margin:4px 0 0"><b>${esc(T(STORY[b][0][0], STORY[b][0][1]))}</b> · ${T('5 chapitres, un titre légendaire à la fin.', '5 chapters, a legendary title at the end.')}</p></div>` : ''}
    ${(() => { const me = clsCur(); if (me === k) return `<button class="btn block" style="margin-top:12px" disabled>${T('C\'est ta classe', 'This is your class')}</button>`; const lv = pclLvl(k); return `<button class="btn primary block" style="margin-top:12px" data-act="at-cls" data-k="${k}">${me ? T(`Jouer cette classe (niv. ${lv})`, `Play this class (lv. ${lv})`) : T('Choisir cette classe', 'Pick this class')}</button>`; })()}`);
}
