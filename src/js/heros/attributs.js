/* ---------- (ancien) Attributs : remplacé par le système plus bas ----------
   Force → Guerrier, Endurance → Rôdeur, Discipline → Moine, Esprit → Soigneur ; deux attributs proches → classe hybride.
*/
/* ---------- Classes et attributs ----------
   Tu choisis ta classe de départ : elle fixe tes attributs de départ. Chaque niveau donne 1 point à placer où tu veux.
   Les armes (tes records) montent avec tes attributs selon leur affinité (lettres S à E), et ta bête avec ton Esprit.
   Les bonus baissent après 20 puis 40 points (paliers). */
const ATTR = {f: ['Force', 'Strength', 'g', 'Points en plus pour chaque carte comptée dans le Puits, et capacité de charge.', 'Extra chips for each scored card in the Well, and load capacity.'], e: ['Endurance', 'Endurance', 'r', 'Vie au Donjon et au raid, capacité de charge, et +1 énergie de raid stockable à 20 et à 40 points.', 'Health in the Dungeon and the raid, load capacity, and +1 storable raid energy at 20 and at 40 points.'], d: ['Agilité', 'Agility', 'm', 'Esquive : une chance d’éviter en entier une attaque de l’ennemi.', 'Dodge: a chance to fully avoid an enemy attack.'], s: ['Esprit', 'Spirit', 's', 'La Parade de ton familier te rend plus de PV.', 'Your familiar’s Parry restores more HP.']};
const ATTR_K = ['f', 'e', 'd', 's'], ATTR_C = {g: 'f', r: 'e', m: 'd', s: 's'}, ATTR_NB = {f: 'e', e: 'd', d: 's', s: 'd'};
const EVO_LV = 20;
/* Déblocages progressifs : chaque système arrive quand le joueur est prêt */
const UNL = {cls: 1, forge: 1, raid: 1}; /* 12.53.0 : classe dès le début ; 12.54.1 : Forge et raid ne dépendent plus du niveau (construction au Village, guilde) */
const unl = k => { try { if (S.settings.lab) return true; return hunter().lvl >= UNL[k]; } catch (e) { return true; } };
function clsBase(k) { // attributs de départ de la classe (total 34) ; classe évoluée : base de la classe d'origine + 6
  const A0 = S.attr; if (A0 && A0.from && A0.cls === k && k.length === 2 && k.includes(A0.from)) { const o = clsBase(A0.from), m = ATTR_C[A0.from], o2 = ATTR_C[k.replace(A0.from, '')]; o[o2] += 4; o[m] += 2; return o; }
  const o = {f: 6, e: 6, d: 6, s: 6}, ps = pclParts(k).filter(Boolean); if (!ps.length || !PCL[k]) return o;
  if (ps.length === 1) { const m = ATTR_C[ps[0]]; o[m] += 8; o[ATTR_NB[m]] += 2; } else ps.forEach(c => { o[ATTR_C[c]] += 5; });
  return o;
}
function attrSt() {
  if (!S.pcl) S.pcl = {mode: 'auto'};
  if (!S.attr) S.attr = {p: {}, cls: '', pp: (S.prestige || []).length, v2: 1};
  const A = S.attr, pr = (S.prestige || []).length; if (!A.p || typeof A.p !== 'object') A.p = {};
  if (!A.v2) { A.v2 = 1; if (A.cls) A.pcls = [...new Set([...(A.pcls || []), A.cls])]; A.p = {}; A.cls = ''; A.fresh = 1; } // nouveau système : tout le monde rechoisit sa classe de départ, points rendus
  if (!A.v3) { A.v3 = 1; if (A.manual === 1) A.pm = 'man'; else if (Object.keys(A.p || {}).length) A.free = 1; delete A.manual; } // 9.153.1 : le placement auto doit être choisi ; ceux dont les points ont été placés tout seuls peuvent les replacer gratuitement une fois
  if (!A.v4) { A.v4 = 1; if (Object.keys(A.p || {}).length && !A.freeUsed) A.free = 1; } // 9.153.3 : ceux qui étaient passés en « je place moi-même » après un placement auto ont aussi droit au replacement gratuit
  if (!A.v5) { A.v5 = 1; if (Object.keys(A.p || {}).length) A.free = 1; } // 9.190 Arbre du héros : le pouvoir demande 20 points dans la branche de la classe, replacement offert
  if (!A.v6) { A.v6 = 1; if (Object.keys(A.p || {}).length) { A.free = 1; A.v6n = 1; } } /* 12.31.0 : attributs de combat (Agilité) : replacement offert une fois */
  if (pr > (A.pp || 0)) A.pp = pr; /* 12.53.0 : plus de Prestige, rien n'est remis à zéro */
  if (!A.v7) { A.v7 = 1; A.pm = 'man'; } /* 12.53.0 : le joueur place lui-même ses points */
  return A;
}
function saveHero() {
  const A = attrSt();
  A.updatedAt = Math.max(Date.now(), (+A.updatedAt || 0) + 1);
  save();
}
/* 12.53.0 : chaque classe a son niveau (XP gagnée pendant qu'elle est active : A.cx), ses points (niveau − 1 + transferts A.tx), ses talents et son équipement (builds A.B) */
const pclLvlOf = xp => Math.floor(Math.sqrt(Math.max(0, +xp || 0) / 60)) + 1;
function pclXpSync() {
  if (!S.attr) return; const A = S.attr; let raw; try { raw = hunter().raw; } catch (e) { return; } if (!(raw >= 0)) return;
  A.cx = A.cx || {};
  if (A.cxL == null) { A.cxL = raw; if (A.cls && PCL[A.cls] && A.cx[A.cls] == null) A.cx[A.cls] = raw; saveLocal(); return; }
  const d = raw - A.cxL; if (!d) return;
  if (d > 0 && A.cls && PCL[A.cls]) A.cx[A.cls] = (+A.cx[A.cls] || 0) + d;
  A.cxL = raw; saveLocal();
}
const pclLvl = k => { const A = attrSt(); if (A.cxL == null) pclXpSync(); return pclLvlOf((A.cx || {})[k] || 0); };
const pclPts = k => { const A = attrSt(); return Math.max(0, pclLvl(k) - 1 + (+((A.tx || {})[k]) || 0)); }; /* points d'une classe, jouée ou non */
const attrPts = () => { try { const k = clsCur(); return k ? pclPts(k) : 0; } catch (e) { return 0; } };
/* 12.190.0 : Pierre d'âme, choix du propriétaire : depuis n'importe quelle classe, 1 Pierre = n points d'une classe vers une autre, même déjà placés.
   Les points libres partent d'abord, puis les placés, un par un dans l'attribut qui en a le plus (txTake dit lesquels). */
