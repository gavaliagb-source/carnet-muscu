/* L'Expédition : les règles du jeu, sans aucune image. Le même fichier sert à la page et aux essais par calcul. */
const Expe = (() => {
  const CLES = ['suiron', 'follet', 'tictac', 'enclumot', 'renuit'];
  const DEPART = {po: 3, bo: 2, hor: 0, mar: 4, fi: 2, fl: 3};
  /* Les monstres. I = ses coups, dans l'ordre ; I2 = ses coups sous la moitié de sa vie (boss) */
  const c = n => ({t: 'coup', n}), b = n => ({t: 'bouclier', n}), x = (p, n) => ({t: 'bloque', p, n}), r = n => ({t: 'riposte', n}), s = n => ({t: 'soin', n}), a = (m, n) => ({t: 'armure', m, n}), g = (n, q) => ({t: 'charge', n, q});
  const MONSTRES = {
    ombrin: {nom: 'Ombrin', vie: 32, I: [c(5), b(8), c(6), r(5)]},
    rocailleux: {nom: 'Rocailleux', vie: 38, I: [b(9), c(5), a(1, 4), r(6)]},
    grognenuage: {nom: 'Grogne-Nuage', vie: 34, I: [x(1, 4), g(10, 14), x(0, 4), c(6)]},
    miragin: {nom: 'Miragin', vie: 34, I: [r(6), x(2, 4), s(10), c(6)]},
    lanternon: {nom: 'Lanternon', vie: 36, I: [s(9), c(6), x(0, 4), b(10)]},
    ferrail: {nom: 'Maître Ferrail', vie: 54, elite: 1, I: [a(1, 5), b(14), g(13, 18), r(8)]},
    nocturnal: {nom: 'Nocturnal', vie: 52, elite: 1, I: [x(1, 6), r(8), s(14), x(2, 6), g(13, 18)]},
    serpentine: {nom: 'Serpentine', vie: 78, boss: 1, I: [s(12), x(1, 5), c(8), r(8)], I2: [g(14, 20), s(14), x(0, 7), r(9)]},
    givrepeluche: {nom: 'Givrepeluche', vie: 84, boss: 1, I: [b(14), x(0, 6), a(1, 6), c(9)], I2: [x(2, 7), g(16, 22), b(16), r(10)]},
    barbebraise: {nom: 'Barbe-Braise', vie: 90, boss: 1, I: [c(8), a(1, 6), x(2, 6), g(14, 20)], I2: [r(10), b(16), c(11), g(18, 24), x(1, 8)]}
  };
  const REGIONS = [
    {id: 'bois', nom: 'Le Bois moussu', scene: 'n', f: 1.25, d: 1.2, boss: 'serpentine', petits: ['ombrin', 'rocailleux', 'lanternon', 'miragin'], elite: 'ferrail'},
    {id: 'glace', nom: 'Le Col des aurores', scene: 'g', f: 1.55, d: 1.3, boss: 'givrepeluche', petits: ['grognenuage', 'miragin', 'rocailleux', 'ombrin'], elite: 'nocturnal'},
    {id: 'forge', nom: 'La Forge oubliée', scene: 'f', f: 1.85, d: 1.45, boss: 'barbebraise', petits: ['rocailleux', 'lanternon', 'grognenuage', 'ombrin'], elite: 'ferrail'}
  ];
  /* Reliques : chacune change la façon de ranger ses familiers. im = image de rune déjà dans l'appli */
  const RELIQUES = {
    carquois: {nom: 'Carquois patient', im: 'panda10a', txt: 'Renuit tire une étoile de plus pour chaque familier passé avant lui.'},
    pointes: {nom: 'Pointes vertes', im: 'panthere10b', txt: 'Si Renuit joue juste après Suiron, chaque étoile ajoute 1 poison.'},
    premiere: {nom: 'Première gorgée', im: 'panthere1a', txt: 'Suiron en 1re place met 3 poison de plus.'},
    braise: {nom: 'Braise vive', im: 'renard5a', txt: "Quand Follet fait exploser le poison, la moitié reste."},
    meche: {nom: 'Mèche courte', im: 'renard10b', txt: 'Follet en 1re place étourdit : le coup du monstre est annulé.'},
    finale: {nom: 'Marteau final', im: 'blaireau15', txt: 'Enclumot en dernière place frappe trois fois plus fort.'},
    eclats: {nom: 'Éclats de bouclier', im: 'blaireau10a', txt: "Briser un bouclier blesse le monstre d'autant."},
    vole: {nom: 'Temps volé', im: 'souris10b', txt: 'Quand Tictac arrête le temps, il frappe aussi : 8.'},
    sablier: {nom: 'Double ressort', im: 'souris1a', txt: 'Tictac en 1re place double aussi le 3e.'},
    sceau: {nom: 'Clé dorée', im: 'souris10a', txt: 'Le monstre ne peut plus bloquer la 2e place.'},
    ressort: {nom: 'Marteau à ressort', im: 'blaireau1b', txt: 'Après une place bloquée, le suivant joue deux fois.'},
    echo: {nom: 'Écho du loup', im: 'panda10b', txt: 'Le familier en 1re place rejoue à la toute fin.'},
    tisane: {nom: 'Tisane chaude', im: 'herisson1b', txt: 'Un tour sans rien perdre te rend 2 cœurs.'},
    poing: {nom: 'Gros bras', im: 'blaireau5b', txt: 'Sous 10 cœurs, tous tes coups font 2 de plus.'}
  };
  const FORCES = {
    po: {k: 'suiron', im: 'panthere15', nom: 'Fiole plus forte', txt: 'Suiron met 1 poison de plus.', f: u => u.po++},
    bo: {k: 'follet', im: 'renard1a', nom: 'Grosse mèche', txt: 'La bombe fait 1 de plus par poison.', f: u => u.bo++},
    mar: {k: 'enclumot', im: 'blaireau1a', nom: 'Enclume lourde', txt: 'Enclumot frappe 3 plus fort.', f: u => u.mar += 3},
    fi: {k: 'enclumot', im: 'rhino5a', nom: 'Fissure profonde', txt: "Après Enclumot, chaque coup fait 1 de plus.", f: u => u.fi++},
    fl: {k: 'renuit', im: 'panda15', nom: 'Étoile de plus', txt: 'Renuit tire une étoile de plus.', f: u => u.fl++}
  };
  const neuf = region => ({region, me: 24, max: 24, or: 0, rel: [], u: {...DEPART}, etape: 0, degats: 0, tours: 0, suites: [], series: 0, charges: 3, route: []});
  function rencontre(run, qui) { const R = REGIONS[run.region], M = MONSTRES[qui], q = v => Math.round(v * R.d), monte = [1, 1, 1.08, 1.15, 1.25, 1.2, 1.2][run.etape] || 1, v = Math.round(M.vie * R.f * (M.boss ? 1 : monte));
    const ech = L => L && L.map(i => ({...i, n: i.n ? q(i.n) : i.n, ...(i.q ? {q: Math.round(i.q * R.f)} : {})}));
    return {qui, nom: M.nom, boss: M.boss, elite: M.elite, max: v, hp: v, sh: 0, po: 0, t: 0, colere: 0, I: ech(M.I), I2: ech(M.I2)}; }
  const coup = m => { const L = m.colere && m.I2 ? m.I2 : m.I; return L[m.t % L.length]; };
  /* Un tour complet. Rend l'état d'après et tout ce qu'il faut montrer, dans l'ordre. */
  function tour(run, m, ord) {
    const u = run.u, rel = k => run.rel.includes(k), it = coup(m), s = {hp: m.hp, sh: m.sh, po: m.po, me: run.me}, L = [], fin = ord.length - 1, bl = it.t === 'bloque' && !(it.p === 1 && rel('sceau')) ? it.p : -1, rage = rel('poing') && run.me < 10 ? 2 : 0;
    let fi = 0, dbl = 0, dbl3 = 0, cut = 0, der = 0, fait = 0, avant = null;
    const un = (k, i, e) => {
      const h = n => { n = Math.max(0, n + fi + rage - (it.t === 'armure' ? it.m : 0)); const ab = Math.min(s.sh, n); s.sh -= ab; const v = n - ab; s.hp -= v; der += v; fait += v; e.coups.push(v); e.tot += v; e.abs += ab; };
      if (k === 'suiron') { const p = u.po + (i === 0 && rel('premiere') ? 3 : 0); s.po += p; e.po += p; }
      if (k === 'follet') { e.boum = s.po; h(3 + s.po * u.bo); s.po = rel('braise') ? Math.floor(s.po / 2) : 0; if (i === 0 && rel('meche') && !m.mef) { cut = 1; e.stop = 1; } }
      if (k === 'tictac') { if (i === fin) { if (m.mef) e.rate = 1; else { cut = 1; e.stop = 1; } if (rel('vole')) h(8); } else { dbl = 1; e.dbl = 1; if (i === 0 && rel('sablier')) dbl3 = 1; } }
      if (k === 'enclumot') { const b0 = s.sh; s.sh = 0; if (b0) { e.brise = b0; if (rel('eclats')) h(b0); } h(u.mar * (i === fin && rel('finale') ? 3 : 1)); fi = u.fi; e.fissure = 1; }
      if (k === 'renuit') { const n = u.fl + (rel('carquois') ? i : 0); for (let j = 0; j < n; j++) { h(2); if (rel('pointes') && avant === 'suiron') { s.po++; e.po++; } } }
      e.apres = {hp: s.hp, sh: s.sh, po: s.po}; };
    const faire = (k, i, e2) => { const e = {k, i, coups: [], tot: 0, abs: 0, po: 0, ...e2}; der = 0; un(k, i, e); L.push(e); };
    ord.forEach((k, i) => { if (s.hp <= 0) return; if (i === bl) { L.push({k, i, bloque: 1, coups: [], tot: 0, apres: {hp: s.hp, sh: s.sh, po: s.po}}); dbl = rel('ressort') ? 1 : 0; avant = null; der = 0; return; }
      const R = dbl || (i === 2 && dbl3) ? 2 : 1; dbl = 0; for (let q = 0; q < R && s.hp > 0; q++) faire(k, i, {bis: q}); avant = k; });
    if (rel('echo') && s.hp > 0 && bl !== 0 && ord[0] !== 'tictac') { const d = der; faire(ord[0], 0, {echo: 1}); der = d; }
    const Z = {it, cut, perd: 0, poison: 0, soin: 0, rompu: 0, riposte: 0, rend: 0};
    if (it.t === 'riposte' && der > 0 && s.hp > 0) { Z.riposte = 1; if (!cut) Z.perd = it.n; }
    if (s.hp > 0 && s.po) { Z.poison = s.po; s.hp -= s.po; fait += s.po; s.po--; }
    if (s.hp > 0) {
      if (it.t === 'charge') { if (fait >= it.q) Z.rompu = 1; else if (!cut) Z.perd = it.n; }
      if (['coup', 'bloque', 'armure'].includes(it.t) && !cut) Z.perd = it.n;
      if (it.t === 'bouclier' && !cut) { Z.bouclier = it.n; s.sh += it.n; }
      if (it.t === 'soin' && !cut && !Z.poison) { Z.soin = Math.min(it.n, m.max - s.hp); s.hp += Z.soin; } }
    s.me -= Z.perd; if (!Z.perd && rel('tisane') && s.me < run.max) { Z.rend = Math.min(2, run.max - s.me); s.me += Z.rend; }
    return {s, L, Z, fait};
  }
  function applique(run, m, r, ord) { Object.assign(m, {hp: r.s.hp, sh: r.s.sh, po: r.s.po}); m.t++; m.mef = r.Z.cut && !m.mef ? 1 : 0; run.me = r.s.me; run.degats += r.fait; run.tours++; const q = ord.join(); if (!run.suites.includes(q)) run.suites.push(q); if (m.boss && !m.colere && m.hp > 0 && m.hp <= m.max / 2) { m.colere = 1; m.t = 0; return true; } return false; }
  /* La carte : six étapes, jamais plus de deux chemins. Chaque chemin coûte l'autre. */
  const CARTE = [['combat'], ['combat', 'coffre'], ['combat', 'elite'], ['camp', 'marchand'], ['combat', 'elite'], ['boss']];
  const OR = {combat: 12, elite: 22, boss: 40};
  const monstre = (run, type) => { const R = REGIONS[run.region]; return type === 'boss' ? R.boss : type === 'elite' ? (run.etape > 3 ? (R.elite === 'ferrail' ? 'nocturnal' : 'ferrail') : R.elite) : R.petits[[0, 1, 2, 3, 3, 3][run.etape] % 4]; };
  const melange = (L, h = Math.random) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(h() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const reliquesLibres = run => Object.keys(RELIQUES).filter(k => !run.rel.includes(k));
  /* Trois récompenses : deux forces et une relique */
  const butin = (run, type) => { const L = type === 'elite' || type === 'coffre' ? melange(reliquesLibres(run)).slice(0, type === 'elite' ? 3 : 2).map(k => ({r: k})) : [...melange(Object.keys(FORCES)).slice(0, 2).map(k => ({f: k})), ...melange(reliquesLibres(run)).slice(0, 1).map(k => ({r: k}))]; if (L.length < 2) L.push(...melange(Object.keys(FORCES)).slice(0, 2).map(k => ({f: k}))); return L; };
  const prend = (run, x) => x.r ? run.rel.push(x.r) : FORCES[x.f].f(run.u);
  const ordres = n => { const O = [], f = p => { if (p.length === n) return O.push(p); CLES.forEach(k => p.includes(k) || f([...p, k])); }; f([]); return O; };
  return {CLES, MONSTRES, REGIONS, RELIQUES, FORCES, CARTE, OR, neuf, rencontre, coup, tour, applique, monstre, melange, reliquesLibres, butin, prend, ordres};
})();
if (typeof module !== 'undefined') module.exports = Expe;
