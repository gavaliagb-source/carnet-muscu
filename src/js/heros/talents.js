/* ---------- Arbre de talents de classe : 5 paliers (niveaux 10, 20, 30, 40, 50), 1 choix sur 2 par palier, modifiable quand tu veux ---------- */
const CT_LV = [10, 20, 30, 40, 50];
/* 12.256.0 : les talents écrits pour les dés (Épées, Boucliers, Soins, Poison, Relance, bonus d'arme) prennent un effet du Puits des Runes, lu par puitsHero :
   dmg, wp, poison → ch (+1 point par carte comptée) ; parry → def (coups de l'ennemi −3 %) ; heal → ph (la Parade rend 2 PV de plus) ; roll1 → gold (+1 Or par combat gagné).
   Les autres (PV max, Or de fin de run, familier, raid, énergie, Posture) gardent leur texte et leur effet. */
const CT_PUITS = {dmg: [{ch: 1}, '+1 point par carte comptée dans le Puits.', '+1 chip per scored card in the Well.'], wp: [{ch: 1}, '+1 point par carte comptée dans le Puits.', '+1 chip per scored card in the Well.'], poison: [{ch: 1}, '+1 point par carte comptée dans le Puits.', '+1 chip per scored card in the Well.'],
  parry: [{def: .03}, 'Les coups de l’ennemi te font 3 % de dégâts en moins.', 'Enemy hits deal 3% less damage to you.'], heal: [{ph: 2}, 'Ta Parade te rend 2 PV de plus.', 'Your Parry restores 2 more HP.'], roll1: [{gold: 1}, '+1 Or à chaque combat gagné dans le Puits.', '+1 Gold for each fight won in the Well.']};
const ctOpts = (k, i) => RaidTalents.choices(k, i).map(([id, fr, en, descFr, descEn, passive = {}]) => { const m = CT_PUITS[Object.keys(passive)[0]]; return m ? [fr, en, m[1], m[2], m[0], id] : [fr, en, descFr, descEn, passive, id]; });
const ctMig = () => { if (S.ctalV === 2) return; if (S.ctal) Object.keys(S.ctal).forEach(k => { if (Array.isArray(S.ctal[k])) S.ctal[k].unshift(null); }); S.ctalV = 2; }; // 9.149 : nouveau palier au niveau 10 en tête
const ctPick = k => { ctMig(); return ((S.ctal = S.ctal || {})[k] = S.ctal[k] || []); };
const ctHot = () => { ctMig(); const k = clsCur(); if (!k || !GAME()) return 0; const P = (S.ctal || {})[k] || [], lv = attrLvl(); return CT_LV.filter((L, i) => lv >= L && P[i] == null).length; };
const attrHot = () => { if (!GAME()) return false; const A = attrSt(); return !clsCur() || clsCanEvo() || !A.pm || (A.pm !== 'auto' && attrPts() - attrSpent() > 0) || ctLeft() > 0; };
const armHot = () => false; /* Phase 3.0 : plus d'arme de record à forger */
function ctSelected() {
  ctMig();
  const k = clsCur();
  if (!k || !GAME()) return [];
  const lv = attrLvl(), picks = (S.ctal || {})[k] || [];
  return CT_LV.flatMap((level, i) => {
    const pick = lv >= level ? ctOpts(k, i)[picks[i]] : null;
    return pick ? [pick] : [];
  });
}
const ctB = key => ctSelected().reduce((total, option) => total + (option[4][key] || 0), 0);
/* ---------- Phase 3.7 : talents de combat (1 point tous les 5 niveaux, S.attr.ct) et titre de combat ---------- */
const ctCombat = () => { const A = attrSt(); return A.ct = A.ct && typeof A.ct === 'object' ? A.ct : {}; };
const ctLeft = () => Math.max(0, RuneliftV2.ctPoints(attrLvl()) - RuneliftV2.ctValid(ctCombat(), attrLvl()).length);
/* Titre de combat : attribut dominant × type de l'arme portée (null sans classe ou sans arme) */
function combatTitle() {
  try { if (!clsCur()) return null; const e = eqCur(); if (!e || !e.item) return null;
    return RuneliftV2.titleOf({f: attrV('f'), e: attrV('e'), d: attrV('d'), s: attrV('s')}, e.item.t); } catch (e) { return null; }
}
function combatTitleBox() {
  const ti = combatTitle(); if (!ti) return `<p class="small muted" style="margin:8px 0 0">${T('Titre de combat : équipe une arme (et choisis ta classe) pour en recevoir un.', 'Combat title: equip a weapon (and choose your class) to get one.')}</p>`;
  return `<div class="ctttl">${ic('medal', 22)}<div><small>${T('Titre de combat', 'Combat title')} · ${esc(T(...ATTR[ti.a].slice(0, 2)))} × ${esc(T(...RuneliftV2.WTYPE[ti.t].g))}</small><b>${esc(T(...ti.n))}</b><small>${esc(Gear.fxText(ti.fx).join(' · '))}</small></div></div>`;
}
function ctTree() {
  const ct = ctCombat(), lv = attrLvl(), on = new Set(RuneliftV2.ctValid(ct, lv)), left = ctLeft();
  const cols = Object.entries(RuneliftV2.CTREE).map(([b, B]) => `<div class="ctcol" style="--c:${B.c}"><div class="cthd">${esc(T(...B.n))}</div>${B.nodes.map(([id, n, fx]) => {
    const sel = on.has(id), can = sel ? RuneliftV2.ctCanDel(ct, id) : !!ct[id] || RuneliftV2.ctCanAdd(ct, id, lv); /* pris mais sans point (niveau) : on peut le rendre */
    return `<button class="trnode${sel ? ' on' : can ? '' : ' lock'}" data-act="ct2" data-id="${id}" ${can ? '' : 'disabled'}><b>${esc(T(...n))}</b><small>${esc(Gear.fxText(fx).join(' · '))}</small></button>`; }).join('')}</div>`).join('');
  return `<p class="small" style="margin:8px 0 6px">${T(`Points de talent : <b>${left}</b> · 1 tous les 5 niveaux. Un talent demande celui du dessus. Touche un talent pris (le dernier de sa branche) pour le rendre : c'est gratuit.`, `Talent points: <b>${left}</b> · 1 every 5 levels. A talent needs the one above it. Tap a taken talent (the last of its branch) to refund it: it's free.`)}</p><div class="ctgrid">${cols}</div>${combatTitleBox()}`;
}
function ctXp(h) { return ctB('xp'); } /* bonus d'XP des talents de classe (12.53.0 : plus de bonus selon le type de séance) */