const pclPlaced = k => { const A = attrSt(); return A.cls === k ? A.p : ((A.B || {})[k] || {}).p || {}; };
function txTake(k, n) {
  const p = {...pclPlaced(k)}, spent = Object.values(p).reduce((a, v) => a + (+v || 0), 0), out = {}; let left = n - Math.max(0, pclPts(k) - spent);
  while (left-- > 0) { const a = ATTR_K.slice().sort((x, y) => (+p[y] || 0) - (+p[x] || 0))[0]; if (!(p[a] > 0)) break; p[a]--; out[a] = (out[a] || 0) + 1; }
  return {p, out};
}
function txDo(from, to, n) {
  const A = attrSt(); n = Math.floor(+n); if (!PCL[from] || !PCL[to] || from === to || !(n > 0) || n > pclPts(from) || !(matN('soulStone') > 0)) return false;
  const t = txTake(from, n); if (A.cls === from) A.p = t.p; else if ((A.B || {})[from]) A.B[from].p = t.p;
  matAdd('soulStone', -1); A.tx = A.tx || {}; A.tx[from] = (+A.tx[from] || 0) - n; A.tx[to] = (+A.tx[to] || 0) + n; atD = {}; saveHero(); RC = {}; DV++; return true;
}
const txCan = () => GAME() && !!clsCur() && matN('soulStone') > 0 && PCL_ALL.some(k => pclPts(k) > 0);
function txOpen() {
  if (!clsCur()) return; if (!(matN('soulStone') > 0)) { toast(T('Il te faut une Pierre d\'âme : tu en gagnes une à chaque raid vaincu', 'You need a Soul stone: you earn one for each raid won')); return; }
  const has = PCL_ALL.filter(k => pclPts(k) > 0).sort((a, b) => pclPts(b) - pclPts(a)), me = clsCur(); if (!has.length) { toast(T('Aucun point à transférer pour le moment', 'No points to transfer yet')); return; }
  const st = {from: has[0], to: '', n: 0}, other = () => st.from !== me ? me : PCL_ALL.filter(k => k !== me).sort((a, b) => pclLvl(b) - pclLvl(a))[0]; st.to = other(); st.n = Math.min(10, pclPts(st.from));
  const opt = (k, on) => `<option value="${k}"${on ? ' selected' : ''}>${esc(pclName(k))} · ${T('niv.', 'lv.')} ${pclLvl(k)} · ${pclPts(k)} ${T('pts', 'pts')}</option>`;
  const m = modal(`${shHead(T('Transférer des points', 'Transfer points'))}<div class="sbd" id="attxb"></div><div class="sft"><button class="btn primary block" id="attxgo"></button></div>`, {id: 'attx'});
  const draw = () => { const mx = pclPts(st.from); st.n = Math.max(1, Math.min(mx, st.n)); const b = m.querySelector('#attxb');
    b.innerHTML = `<p class="small muted" style="margin:0 0 10px">${T(`1 Pierre d'âme = 1 transfert. Tu en as ${matN('soulStone')}.`, `1 Soul stone = 1 transfer. You have ${matN('soulStone')}.`)}</p>
      <div class="txcl">${pclImg(st.from, 52)}<label><span class="small muted">${T('Prendre à', 'Take from')}</span><select id="attxf" aria-label="${T('Prendre à', 'Take from')}">${has.map(k => opt(k, k === st.from)).join('')}</select></label></div>
      <div class="txcl">${pclImg(st.to, 52)}<label><span class="small muted">${T('Donner à', 'Give to')}</span><select id="attxt" aria-label="${T('Donner à', 'Give to')}">${PCL_ALL.filter(k => k !== st.from).map(k => opt(k, k === st.to)).join('')}</select></label></div>
      <div class="txn"><button class="btn" data-tx="-1" aria-label="−">−</button><b id="attxn"></b><button class="btn" data-tx="1" aria-label="+">+</button><button class="btn sm" data-tx="all">${T('Tout', 'All')}</button></div>
      <input type="range" id="attxr" min="1" max="${mx}" value="${st.n}" aria-label="${T('Nombre de points', 'Number of points')}"><div id="attxp"></div>`; num(); };
  const num = () => { const mx = pclPts(st.from), t = txTake(st.from, st.n), tp = pclPts(st.to), gone = ATTR_K.filter(a => t.out[a]).map(a => `${T(ATTR[a][0], ATTR[a][1])} −${t.out[a]}`).join(', ');
    m.querySelector('#attxn').textContent = `${st.n} / ${mx}`; m.querySelector('#attxr').value = st.n; m.querySelector('#attxr').style.setProperty('--p', (mx > 1 ? (st.n - 1) / (mx - 1) * 100 : 100) + '%');
    m.querySelector('#attxp').innerHTML = `<p class="small" style="margin:10px 0 0"><b>${esc(pclName(st.from))}</b> : ${mx} → ${mx - st.n} · <b>${esc(pclName(st.to))}</b> : ${tp} → ${tp + st.n}</p><p class="small muted" style="margin:4px 0 0">${gone ? T(`Points déjà placés qui seront retirés à ${esc(pclName(st.from))} : ${gone}.`, `Placed points that ${esc(pclName(st.from))} will lose: ${gone}.`) : T('Seulement des points libres : rien ne bouge dans ce qui est déjà placé.', 'Free points only: nothing already placed changes.')}</p>`;
    m.querySelector('#attxgo').textContent = T(`Transférer ${st.n} point${st.n > 1 ? 's' : ''} · 1 Pierre d'âme`, `Transfer ${st.n} point${st.n > 1 ? 's' : ''} · 1 Soul stone`); };
  m.addEventListener('change', e => { if (e.target.id === 'attxf') { st.from = e.target.value; if (st.to === st.from) st.to = other(); draw(); } else if (e.target.id === 'attxt') { st.to = e.target.value; draw(); } });
  m.addEventListener('input', e => { if (e.target.id === 'attxr') { st.n = +e.target.value; num(); } });
  m.addEventListener('click', e => { const b = e.target.closest('[data-tx]'); if (b) { st.n = b.dataset.tx === 'all' ? pclPts(st.from) : Math.max(1, Math.min(pclPts(st.from), st.n + +b.dataset.tx)); num(); return; }
    if (e.target.closest('#attxgo')) { const n = st.n; if (!txDo(st.from, st.to, n)) return; closeAll(); render(); if (Grimoire.live()) Grimoire.refresh(); toast(T(`${n} point${n > 1 ? 's' : ''} : ${pclName(st.from)} → ${pclName(st.to)}`, `${n} point${n > 1 ? 's' : ''}: ${pclName(st.from)} → ${pclName(st.to)}`)); } });
  draw();
}
/* Changer de classe : le build de la classe quittée est rangé dans A.B, celui de la nouvelle est repris (ou vide) */
const PCL_BK = ['p', 'ct', 'pm', 'free', 'from'];
function pclSwitch(k) {
  const A = attrSt(); if (!PCL[k] || A.cls === k) return false; pclXpSync();
  A.B = A.B || {}; A.cx = A.cx || {};
  if (A.cls && PCL[A.cls]) { const o = {}; PCL_BK.forEach(f => { if (A[f] != null) o[f] = A[f]; }); try { o.eq = {...S.inv.equipped}; } catch (e) {} A.B[A.cls] = o; }
  else if (!Object.keys(A.cx).length) A.cx[k] = A.cxL || 0; /* première classe : toute l'XP déjà gagnée lui revient */
  const n = A.B[k] || {}; PCL_BK.forEach(f => { delete A[f]; }); A.p = n.p || {}; A.ct = n.ct || {}; A.pm = 'man'; if (n.free) A.free = n.free;
  if (n.eq) try { const I = S.inv; ['weapon', 'armor', 'ring'].forEach(sl => { const id = n.eq[sl], pool = sl === 'weapon' ? I.weapons : sl === 'armor' ? I.armors : I.rings; if (id && pool && pool[id]) I.equipped[sl] = id; }); } catch (e) {}
  delete A.B[k]; A.cls = k; if (A.cx[k] == null) A.cx[k] = 0; delete A.reborn; delete A.fresh; atD = {};
  saveHero(); RC = {}; DV++; return true;
}
/* Maîtrise (12.53.0) : points gagnés en combat avec la classe active (Donjon, raid) */
function pclWin(n) { try { if (!GAME()) return; const A = attrSt(), k = clsCur(); if (!k || !(n > 0)) return; A.mw = A.mw || {}; A.mw[k] = (+A.mw[k] || 0) + Math.round(n); saveLocal(); } catch (e) {} }
const attrSpent = () => Object.values(attrSt().p).reduce((a, v) => a + (+v || 0), 0);
const attrPl = k => +attrSt().p[k] || 0; // points placés
const attrV = k => { const A = attrSt(); return A.cls ? clsBase(A.cls)[k] + attrPl(k) : 0; }; // valeur totale
const attrEv = v => Math.min(v, 20) + Math.max(0, Math.min(v, 40) - 20) * .5 + Math.max(0, v - 40) * .25; // paliers
/* Phase 3.6 (12.31.0) : les attributs ne servent plus qu'au combat (plus de bonus d'XP ni de coffres) ; Discipline devient Agilité */
/* 12.131.0 : ce que les attributs donnent vraiment : Agilité → Esquive (dégâts subis réduits), Esprit → familier, Endurance → énergie de raid stockable à 20 et 40 points */
const attrB = {str: () => Math.min(5, Math.floor(attrEv(attrV('f')) / 8)) /* 12.256.0 : Force → points par carte comptée dans le Puits */, dodge: () => Math.min(.08, attrEv(attrV('d')) * .002), fam: () => Math.min(.25, attrEv(attrV('s')) * .01), hp: () => Math.min(.1, attrEv(attrV('e')) * .003), nrg: () => (attrV('e') >= 40 ? 2 : attrV('e') >= 20 ? 1 : 0)}; /* 12.157.0 : Endurance → vie max (les ennemis ne la suivent pas) */
/* Attributs, Charge et talents de classe → Donjon et raid (mêmes leviers que l'équipement ; lu par gearOf() d'arena-ui.js) */
function heroFx() {
  if (!GAME()) return null;
  const L = [{dodge: attrB.dodge(), fam: attrB.fam(), hp: attrB.hp()}];
  try { const ld = Gear.load(); if (ld && Gear.LOAD_NUM[ld.tier]) L.push(Gear.LOAD_NUM[ld.tier]); } catch (e) {}
  ctSelected().forEach(o => L.push(o[4] || {}));
  return RuneliftV2.addFx(...L);
}
/* 12.256.0 : le héros dans le Puits des Runes (lu par rf-ui.js au départ d'une descente ou d'une expédition ; bornes dans RF.newRun) :
   Endurance et bénédiction de la Garde → PV max, Force → points par carte comptée, Agilité → Esquive, éveil du familier et Esprit → PV rendus par la Parade */
function puitsHero() {
  if (!GAME()) return null;
  let garde = 0, ph = 0; try { garde = RuneliftV2.blessHas(S, 'garde') ? .1 : 0; } catch (e) {}
  let first = 0; try { const c = compOn() ? compOf() : null; if (c && c.sp && c.st >= 0) { ph = famPv(c.sp) + famPvSup(); first = RuneliftV2.fx(S).first ? 1 : 0; } } catch (e) {}
  let has = 0; try { has = compOn() && compOf().sp ? 1 : 0; } catch (e) {}
  /* talents de combat et titre de combat : leurs effets passent par Gear.puits (même conversion que leur texte) */
  let X = {ch: 0, def: 0, hp: 0, dodge: 0, fam: 0, ph: 0, gold: 0}; try { const L = [RuneliftV2.ctFx(ctCombat(), attrLvl())]; const ti = combatTitle(); if (ti && ti.fx) L.push(ti.fx); X = Gear.puits(RuneliftV2.addFx(...L)); } catch (e) {}
  const famUp = 1 + X.fam;
  return {hp: attrB.hp() + garde + ctB('hp') + X.hp, ch: attrB.str() + ctB('ch') + X.ch, dodge: attrB.dodge() + X.dodge, ph: has ? Math.round(ph * famUp) + ctB('ph') + X.ph : 0, def: ctB('def') + X.def, gold: ctB('gold') + X.gold, garde: garde > 0, first, pv: (trfCur() || {pv: 0}).pv};
}
/* Ce que fait un familier dans le Puits, en une phrase (Refuge, fiche du familier) : la Parade, et les PV qu'elle rend selon son stade (0 bébé à 3 doré) et l'Esprit du héros */
const famPv = sp => Math.round((2 + 2 * famForce(sp)) * (1 + attrB.fam()));
/* Familier en soutien (Refuge niv. 3, S.comp.sup) : la moitié de sa Parade s'ajoute à celle du familier actif */
function famSup() { try { const c = compSt(); return RuneliftV2.fx(S).sup && c.act && c.sup && c.sup !== c.act && c.own[c.sup] && COMP[c.sup] ? c.sup : ''; } catch (e) { return ''; } }
const famPvSup = () => { const k = famSup(); return k ? Math.round(famPv(k) * RuneliftV2.fx(S).sup) : 0; };
function famPuits(sp) {
  try { const act = compSt().act === sp, x = act ? famPvSup() : 0, n = famPv(sp) + x, first = act && RuneliftV2.fx(S).first;
    return T(`Parade : bloque une attaque par Profondeur et te rend ${n} PV${x ? `, dont ${x} grâce à ${compOfSp(famSup()).name}` : ''}.${first ? ' Le 1er coup de chaque descente est bloqué.' : ''}`, `Parry: blocks one attack per Depth and restores ${n} HP${x ? `, ${x} of them thanks to ${compOfSp(famSup()).name}` : ''}.${first ? ' The 1st hit of each run is blocked.' : ''}`); } catch (e) { return ''; }
}
/* Bonus de raid : talents de classe (raid, nrg, posture) et Endurance ; lus par r11After et r11Energy (guild.js) */
function heroRaid() { if (!GAME()) return {dmg: 0, nrg: 0, posture: 0}; return {dmg: ctB('raid'), nrg: ctB('nrg') + attrB.nrg(), posture: ctB('posture')}; }
function clsCur() { const A = attrSt(); return A.cls && PCL[A.cls] ? A.cls : ''; }
const attrLvl = () => { try { const k = clsCur(); return k ? pclLvl(k) : hunter().lvl; } catch (e) { return 0; } }; /* 12.53.0 : niveau de la classe active */
const clsCanEvo = () => false; /* 12.53.0 : les 10 classes sont au choix dès le début, plus d'évolution */
function attrAuto() { // placement automatique : retiré en 12.53.0 (le joueur place ses points)
  const A = attrSt(), k = clsCur(); if (true || !k || A.pm !== 'auto') return; let left = attrPts() - attrSpent(); if (left <= 0) return;
  const w = {f: 1, e: 1, d: 1, s: 1}, ps = pclParts(k); if (ps.length === 1) { w[ATTR_C[k]] = 4; w[ATTR_NB[ATTR_C[k]]] = 2; } else ps.forEach(c => { w[ATTR_C[c]] = 4; });
  const tw = ATTR_K.reduce((t, a) => t + w[a], 0);
  while (left-- > 0) { const tot = attrSpent() + 1, a = ATTR_K.slice().sort((x, y) => (w[y] / tw * tot - attrPl(y)) - (w[x] / tw * tot - attrPl(x)))[0]; A.p[a] = attrPl(a) + 1; }
  saveLocal(); RC = {};
}
/* Affinité des armes : chaque arme monte avec 1 ou 2 attributs (lettre = force du lien) */
const SCL = {S: 1, A: .85, B: .65, C: .45, D: .25, E: .1};
const WP_SC = {feu: {f: 'A', e: 'C'}, fou: {f: 'B', d: 'C'}, ter: {d: 'B', f: 'C'}, gla: {d: 'B', s: 'C'}, ven: {e: 'A', s: 'D'}, '': {f: 'C', s: 'C'}};
const WP_REQ = {E: 0, D: 0, C: 12, B: 16, A: 22, S: 28};
function wpInfo(w) {
  if (w && w.loot) return {el: w.el || '', sc: {}, main: 'f', req: 0, ok: true, base: w.bon, add: 0, fl: w.fl, bon: w.bon}; /* Phase 3 : arme de butin */
  let el = ''; try { el = exEl({name: w.name, sets: []}) || ''; } catch (e) {}
  const sc = WP_SC[el] || WP_SC[''], main = Object.keys(sc)[0], req = WP_REQ[w.rk] || 0, ok = !clsCur() || attrV(main) >= req;
  const base = EQ_BON[w.rk] || 0, add = ok ? Object.keys(sc).reduce((t, k) => t + SCL[sc[k]] * attrEv(attrV(k)) * .006, 0) : 0;
  const fl = fgLv(w.name), mul = fgMul(fl) * (1 + ctB('wp'));
  return {el, sc, main, req, ok, base, add, fl, bon: (ok ? base + add : base * .5) * mul};
}
function attrXp(h) { // XP des talents de classe pour une séance (depuis 12.31.0, les attributs ne donnent plus d'XP)
  if (!h || !clsCur()) return 0; const ws = h.exercises.flatMap(e => work(e.sets)), base = 100 + ws.length * 5;
  return Math.round(base * ctXp(h));
}
function attrFinish(h) { if (!h || !GAME()) return 0; const xp = attrXp(h); if (!xp) return 0; return giveXp('attr', h.id, xp, '') ? xp : 0; }
const CLS_FOR = {g: ['tu veux frapper fort et encaisser', 'you want to hit hard and take hits', 'plus de Force : tes armes lourdes frappent fort et tu portes une armure lourde', 'more Strength: your heavy weapons hit hard and you can wear heavy armor'], r: ['tu veux tenir longtemps et protéger ta guilde', 'you want to last long and protect your guild', 'plus d\'Endurance : plus de vie, et de l\'énergie de raid en plus à 20 et 40 points', 'more Endurance: more health, and extra raid energy at 20 and 40 points'], m: ['tu veux esquiver et frapper vite', 'you want to dodge and strike fast', 'plus d\'Agilité : les coups ennemis te font moins mal, et tes dagues et ton arc frappent fort', 'more Agility: enemy hits hurt you less, and your daggers and bow hit hard'], s: ['tu veux soigner et avoir un familier fort', 'you want to heal and have a strong familiar', 'plus d\'Esprit : un familier plus fort, et ton bâton frappe fort', 'more Spirit: a stronger familiar, and your staff hits hard']};
function clsChoose() { mirrorOn = false; // choix de la classe de départ
  const A = attrSt(), rec = ''; /* 12.53.0 : choix libre, plus de classe conseillée d'après les séances */
  const why = k => { const ps = pclParts(k), f = ps.map(c => T(CLS_FOR[c][0], CLS_FOR[c][1])).join(T(' et ', ' and ')), g = ps.map(c => T(CLS_FOR[c][2], CLS_FOR[c][3])).join(T(' ; ', '; ')); return `<span class="small" style="font-weight:500">${T('Pour toi si', 'For you if')} ${esc(f)}.</span><br><span class="small" style="color:var(--accent);font-weight:600">${esc(g.charAt(0).toUpperCase() + g.slice(1))}.</span>`; };
  const bars = k => { const o = clsBase(k); return ATTR_K.map(a => `<span class="ersb"><span class="small muted">${esc(T(ATTR[a][0], ATTR[a][1]))}</span><b>${o[a]}</b><i style="width:${o[a] / 14 * 100}%"></i></span>`).join(''); };
  const order = PCL_ALL; /* 12.53.0 : les 10 classes */
  modal(`<div class="row between"><h2 style="margin:0">${T('Choisis ta classe', 'Choose your class')}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>
    <p class="small" style="margin:6px 0 4px">${T('Choisis la classe qui te plaît : elle fixe tes attributs de départ et ta façon de combattre. Tes séances n\'y changent rien.', 'Pick the class you like: it sets your starting attributes and how you fight. Your workouts do not affect it.')}</p>
    <p class="small muted" style="margin:0 0 10px">${T('Chaque classe a son propre niveau, ses points et son équipement. Tu peux changer de classe quand tu veux : tu retrouves ta configuration en revenant.', 'Each class has its own level, points and gear. You can switch class any time: your build is waiting when you come back.')}${A.fresh ? ' ' + T('Tes points t\'ont été rendus.', 'Your points were refunded.') : ''}</p>
    <div class="menu">${order.map(k => `<button class="btn block ercl${k === rec ? ' erec' : ''}" data-act="at-cls" data-k="${k}">${k === rec ? `<span class="small" style="color:var(--accent);font-weight:800">${T('Conseillée d\'après tes séances', 'Suggested from your workouts')}</span>` : ''}<span class="row" style="gap:10px;align-items:center"><span style="flex:none">${pclImg(k, 48)}</span><span style="min-width:0;text-align:left"><b>${esc(pclName(k))}</b><br>${why(k)}</span></span><span class="erbars">${bars(k)}</span></button>`).join('')}</div>`, {id: 'clspick'});
}
function clsEvoOpen() {
  const k = clsCur(); if (!clsCanEvo()) return attrOpen(); const opts = PCL_HY.filter(h => h.includes(k));
  const plus = h => { const o2 = ATTR_C[h.replace(k, '')]; return T(`+4 ${ATTR[o2][0]}, +2 ${ATTR[ATTR_C[k]][0]}`, `+4 ${ATTR[o2][1]}, +2 ${ATTR[ATTR_C[k]][1]}`); };
  modal(`<div class="row between"><h2 style="margin:0">${T('Ta classe évolue', 'Your class evolves')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="small" style="margin:6px 0 10px">${T(`Niveau ${EVO_LV} atteint. Ton ${pclName(k)} peut devenir une classe avancée : tu gardes tout, et tu gagnes des attributs en plus. Choisis celle qui te ressemble.`, `Level ${EVO_LV} reached. Your ${pclName(k)} can become an advanced class: you keep everything and gain extra attributes. Pick the one that fits you.`)}</p>
    <div class="menu">${opts.map(h => { const o = h.replace(k, ''); return `<button class="btn block ercl" data-act="at-evo" data-k="${h}"><span class="row" style="gap:10px;align-items:center"><span style="flex:none">${pclImg(h, 52)}</span><span style="min-width:0;text-align:left"><b>${esc(pclName(h))}</b><br><span class="small" style="font-weight:500">${esc(pclDesc(h))}</span><br><span class="small" style="color:var(--accent);font-weight:600">${esc(plus(h))} · ${esc(T(CLS_FOR[o][2], CLS_FOR[o][3]))}</span></span></span></button>`; }).join('')}</div>
    <p class="small muted" style="margin:8px 0 0">${T('Tu peux aussi rester comme tu es et évoluer plus tard.', 'You can also stay as you are and evolve later.')}</p>`, {id: 'clsevo'});
}
