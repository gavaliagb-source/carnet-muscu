/* Runelift Phase 6 (12.47.0) : le Grimoire de l'Arbre du héros.
   Un livre en 3 pages (Attributs, Classe, Combat) : illustrations assets/grimoire/page_*.webp (9:16), nœuds posés en % (M ci-dessous),
   jetons d'état node_locked / node_open / node_on, signets (ribbon.webp). Changement de page façon liseuse : la page suit le doigt.
   Aucune règle ici : les boutons du tiroir appellent les actions existantes (at-u, at-d, at-ok, at-man, at-pm, tree-reset, ct-pick, ct2),
   et attrRe() (index.html) rafraîchit le grimoire au lieu de rouvrir l'ancienne fenêtre. Ce fichier utilise les outils de index.html au moment
   de l'affichage seulement (T, ic, esc, modal, S, attrSt, attrV…). */
const Grimoire = (() => {
  const PAGES = ['attr', 'class', 'combat'];
  const NAME = {attr: ['Attributs', 'Attributes'], class: ['Classe', 'Class'], combat: ['Combat', 'Combat']};
  const IMG = p => `assets/grimoire/page_${p}.webp`;
  const TOK = st => `assets/grimoire/node_${st}.webp`;
  /* Positions mesurées sur les illustrations (x, y en % de la page) */
  const M = {
    attr: {x: {f: 22.5, e: 39.8, d: 60.6, s: 77.5}, tip: 15, n20: 50, n40: 31.6},
    class: {x: [18.7, 36.6, 63.3, 81.1], yOut: [80.2, 66.5, 52.7, 38.9, 24.8], yIn: [81.5, 68, 54.6, 41.1, 27.6], ult: [49.3, 13.5]},
    combat: {x: [21.3, 40.4, 59.5, 78.6], y: [[76.2, 59.9, 44.3, 29.3, 13.7], [82, 66.8, 51.6, 35.8, 20.2], [76.3, 60.5, 44.5, 29.5, 13.6], [82, 66.9, 51.6, 36.1, 20.2]]}
  };
  const RIB = {attr: 'none', class: 'hue-rotate(38deg) saturate(1.3) brightness(1.15)', combat: 'hue-rotate(200deg) saturate(.9)'};
  let pg = 0, sel = null;
  const curPg = () => PAGES[pg];
  const live = () => typeof cur === 'function' && cur().v === 'grim' && !document.getElementById('attr');

  /* Aperçu des points en cours de placement, comme attrOpen() */
  function withPreview(fn) {
    const A = attrSt(), P0 = {...A.p}; Object.keys(atD).forEach(k => { A.p[k] = (+A.p[k] || 0) + atD[k]; }); RC = {};
    try { return fn(A); } finally { A.p = P0; RC = {}; }
  }
  const node = (x, y, w, st, key, label, extra = '', cls = '') => `<button class="grn ${st}${cls}" style="left:${x}%;top:${y}%;width:${w}%" data-act="grm-node" data-k="${key}" aria-label="${esc(label)}"><img src="${TOK(st === 'alt' ? 'open' : st)}" alt="" draggable="false">${extra}<span class="grl">${esc(label)}</span></button>`;

  /* ---------- Pages ---------- */
  function pageAttr() {
    return withPreview(A => {
      const left = attrPts() - attrSpent(), auto = A.pm === 'auto';
      const nodes = ATTR_K.map(k => { const v = attrV(k), x = M.attr.x[k], c = TR_C[k];
        const st = !A.cls ? 'locked' : (!auto && left > 0) ? 'open' : 'on';
        return `<i class="grnotch${v >= 20 ? ' lit' : ''}" style="left:${x}%;top:${M.attr.n20}%;--c:${c}"></i><i class="grnotch${v >= 40 ? ' lit' : ''}" style="left:${x}%;top:${M.attr.n40}%;--c:${c}"></i>`
          + node(x, M.attr.tip, 13, st, 'a:' + k, T(ATTR[k][0], ATTR[k][1]), `<b class="grv${atD[k] ? ' pend' : ''}" style="--c:${c}">${v}</b>`); }).join('');
      return nodes;
    });
  }
  function pageClass() {
    const cl = clsCur(), P = ctPick(cl), lv = attrLvl(); let h = '';
    CT_LV.forEach((L, i) => {
      const on = lv >= L, o = ctOpts(cl, i), pos = [null, null, null, null];
      o.forEach((t, j) => { let c = ATTR_K.indexOf(CT_COL[Object.keys(t[4])[0]] || 'f'); while (pos[c] != null) c = (c + 1) % 4; pos[c] = j; });
      pos.forEach((j, c) => { if (j == null) { h += `<i class="grhide" style="left:${M.class.x[c]}%;top:${(c === 0 || c === 3 ? M.class.yOut : M.class.yIn)[i]}%" aria-hidden="true"></i>`; return; } /* 12.137.0 : anneau sans talent effacé (tache de parchemin) */ const t = o[j], picked = P[i] === j, st = !on ? 'locked' : picked ? 'on' : P[i] != null ? 'alt' : 'open';
        h += node(M.class.x[c], (c === 0 || c === 3 ? M.class.yOut : M.class.yIn)[i], 14.5, st, `c:${i}:${j}`, T(t[0], t[1]), '', ` lv${i}`); });
    });
    const Pw = typeof POW === 'object' ? POW[cl] : null;
    if (Pw && powOk()) h += node(M.class.ult[0], M.class.ult[1], 21, powOk() ? 'on' : 'locked', 'u', T(Pw[1], Pw[2]), '', ' ult');
    else { const a = typeof pclArt === 'function' ? pclArt(cl) : ''; if (a) h += `<span class="grport" style="left:${M.class.ult[0]}%;top:${M.class.ult[1]}%" aria-hidden="true"><img src="hero/b/${a}.webp" alt="" draggable="false"></span>`; } /* 12.131.0 */
    return h;
  }
  function pageCombat() {
    const ct = ctCombat(), lv = attrLvl(), took = new Set(RuneliftV2.ctValid(ct, lv));
    return Object.values(RuneliftV2.CTREE).map((B, c) => B.nodes.map(([id, n], i) => {
      const sel = took.has(id), can = sel ? RuneliftV2.ctCanDel(ct, id) : !!ct[id] || RuneliftV2.ctCanAdd(ct, id, lv);
      return node(M.combat.x[c], M.combat.y[c][i], 14.5, sel ? 'on' : can ? 'open' : 'locked', 'k:' + id, T(...n), '', '');
    }).join('')).join('');
  }
  const PAGE_FN = {attr: pageAttr, class: pageClass, combat: pageCombat};
  function foot() {
    const p = curPg();
    if (p === 'attr') { const A = attrSt(), left = attrPts() - attrSpent() - atDT(), n = atDT();
      if (n) return `<div class="grfoot"><span>${T(`${n} point${n > 1 ? 's' : ''} en attente`, `${n} point${n > 1 ? 's' : ''} pending`)}</span><button class="btn sm" data-act="grm-cancel">${T('Annuler', 'Cancel')}</button><button class="btn sm primary" data-act="at-ok">${T('Graver', 'Engrave')}</button></div>`;
      return `<div class="grfoot"><span>${T(`Points à placer : ${Math.max(0, left)}`, `Points to place: ${Math.max(0, left)}`)}</span>${txCan() ? `<button class="btn sm" data-act="at-tx">${T('Transférer', 'Transfer')}</button>` : ''}</div>`; } /* 12.53.0 : points propres à la classe, transfert avec une Pierre d'âme */
    if (p === 'combat') return `<div class="grfoot"><span>${T(`Points de talent : ${ctLeft()}`, `Talent points: ${ctLeft()}`)}</span></div>`;
    return `<div class="grfoot"><span>${T(`Niveau ${attrLvl()} · un talent tous les 10 niveaux`, `Level ${attrLvl()} · a talent every 10 levels`)}</span></div>`;
  }
  function view() {
    css();
    const cl = clsCur(); if (!cl) return `<div class="card"><p>${T('Choisis d’abord ta classe.', 'Choose your class first.')}</p></div>`;
    const pages = PAGES.map((p, i) => `<div class="grpg${i === pg ? ' cur' : ''}" data-p="${i}"><img class="grbg" src="${IMG(p)}" alt="" draggable="false" decoding="async">${PAGE_FN[p]()}</div>`).join('');
    const ribs = PAGES.map((p, i) => `<button class="grrib${i === pg ? ' on' : ''}" style="left:${60 + i * 12}%;--f:${RIB[p]}" data-act="grm-pg" data-p="${i}" aria-label="${esc(T(...NAME[p]))}"><img src="assets/grimoire/ribbon.webp" alt="" draggable="false"><span>${esc(T(...NAME[p]))}</span></button>`).join('');
    requestAnimationFrame(bind);
    return `<div class="grw" data-noswipe><div class="grbook">${pages}${ribs}${foot()}</div></div>`;
  }
  const header = () => ''; /* 12.49.0 : plus de bouton vers la vue en liste */
  const title = () => `${T('Grimoire', 'Grimoire')} · ${T(...NAME[curPg()])}`;

  /* 12.192.0 : ce que donne un attribut, en vrais chiffres, avant → après les points en attente. Appelé dans withPreview ; mêmes calculs que le Donjon. */
  const AW = {f: ['armes lourdes, épée et bouclier', 'heavy weapons, sword and shield'], e: ['lance, épée et bouclier', 'spear, sword and shield'], d: ['dagues, arc et lance', 'daggers, bow and spear'], s: ['bâton', 'staff']};
  function fxVals(a) {
    const V = RuneliftV2, e = eqCur(), wt = e && e.item ? e.item.t : '', ld = Gear.load();
    return {dodge: attrB.dodge() * 100, fam: attrB.fam() * 100, hp: attrB.hp() * 100, nrg: attrB.nrg(), cap: ld.cap, w: ld.w, tier: Gear.loadName(ld), arm: ArenaEngine.weaponMul(RogueUI._sheet()) * 100, mine: (V.WSCALE[wt] || []).includes(a), name: e ? e.name : ''};
  }
  function fxAt(a, d) { const A = attrSt(), p = +A.p[a] || 0; A.p[a] = p + d; RC = {}; try { return fxVals(a); } finally { A.p[a] = p; RC = {}; } }
  function fxLines(a) {
    const d = atD[a] || 0, n = fxAt(a, 0), o = d ? fxAt(a, -d) : n, pc = (v, s) => (v > 0 ? s : '') + dec1(v) + (isEN() ? '%' : ' %'), L = [];
    const add = (name, b, c, sub) => L.push([name, b, c, sub || '']);
    if (a === 'd') add(T('Dégâts que tu reçois', 'Damage you take'), pc(o.dodge, '−'), pc(n.dodge, '−'), T('Au Donjon et au raid', 'In the Dungeon and the raid'));
    if (a === 's') add(T('Force de ton familier', 'Your familiar’s strength'), pc(o.fam, '+'), pc(n.fam, '+'), T('Ses dés et ses points de vie', 'Its dice and health'));
    if (a === 'e') add(T('Ta vie', 'Your health'), pc(o.hp, '+'), pc(n.hp, '+'), T('Au Donjon et au raid', 'In the Dungeon and the raid'));
    if (a === 'e' || a === 'f') add(T('Poids que tu peux porter', 'Weight you can carry'), String(o.cap), String(n.cap), T(`Ton équipement pèse ${n.w} : ${n.tier}`, `Your gear weighs ${n.w}: ${n.tier}`));
    if (n.mine) { let k = 0; for (let i = 1; i <= 30 && !k; i++) if (fxAt(a, i).arm > n.arm + .01) k = i;
      add(T('Dégâts de ton arme', 'Your weapon’s damage'), pc(o.arm, '+'), pc(n.arm, '+'), n.name + (k > 1 ? T(` · monte encore dans ${k} points`, ` · goes up again in ${k} points`) : k ? T(' · monte au prochain point', ' · goes up with the next point') : T(' · au maximum', ' · at the maximum'))); }
    else add(T('Dégâts de ton arme', 'Your weapon’s damage'), '', T('Aucun effet', 'No effect'), T(`Cet attribut aide seulement : ${AW[a][0]}`, `This attribute only helps: ${AW[a][1]}`));
    if (a === 'e') add(T('Énergie de raid en réserve', 'Stored raid energy'), '+' + o.nrg, '+' + n.nrg, n.nrg >= 2 ? T('Au maximum', 'At the maximum') : n.nrg ? T('+2 à 40 points', '+2 at 40 points') : T('+1 à 20 points, +2 à 40 points', '+1 at 20 points, +2 at 40 points'));
    return L;
  }
  const fxHtml = a => `<div class="grfx">${fxLines(a).map(([n, b, c, sub]) => `<div class="${!b ? 'off' : b !== c ? 'up' : ''}"><span>${esc(n)}<small>${esc(sub)}</small></span><b>${b && b !== c ? `<i>${esc(b)}</i> → ` : ''}${esc(c)}</b></div>`).join('')}</div>`;

  /* ---------- Tiroir d'un nœud ---------- */
  function drawerHtml(k) {
    const [t, a, b] = k.split(':'), cl = clsCur(), lv = attrLvl();
    const top = (name, sub) => `<div class="grdh"><div><h2>${esc(name)}</h2>${sub ? `<small>${sub}</small>` : ''}</div><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>`;
    if (t === 'a') return withPreview(A => {
      const v = attrV(a), at = ATTR[a], left = attrPts() - attrSpent(), /* 12.192.0 : l'aperçu contient déjà les points en attente */ cap = v >= 40 ? T('Palier 40 atteint : chaque point de plus donne 4 fois moins.', 'Tier 40 reached: each extra point gives 4 times less.') : v >= 20 ? T('Palier 20 atteint : chaque point donne moitié moins. À 40 points, encore moitié moins.', 'Tier 20 reached: each point gives half as much. At 40 points, half again.') : T('Prochain palier : 20 points. Après, chaque point donne moitié moins.', 'Next tier: 20 points. After that, each point gives half as much.');
      const ctl = !A.pm ? `<p class="small">${T('Comment veux-tu placer tes points ?', 'How do you want to place your points?')}</p><div class="row" style="gap:8px"><button class="btn sm primary" style="flex:1" data-act="at-pm" data-v="man">${T('Moi-même', 'Myself')}</button><button class="btn sm" style="flex:1" data-act="at-pm" data-v="auto">${T('Automatique', 'Automatic')}</button></div>`
        : A.pm === 'auto' ? `<p class="small">${T('Tes points se placent tout seuls selon ta classe.', 'Your points are placed for you based on your class.')}</p><button class="btn sm block" data-act="at-man">${T('Je les place moi-même', 'I’ll place them myself')}</button>`
        : `<div class="grctl"><button class="btn" data-act="at-d" data-k="${a}" ${atD[a] > 0 ? '' : 'disabled'} aria-label="${T('Retirer un point', 'Remove a point')}">${ic('minus', 18)}</button><b>${atD[a] ? `<i>${v - atD[a]}</i> → ${v}` : v}</b><button class="btn" data-act="at-u" data-k="${a}" ${left > 0 ? '' : 'disabled'} aria-label="${T('Ajouter un point', 'Add a point')}">${ic('plus', 18)}</button></div>
          <p class="small muted" style="text-align:center;margin:4px 0 0">${T(`Points à placer : ${Math.max(0, left)}`, `Points to place: ${Math.max(0, left)}`)}</p><div class="row" style="gap:8px;margin-top:8px"><button class="btn sm" style="flex:1" data-act="grm-cancel" ${atDT() ? '' : 'disabled'}>${T('Annuler', 'Cancel')}</button><button class="btn sm primary" style="flex:1" data-act="at-ok" ${atDT() ? '' : 'disabled'}>${T('Graver', 'Engrave')}${atDT() ? ` (+${atDT()})` : ''}</button></div>`; /* 12.248.0 : toujours là (grisés sans point en attente) : la fenêtre ne change plus de hauteur au 1er +, donc le + reste sous le doigt */
      return top(T(at[0], at[1]), '') + `${ctl}${fxHtml(a)}<p class="small muted grcap">${esc(cap)}</p>${attrSpent() - atDT() > 0 && A.pm !== 'auto' ? `<button class="btn sm ghost block" style="margin-top:10px" data-act="tree-reset" ${atDT() ? 'disabled' : ''}>${esc(treeResetTxt(A))}</button>` : ''}`;
    });
    if (t === 'c') { const i = +a, j = +b, o = ctOpts(cl, i)[j], P = ctPick(cl), on = lv >= CT_LV[i]; if (!o) return '';
      return top(T(o[0], o[1]), T(`Talent du niveau ${CT_LV[i]}`, `Level ${CT_LV[i]} talent`)) + `<p>${esc(T(o[2], o[3]))}</p>`
        + (!on ? `<p class="small muted">${T(`Se débloque au niveau ${CT_LV[i]}.`, `Unlocks at level ${CT_LV[i]}.`)}</p>` : `<button class="btn block${P[i] === j ? '' : ' primary'}" data-act="ct-pick" data-i="${i}" data-j="${j}">${P[i] === j ? T('Retirer ce talent', 'Remove this talent') : P[i] != null ? T('Choisir celui-ci à la place', 'Choose this one instead') : T('Choisir ce talent', 'Choose this talent')}</button>`); }
    if (t === 'u') return top(T('Pouvoir ultime', 'Ultimate power'), '') + treePower(cl);
    if (t === 'k') { const N = Object.values(RuneliftV2.CTREE).flatMap(B => B.nodes.map(n => ({b: B, n}))).find(x => x.n[0] === a); if (!N) return '';
      const ct = ctCombat(), took = RuneliftV2.ctValid(ct, lv).includes(a), can = took ? RuneliftV2.ctCanDel(ct, a) : !!ct[a] || RuneliftV2.ctCanAdd(ct, a, lv);
      return top(T(...N.n[1]), esc(T(...N.b.n))) + `<p>${esc(Gear.fxText(N.n[2]).join(' · '))}</p><p class="small muted">${T(`Points de talent : ${ctLeft()} · un talent demande celui d’en dessous.`, `Talent points: ${ctLeft()} · a talent needs the one below it.`)}</p>`
        + (can ? `<button class="btn block${took ? '' : ' primary'}" data-act="ct2" data-id="${a}">${took ? T('Rendre ce talent (gratuit)', 'Refund this talent (free)') : T('Prendre ce talent', 'Take this talent')}</button>` : `<p class="small muted">${took ? T('Rends d’abord le talent au-dessus.', 'Refund the talent above first.') : T('Pas encore disponible.', 'Not available yet.')}</p>`); }
    return '';
  }
  function drawer(k) { sel = k; const h = drawerHtml(k); if (!h) return; const ex = document.getElementById('grst'); if (ex) { ex.innerHTML = h; try { iconize(ex); } catch (e) {} return; } const m = modal(h, {id: 'grst', onclose: () => { sel = null; }}); if (m && m.firstChild) m.firstChild.classList.add('grsheet'); }
  function refresh() { if (!live()) return; render(); if (sel && document.getElementById('grst')) drawer(sel); }

  /* ---------- Feuilleter (12.48.1) : page qui se plie en diagonale façon liseuse ----------
     Géométrie : coin tenu C (bas ou haut à droite), point du doigt P ; le pli = médiatrice de [CP].
     La page tournée garde la partie côté P (clip-path), le rabat = la partie côté C réfléchie sur le pli (matrix CSS, donc vue de dos),
     la page suivante est dessous en entier (aucune translation : pas de bande vide), une ombre longe le pli sur la page révélée. */
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  let drag = null, swallow = false, anim = 0;
  const pagesEl = () => [...document.querySelectorAll('#app .grpg')];
  const clipHalf = (poly, f) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa <= 0) out.push(a); if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; };
  const poly = pts => pts.length < 3 ? 'polygon(0 0,0 0,0 0)' : `polygon(${pts.map(q => `${q[0].toFixed(1)}px ${q[1].toFixed(1)}px`).join(',')})`;
  function rig(book, mover, under, pageKey) {
    const W = book.clientWidth, H = book.clientHeight;
    under.classList.add('under'); mover.classList.add('mv');
    const shade = document.createElement('i'); shade.className = 'grshade';
    const flap = document.createElement('div'); flap.className = 'grflap'; flap.innerHTML = `<div class="grfin"><img src="${IMG(pageKey)}" alt="" draggable="false"><i class="grfback"></i><i class="grfhl"></i></div>`;
    book.appendChild(shade); book.appendChild(flap);
    return {W, H, mover, under, shade, flap, fin: flap.firstChild, hl: flap.querySelector('.grfhl')};
  }
  function paint(r, p, cy, lift) {
    const {W, H} = r; p = Math.max(0, Math.min(1, p));
    if (p < .002) { r.mover.style.clipPath = ''; r.flap.style.display = 'none'; r.shade.style.display = 'none'; return; }
    r.flap.style.display = ''; r.shade.style.display = '';
    const C = [W, cy], P = [W - 2 * W * p, cy + lift * 4 * p * (1 - p)];
    let nx = C[0] - P[0], ny = C[1] - P[1]; const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    const M = [(C[0] + P[0]) / 2, (C[1] + P[1]) / 2], side = q => (q[0] - M[0]) * nx + (q[1] - M[1]) * ny, rect = [[0, 0], [W, 0], [W, H], [0, H]];
    const flat = clipHalf(rect, side), fold = clipHalf(rect, q => -side(q));
    r.mover.style.clipPath = poly(flat);
    /* rabat : réflexion sur le pli */
    const k = M[0] * nx + M[1] * ny;
    r.flap.style.transform = `matrix(${1 - 2 * nx * nx},${-2 * nx * ny},${-2 * nx * ny},${1 - 2 * ny * ny},${2 * k * nx},${2 * k * ny})`;
    r.fin.style.clipPath = poly(fold);
    /* dégradés le long du pli (même repère que la page) */
    const ang = Math.atan2(nx, -ny) * 180 / Math.PI, GL = Math.abs(W * nx) + Math.abs(H * ny), s0 = (M[0] - W / 2) * nx + (M[1] - H / 2) * ny + GL / 2;
    const g = (stops) => `linear-gradient(${ang.toFixed(1)}deg,${stops.map(([c, d]) => `${c} ${(s0 + d).toFixed(1)}px`).join(',')})`;
    const depth = Math.min(1, p * 2.2);
    r.shade.style.clipPath = poly(fold); r.shade.style.background = g([['rgba(15,8,0,' + (.55 * depth).toFixed(2) + ')', 0], ['rgba(15,8,0,' + (.22 * depth).toFixed(2) + ')', 18], ['rgba(15,8,0,0)', 70]]);
    r.hl.style.background = g([['rgba(40,25,5,.35)', 0], ['rgba(255,248,230,.45)', 10], ['rgba(255,248,230,.08)', 46], ['rgba(40,25,5,.18)', Math.max(60, GL)]]);
  }
  function unrig(r) { if (!r) return; r.mover.style.clipPath = ''; r.mover.classList.remove('mv'); r.under.classList.remove('under'); r.shade.remove(); r.flap.remove(); }
  function finish(to) {
    pg = to; try { const tt = document.getElementById('title'); if (tt) tt.textContent = title(); } catch (e) {}
    render();
  }
  /* anime p de a vers b, puis termine */
  function run(r, a, b, cy, lift, done) {
    cancelAnimationFrame(anim); const t0 = performance.now(), D = 260 + 220 * Math.abs(b - a);
    const step = now => { const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3); paint(r, a + (b - a) * e, cy, lift * (1 - e)); if (k < 1) anim = requestAnimationFrame(step); else done(); };
    anim = requestAnimationFrame(step);
  }
  function turn(to) {
    if (to === pg || to < 0 || to >= PAGES.length || drag) return;
    const book = document.querySelector('#app .grbook'), els = pagesEl(); if (!book || still()) { finish(to); return; }
    const fwd = to > pg, r = fwd ? rig(book, els[pg], els[to], PAGES[pg]) : rig(book, els[to], els[pg], PAGES[to]), cy = r.H;
    if (fwd) run(r, 0, 1, cy, -r.H * .25, () => { unrig(r); finish(to); });
    else { paint(r, 1, cy, 0); run(r, 1, 0, cy, -r.H * .25, () => { unrig(r); finish(to); }); }
  }
  function bind() {
    const book = document.querySelector('#app .grbook'); if (!book || book.dataset.b) return; book.dataset.b = 1;
    book.addEventListener('pointerdown', e => { if (e.button > 0 || anim && drag) return; const b = book.getBoundingClientRect(); drag = {x: e.clientX, y: e.clientY, by: b.top, t: performance.now(), on: false, id: e.pointerId}; swallow = false; }, {passive: true});
    book.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) { if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
        drag.on = true; swallow = true; try { book.setPointerCapture(e.pointerId); } catch (er) {}
        const els = pagesEl(); drag.fwd = dx < 0;
        const has = drag.fwd ? pg < PAGES.length - 1 : pg > 0;
        drag.r = !has ? null : drag.fwd ? rig(book, els[pg], els[pg + 1], PAGES[pg]) : rig(book, els[pg - 1], els[pg], PAGES[pg - 1]);
        drag.cy = (drag.y - drag.by) > book.clientHeight / 2 ? book.clientHeight : 0; }
      drag.dx = dx; if (!drag.r) return;
      const W = drag.r.W, fy = e.clientY - drag.by, lift = (fy - drag.cy) * .5;
      drag.p = drag.fwd ? Math.min(1, -dx / W * .9) : Math.max(0, 1 - dx / W * .9); drag.lift = lift;
      if (!drag.raf) drag.raf = requestAnimationFrame(() => { if (!drag) return; drag.raf = 0; paint(drag.r, drag.p, drag.cy, drag.lift); });
    }, {passive: true});
    const end = e => {
      if (!drag || (e && e.pointerId !== drag.id)) return; const d = drag; drag = null; if (!d.on || !d.r) return; cancelAnimationFrame(d.raf);
      const v = d.dx / Math.max(1, performance.now() - d.t), turnIt = Math.abs(d.dx) > d.r.W * .28 || Math.abs(v) > .5;
      const p = d.p || (d.fwd ? 0 : 1);
      if (d.fwd) run(d.r, p, turnIt ? 1 : 0, d.cy, d.lift || 0, () => { unrig(d.r); if (turnIt) finish(pg + 1); });
      else run(d.r, p, turnIt ? 0 : 1, d.cy, d.lift || 0, () => { unrig(d.r); if (turnIt) finish(pg - 1); });
    };
    book.addEventListener('pointerup', end); book.addEventListener('pointercancel', end);
    book.addEventListener('click', e => { if (swallow) { e.stopPropagation(); e.preventDefault(); swallow = false; } }, true);
  }

  function open(p) { if (p != null) pg = Math.max(0, PAGES.indexOf(p)); if (typeof clsCur === 'function' && !clsCur()) { attrOpen(false, true); return; } closeAll(); sel = null; if (cur().v === 'grim') { render(); return; } go('grim'); try { const tt = document.getElementById('title'); if (tt) tt.textContent = title(); } catch (e) {} }
  function act(a, b) {
    if (a === 'grm-node') drawer(b.dataset.k);
    else if (a === 'grm-pg') turn(+b.dataset.p);
    else if (a === 'grm-cancel') { atD = {}; refresh(); }
    else if (a === 'grm-list') { closeAll(); attrOpen(false, true); }
  }

  let done = false;
  function css() {
    if (done) return; done = true;
    const st = document.createElement('style');
    st.textContent = `.grw{position:relative;margin:-16px -16px 0;height:calc(100vh - var(--hdh,56px) - var(--navh,72px));height:calc(100dvh - var(--hdh,56px) - var(--navh,72px));min-height:420px;overflow:hidden;background:radial-gradient(ellipse at 50% 40%,#2b1f14,#0d0906 75%);touch-action:pan-y}
html:has(.grw) body,#app:has(.grw){padding-bottom:0!important;margin-bottom:0!important}
.grbook{position:absolute;inset:0;margin:auto;aspect-ratio:9/16;height:100%;max-width:100%;max-height:calc(100vw * 16 / 9);overflow:hidden;touch-action:none}
.grpg{position:absolute;inset:0;visibility:hidden;background:#e9dcc0}
.grpg.cur{visibility:visible;z-index:2}.grpg.under{visibility:visible;z-index:1}.grpg.mv{visibility:visible;z-index:3}
.grshade{position:absolute;inset:0;z-index:2;pointer-events:none}
.grflap{position:absolute;left:0;top:0;width:100%;height:100%;z-index:4;pointer-events:none;transform-origin:0 0;filter:drop-shadow(-6px 4px 8px rgba(20,10,0,.45))}
.grfin{position:absolute;inset:0;overflow:hidden}.grfin img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.grfback{position:absolute;inset:0;background:rgba(236,224,198,.84)}.grfhl{position:absolute;inset:0}
.grbg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;user-select:none;-webkit-user-drag:none}
.grn{position:absolute;transform:translate(-50%,-50%);aspect-ratio:1;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;z-index:2}
.grn img{width:100%;height:100%;display:block;filter:drop-shadow(0 2px 3px #0007)}
.grhide{position:absolute;transform:translate(-50%,-50%);width:17.5%;aspect-ratio:1;border-radius:50%;pointer-events:none;z-index:1;background:radial-gradient(circle,#dfc79cc8 0 52%,#dfc79c99 62%,#dfc79c40 70%,transparent 76%);-webkit-backdrop-filter:blur(9px);backdrop-filter:blur(9px);-webkit-mask:radial-gradient(circle,#000 62%,transparent 74%);mask:radial-gradient(circle,#000 62%,transparent 74%)}
.grport{position:absolute;transform:translate(-50%,-50%);width:15.5%;aspect-ratio:1;border-radius:50%;overflow:hidden;z-index:1;pointer-events:none}.grport img{width:100%;height:100%;object-fit:cover;object-position:50% 15%;display:block;filter:sepia(.25)}
.grn.open img{filter:drop-shadow(0 0 6px #f5c86a) drop-shadow(0 2px 3px #0007);animation:grBreath 2.8s ease-in-out infinite}
.grn.alt img{opacity:.55;filter:grayscale(.4) drop-shadow(0 2px 3px #0007)}
.grn.locked img{opacity:.92}
.grn:active img{transform:scale(.94)}
.grl{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:3px;width:max-content;max-width:170%;text-align:center;font:600 9.5px/1.15 Georgia,'Times New Roman',serif;color:#3a2410;background:#f3e6c8f0;border:1px solid #8a6a3c66;border-radius:6px;padding:1px 4px;box-shadow:0 1px 2px #0003;pointer-events:none;z-index:3}
.grn.locked .grl{color:#6b5a44}
.grn.ult .grl{font-size:11px}
.grv{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 17px Georgia,serif;color:#fff3da;text-shadow:0 0 6px var(--c),0 1px 2px #000;pointer-events:none}.grv small{font-size:10px;margin-left:1px;color:#ffe08a}
.grnotch{position:absolute;width:3.2%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;background:#5b4630;opacity:.35}
.grnotch.lit{opacity:1;background:radial-gradient(circle,#fff2c4,var(--c) 55%,transparent 72%);box-shadow:0 0 10px var(--c)}
.grrib{position:absolute;top:-1%;width:7%;padding:0;border:0;background:none;z-index:6;transform:translateY(-38%);transition:transform .25s;cursor:pointer}
.grrib img{width:100%;display:block;filter:var(--f) drop-shadow(0 3px 3px #0008)}
.grrib.on{transform:translateY(-12%)}
.grrib span{position:absolute;left:50%;bottom:16%;transform:translateX(-50%) rotate(-90deg);transform-origin:center;white-space:nowrap;font:700 8.5px Georgia,serif;color:#fbe9c8;letter-spacing:.4px;text-shadow:0 1px 2px #000;pointer-events:none}
.grfoot{position:absolute;left:50%;bottom:1.2%;transform:translateX(-50%);z-index:6;display:flex;align-items:center;gap:6px;padding:5px 6px 5px 12px;border-radius:999px;background:#2a1d12e6;border:1px solid #c9a86a66;color:#f3e2c2;font:600 12px Georgia,serif;white-space:nowrap;box-shadow:0 2px 10px #0009}
.grfoot .btn{padding:5px 10px;font-size:12px;min-height:0;margin:0}
.grsheet{background:linear-gradient(180deg,#2a2118,#17120d)!important;border-top:1px solid #c9a86a55;color:#f1e2c2}
.grsheet .grdh{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}.grsheet h2{margin:0;font-family:Georgia,'Times New Roman',serif;color:#f1e2c2}.grsheet .grdh small{color:#c9b28a}
.grsheet p{color:#e6d6b8}
.grctl{display:flex;align-items:center;justify-content:center;gap:18px;margin-top:6px}.grctl b{font:700 28px Georgia,serif;min-width:128px;text-align:center}.grctl i{font-style:normal;opacity:.55}.grv.pend{color:#ffe08a!important}
.grfx{margin-top:12px;border:1px solid #c9a86a40;border-radius:12px;overflow:hidden}.grfx>div{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 12px}.grfx>div+div{border-top:1px solid #c9a86a26}.grfx span{min-width:0;color:#f1e2c2;font-size:15px;line-height:1.3}.grfx small{display:block;color:#c9b28a;font-size:12.5px}.grfx b{flex:none;max-width:48%;text-align:right;font-size:16px;color:#f1e2c2;white-space:nowrap}.grfx b i{font-style:normal;font-weight:500;opacity:.6}.grfx .up b{color:#9be28a}.grfx .off b{color:#c9b28a;font-weight:500;font-size:14px}.grsheet .grcap{margin:10px 0 0}
@keyframes grBreath{0%,100%{filter:drop-shadow(0 0 3px #f5c86a) drop-shadow(0 2px 3px #0007)}50%{filter:drop-shadow(0 0 9px #f5c86a) drop-shadow(0 2px 3px #0007)}}
@media (prefers-reduced-motion:reduce){.grn.open img{animation:none}.grrib{transition:none}}`;
    document.head.appendChild(st);
  }
  return {view, open, act, header, title, refresh, live, M, PAGES};
})();
