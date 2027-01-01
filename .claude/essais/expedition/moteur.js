/* L'Expédition : les règles du jeu, sans aucune image. Le même fichier sert à la page et aux essais par calcul. */
const Expe = (() => {
  const CLES = ['suiron', 'follet', 'tictac', 'enclumot', 'renuit', 'givrelin', 'fournelot', 'tambourin', 'rouillard', 'racinier', 'miroitin', 'crochelet', 'taupelune', 'phalene', 'epavine'], BASE = CLES.slice(0, 5);
  const DEPART = {po: 3, bo: 2, hor: 0, mar: 4, fi: 2, fl: 3, gel: 3, pain: 2, tam: 3, mur: 4, rac: 3, mir: 3, vol: 7, pie: 16, pou: 2, cha: 16};
  /* Les monstres. I = ses coups, dans l'ordre ; I2 = ses coups sous la moitié de sa vie (boss) */
  const c = n => ({t: 'coup', n}), b = n => ({t: 'bouclier', n}), x = (p, n) => ({t: 'bloque', p, n}), r = n => ({t: 'riposte', n}), s = n => ({t: 'soin', n}), a = (m, n) => ({t: 'armure', m, n}), g = (n, q) => ({t: 'charge', n, q});
  const MONSTRES = {
    ombrin: {nom: 'Ombrin', en: 'Ombrin', vie: 32, I: [c(5), b(8), c(6), r(5)]},
    rocailleux: {nom: 'Rocailleux', en: 'Cragbelly', vie: 38, I: [b(9), c(5), a(1, 4), r(6)]},
    grognenuage: {nom: 'Grogne-Nuage', en: 'Grumblecloud', vie: 34, I: [x(1, 4), g(10, 14), x(0, 4), c(6)]},
    miragin: {nom: 'Miragin', en: 'Miragin', vie: 34, I: [r(6), x(2, 4), s(10), c(6)]},
    lanternon: {nom: 'Lanternon', en: 'Lanternfin', vie: 36, I: [s(9), c(6), x(0, 4), b(10)]},
    ferrail: {nom: 'Maître Ferrail', en: 'Master Ferrail', vie: 54, elite: 1, I: [a(1, 5), b(14), g(13, 18), r(8)]},
    nocturnal: {nom: 'Nocturnal', en: 'Nocturnal', vie: 52, elite: 1, I: [x(1, 6), r(8), s(14), x(2, 6), g(13, 18)]},
    serpentine: {nom: 'Serpentine', en: 'Serpentine', vie: 78, boss: 1, I: [s(12), x(1, 5), c(8), r(8)], I2: [g(14, 20), s(14), x(0, 7), r(9)]},
    givrepeluche: {nom: 'Givrepeluche', en: 'Frostfluff', vie: 84, boss: 1, I: [b(14), x(0, 6), a(1, 6), c(9)], I2: [x(2, 7), g(16, 22), b(16), r(10)]},
    barbebraise: {nom: 'Barbe-Braise', en: 'Emberbeard', vie: 90, boss: 1, I: [c(8), a(1, 6), x(2, 6), g(14, 20)], I2: [r(10), b(16), c(11), g(18, 24), x(1, 8)]}
  };
  const REGIONS = [
    {id: 'bois', nom: 'Le Bois moussu', en: 'The Mossy Woods', scene: 'n', f: 1.25, d: 1.2, boss: 'serpentine', petits: ['ombrin', 'rocailleux', 'lanternon', 'miragin'], elite: 'ferrail'},
    {id: 'glace', nom: 'Le Col des aurores', en: 'Aurora Pass', scene: 'g', f: 1.55, d: 1.3, boss: 'givrepeluche', petits: ['grognenuage', 'miragin', 'rocailleux', 'ombrin'], elite: 'nocturnal'},
    {id: 'forge', nom: 'La Forge oubliée', en: 'The Forgotten Forge', scene: 'f', f: 1.85, d: 1.45, boss: 'barbebraise', petits: ['rocailleux', 'lanternon', 'grognenuage', 'ombrin'], elite: 'ferrail'}
  ];
  /* Reliques : chacune change la façon de ranger ses familiers. im = image de rune déjà dans l'appli */
  const RELIQUES = {
    carquois: {nom: 'Carquois patient', im: 'panda10a', txt: 'Renuit tire une étoile de plus pour chaque familier passé avant lui.', en: ['Patient quiver', 'Renuit shoots one more star for each pet before him.'], k: 'renuit'},
    pointes: {nom: 'Pointes vertes', im: 'panthere10b', txt: 'Si Renuit joue juste après Suiron, chaque étoile ajoute 1 poison.', en: ['Green tips', 'If Renuit acts right after Suiron, each star adds 1 poison.'], k: 'renuit'},
    premiere: {nom: 'Première gorgée', im: 'panthere1a', txt: 'Suiron en 1re place met 3 poison de plus.', en: ['First sip', 'Suiron in 1st spot adds 3 more poison.'], k: 'suiron'},
    braise: {nom: 'Braise vive', im: 'renard5a', txt: "Quand Follet fait exploser le poison, la moitié reste.", en: ['Live ember', 'When Follet blows up the poison, half of it stays.'], k: 'follet'},
    meche: {nom: 'Mèche courte', im: 'renard10b', txt: 'Follet en 1re place étourdit : le coup du monstre est annulé.', en: ['Short fuse', 'Follet in 1st spot stuns: the monster\'s move is cancelled.'], k: 'follet'},
    finale: {nom: 'Marteau final', im: 'blaireau15', txt: 'Enclumot en dernière place frappe trois fois plus fort.', en: ['Final hammer', 'Enclumot in the last spot hits three times as hard.'], k: 'enclumot'},
    eclats: {nom: 'Éclats de bouclier', im: 'blaireau10a', txt: "Briser un bouclier blesse le monstre d'autant.", en: ['Shield shards', 'Breaking a shield hurts the monster just as much.'], k: 'enclumot'},
    vole: {nom: 'Temps volé', im: 'souris10b', txt: 'Quand Tictac arrête le temps, il frappe aussi : 8.', en: ['Stolen time', 'When Tictac stops time, she also hits for 8.'], k: 'tictac'},
    sablier: {nom: 'Double ressort', im: 'souris1a', txt: 'Tictac en 1re place double aussi le 3e.', en: ['Double spring', 'Tictac in 1st spot also doubles the 3rd.'], k: 'tictac'},
    sceau: {nom: 'Clé dorée', im: 'souris10a', txt: 'Le monstre ne peut plus bloquer la 2e place.', en: ['Golden key', 'The monster can no longer block the 2nd spot.']},
    ressort: {nom: 'Marteau à ressort', im: 'blaireau1b', txt: 'Après une place bloquée, le suivant joue deux fois.', en: ['Spring hammer', 'After a blocked spot, the next pet acts twice.']},
    echo: {nom: 'Écho du loup', im: 'panda10b', txt: 'Le familier en 1re place rejoue à la toute fin.', en: ['Wolf\'s echo', 'The pet in 1st spot acts again at the very end.']},
    tisane: {nom: 'Tisane chaude', im: 'herisson1b', txt: 'Un tour sans rien perdre te rend 2 cœurs.', en: ['Warm tea', 'A turn without losing anything gives back 2 hearts.']},
    poing: {nom: 'Gros bras', im: 'blaireau5b', txt: 'Sous 10 cœurs, tous tes coups font 2 de plus.', en: ['Strong arm', 'Under 10 hearts, all your hits deal 2 more.']},
    milieu: {nom: 'Cœur du groupe', im: 'ourson5b', txt: 'Le familier en 2e place fait 2 de plus par coup.', en: ['Heart of the pack', 'The pet in 2nd spot deals 2 more per hit.']},
    elan: {nom: 'Dernier élan', im: 'panda5a', txt: 'Le familier en dernière place fait 3 de plus par coup.', en: ['Final push', 'The pet in the last spot deals 3 more per hit.']},
    grandfroid: {nom: 'Grand froid', im: 'phoque15', k: 'givrelin', txt: 'Givrelin en 1re place gèle deux fois plus.', en: ['Deep freeze', 'Givrelin in 1st spot freezes twice as much.']},
    terreau: {nom: 'Terreau riche', im: 'ours5b', k: 'racinier', txt: 'Racinier pousse deux fois plus vite.', en: ['Rich soil', 'Racinier grows twice as fast.']},
    epines: {nom: 'Coquille à pointes', im: 'lion5a', k: 'rouillard', txt: 'Rouillard renvoie au monstre tout ce qu\'il bloque.', en: ['Spiked shell', 'Rouillard sends back everything he blocks.']},
    bourse: {nom: 'Bourse pleine', im: 'raton5a', k: 'crochelet', txt: 'Crochelet frappe 1 plus fort pour chaque 8 or.', en: ['Full purse', 'Crochelet hits 1 harder for every 8 gold.']},
    patience: {nom: 'Piège patient', im: 'taupe15', k: 'taupelune', txt: 'Un piège qui n\'a pas sauté reste pour le tour suivant.', en: ['Patient trap', 'A trap that did not go off stays for the next turn.']},
    reflet: {nom: 'Double reflet', im: 'paon1b', k: 'miroitin', txt: 'Miroitin en dernière place copie deux fois.', en: ['Double mirror', 'Miroitin in the last spot copies twice.']}
  };
  const FORCES = {
    po: {k: 'suiron', im: 'panthere15', nom: 'Fiole plus forte', txt: 'Suiron met 1 poison de plus.', en: ['Stronger flask', 'Suiron adds 1 more poison.'], f: u => u.po++},
    bo: {k: 'follet', im: 'renard1a', nom: 'Grosse mèche', txt: 'La bombe fait 1 de plus par poison.', en: ['Big fuse', 'The bomb deals 1 more per poison.'], f: u => u.bo++},
    mar: {k: 'enclumot', im: 'blaireau1a', nom: 'Enclume lourde', txt: 'Enclumot frappe 3 plus fort.', en: ['Heavy anvil', 'Enclumot hits 3 harder.'], f: u => u.mar += 3},
    fi: {k: 'enclumot', im: 'rhino5a', nom: 'Fissure profonde', txt: "Après Enclumot, chaque coup fait 1 de plus.", en: ['Deep crack', 'After Enclumot, each hit deals 1 more.'], f: u => u.fi++},
    fl: {k: 'renuit', im: 'panda15', nom: 'Étoile de plus', txt: 'Renuit tire une étoile de plus.', en: ['One more star', 'Renuit shoots one more star.'], f: u => u.fl++},
    gel: {k: 'givrelin', im: 'phoque10a', nom: 'Neige dure', txt: 'Givrelin gèle 2 de plus.', en: ['Hard snow', 'Givrelin freezes 2 more.'], f: u => u.gel += 2},
    pain: {k: 'fournelot', im: 'ourson1b', nom: 'Double fournée', txt: 'Fournelot rend 1 cœur de plus.', en: ['Double batch', 'Fournelot gives back 1 more heart.'], f: u => u.pain++},
    tam: {k: 'tambourin', im: 'lapin10b', nom: 'Peau neuve', txt: 'Tambourin fait 1 de plus par place.', en: ['New drumhead', 'Tambourin deals 1 more per spot.'], f: u => u.tam++},
    mur: {k: 'rouillard', im: 'carpe10b', nom: 'Coquille épaisse', txt: 'Rouillard bloque 2 de plus.', en: ['Thick shell', 'Rouillard blocks 2 more.'], f: u => u.mur += 2},
    rac: {k: 'racinier', im: 'ours1b', nom: 'Vieille souche', txt: 'Racinier commence 2 plus fort.', en: ['Old stump', 'Racinier starts 2 stronger.'], f: u => u.rac += 2},
    mir: {k: 'miroitin', im: 'paon10a', nom: 'Miroir poli', txt: 'Miroitin frappe aussi 3 plus fort.', en: ['Polished mirror', 'Miroitin also hits 3 harder.'], f: u => u.mir += 3},
    vol: {k: 'crochelet', im: 'raton1a', nom: 'Doigts agiles', txt: 'Crochelet frappe 2 plus fort.', en: ['Quick fingers', 'Crochelet hits 2 harder.'], f: u => u.vol += 2},
    pie: {k: 'taupelune', im: 'taupe10b', nom: 'Gros piège', txt: 'Le piège fait 5 de plus.', en: ['Big trap', 'The trap deals 5 more.'], f: u => u.pie += 5},
    pou: {k: 'phalene', im: 'pegase10a', nom: 'Poudre fine', txt: 'Les voisins de Phalène font 1 de plus par coup.', en: ['Fine dust', "Phalène\'s neighbors deal 1 more per hit."], f: u => u.pou++},
    cha: {k: 'epavine', im: 'lion15', nom: 'Grosse poudre', txt: 'Le boulet d\'Épavine fait 4 de plus.', en: ['Big powder', 'Épavine\'s cannonball deals 4 more.'], f: u => u.cha += 4}
  };
  const neuf = (region, eq = BASE, niv = 1) => ({region, eq: [...eq], niv, me: 24, max: 24, or: 0, rel: [], u: {...DEPART}, etape: 0, degats: 0, tours: 0, suites: [], series: 0, charges: 3, route: []});
  function rencontre(run, qui) { const R = REGIONS[run.region], M = MONSTRES[qui], ni = 1 + .1 * ((run.niv || 1) - 1), q = v => Math.round(v * R.d * ni), monte = [1, 1, 1.08, 1.15, 1.25, 1.2, 1.2][run.etape] || 1, v = Math.round(M.vie * R.f * ni * (M.boss ? 1 : monte));
    const ech = L => L && L.map(i => ({...i, n: i.n ? q(i.n) : i.n, ...(i.q ? {q: Math.round(i.q * R.f * ni)} : {})}));
    return {qui, nom: M.nom, en: M.en, gr: 0, las: -9, pi: 0, boss: M.boss, elite: M.elite, max: v, hp: v, sh: 0, po: 0, t: 0, colere: 0, I: ech(M.I), I2: ech(M.I2)}; }
  const coup = m => { const L = m.colere && m.I2 ? m.I2 : m.I; return L[m.t % L.length]; };
  /* Un tour complet. Rend l'état d'après et tout ce qu'il faut montrer, dans l'ordre. */
  function tour(run, m, ord) {
    const u = run.u, rel = k => run.rel.includes(k), it = coup(m), s = {hp: m.hp, sh: m.sh, po: m.po, me: run.me}, L = [], fin = ord.length - 1, bl = it.t === 'bloque' && !(it.p === 1 && rel('sceau')) ? it.p : -1, bonus = ord.map((_, i) => (ord[i - 1] === 'phalene' && i - 1 !== bl ? u.pou : 0) + (ord[i + 1] === 'phalene' && i + 1 !== bl ? u.pou : 0) + (i === 1 && rel('milieu') ? 2 : 0) + (i === ord.length - 1 && rel('elan') ? 3 : 0)), rage = rel('poing') && run.me < 10 ? 2 : 0;
    let fi = 0, dbl = 0, dbl3 = 0, cut = 0, der = 0, fait = 0, avant = null, gel = 0, mur = 0, pi = m.pi || 0, gr = m.gr || 0, or = 0, soigne = 0;
    const un = (k, i, e) => {
      const h = n => { n = Math.max(0, n + fi + rage + bonus[i] - (it.t === 'armure' ? it.m : 0)); const ab = Math.min(s.sh, n); s.sh -= ab; const v = n - ab; s.hp -= v; der += v; fait += v; e.coups.push(v); e.tot += v; e.abs += ab; };
      if (k === 'suiron') { const p = u.po + (i === 0 && rel('premiere') ? 3 : 0); s.po += p; e.po += p; }
      if (k === 'follet') { e.boum = s.po; h(5 + s.po * u.bo); s.po = rel('braise') ? Math.floor(s.po / 2) : 0; if (i === 0 && rel('meche') && !m.mef) { cut = 1; e.stop = 1; } }
      if (k === 'tictac') { if (i === fin) { if (m.mef) e.rate = 1; else { cut = 1; e.stop = 1; } if (rel('vole')) h(8); } else { dbl = 1; e.dbl = 1; if (i === 0 && rel('sablier')) dbl3 = 1; } }
      if (k === 'enclumot') { const b0 = s.sh; s.sh = 0; if (b0) { e.brise = b0; if (rel('eclats')) h(b0); } h(u.mar * (i === fin && rel('finale') ? 3 : 1)); fi = u.fi; e.fissure = 1; }
      if (k === 'renuit') { const n = u.fl + (rel('carquois') ? i : 0); for (let j = 0; j < n; j++) { h(2); if (rel('pointes') && avant === 'suiron') { s.po++; e.po++; } } }
      if (k === 'givrelin') { const g = u.gel * (i === 0 && rel('grandfroid') ? 2 : 1); gel += g; e.gel = (e.gel || 0) + g; h(2); }
      if (k === 'fournelot') { const g = Math.min(u.pain, run.max - s.me); s.me += g; soigne += g; e.pain = (e.pain || 0) + g; h(3); }
      if (k === 'tambourin') { for (let j = 0; j <= i; j++) h(u.tam); }
      if (k === 'rouillard') { mur += u.mur; e.mur = (e.mur || 0) + u.mur; h(3); }
      if (k === 'racinier') { h(u.rac + gr); const g = rel('terreau') ? 4 : 2; gr += g; e.pousse = gr; }
      if (k === 'miroitin') { if (avant && avant !== 'miroitin') { e.copie = avant; for (let j = 0; j < (i === fin && rel('reflet') ? 2 : 1); j++) un(avant, i, e); if (u.mir > 3) h(u.mir - 3); } else h(u.mir); }
      if (k === 'crochelet') { h(u.vol + (rel('bourse') ? Math.floor(run.or / 8) : 0)); or += 2; e.or = (e.or || 0) + 2; }
      if (k === 'taupelune') { pi += u.pie; e.piege = pi; }
      if (k === 'phalene') { e.poudre = 1; h(2); }
      if (k === 'epavine') h(u.cha);
      e.apres = {hp: s.hp, sh: s.sh, po: s.po}; };
    const faire = (k, i, e2) => { const e = {k, i, coups: [], tot: 0, abs: 0, po: 0, ...e2}; der = 0; un(k, i, e); L.push(e); };
    ord.forEach((k, i) => { if (s.hp <= 0) return; if (i === bl) { L.push({k, i, bloque: 1, coups: [], tot: 0, apres: {hp: s.hp, sh: s.sh, po: s.po}}); dbl = rel('ressort') ? 1 : 0; avant = null; der = 0; return; }
      const R = dbl || (i === 2 && dbl3) ? 2 : 1; dbl = 0; for (let q = 0; q < R && s.hp > 0; q++) faire(k, i, {bis: q}); avant = k; });
    if (rel('echo') && s.hp > 0 && bl !== 0 && ord[0] !== 'tictac') { const d = der; faire(ord[0], 0, {echo: 1}); der = d; }
    const Z = {it, cut, or, soigne, perd: 0, poison: 0, soin: 0, rompu: 0, riposte: 0, rend: 0};
    if (it.t === 'riposte' && der > 0 && s.hp > 0) { Z.riposte = 1; if (!cut) Z.perd = it.n; }
    if (s.hp > 0 && s.po) { Z.poison = s.po; s.hp -= s.po; fait += s.po; s.po--; }
    if (s.hp > 0) {
      if (it.t === 'charge') { if (fait >= it.q) Z.rompu = 1; else if (!cut) Z.perd = it.n; }
      if (['coup', 'bloque', 'armure'].includes(it.t) && !cut) Z.perd = it.n;
      if (it.t === 'bouclier' && !cut) { Z.bouclier = it.n; s.sh += it.n; }
      if (it.t === 'soin' && !cut && !Z.poison) { Z.soin = Math.min(it.n, m.max - s.hp); s.hp += Z.soin; } }
    if (Z.perd) { const brut = Z.perd; Z.gel = Math.min(gel, brut); Z.mur = Math.min(mur, brut - Z.gel); Z.perd = brut - Z.gel - Z.mur; Z.brut = brut; if (Z.mur && rel('epines')) { Z.renvoi = Z.mur; s.hp -= Z.mur; fait += Z.mur; } if (pi) { Z.piege = pi; s.hp -= pi; fait += pi; pi = 0; } } else if (!rel('patience')) pi = 0;
    s.gr = gr; s.pi = pi; s.las = ord.includes('epavine') ? m.t : m.las; s.me -= Z.perd; if (!Z.perd && rel('tisane') && s.me < run.max) { Z.rend = Math.min(2, run.max - s.me); s.me += Z.rend; }
    return {s, L, Z, fait};
  }
  function applique(run, m, r, ord) { Object.assign(m, {hp: r.s.hp, sh: r.s.sh, po: r.s.po, gr: r.s.gr, pi: r.s.pi, las: r.s.las}); run.or += r.Z.or; m.t++; m.mef = r.Z.cut && !m.mef ? 1 : 0; run.me = r.s.me; run.degats += r.fait; run.tours++; const q = ord.join(); if (!run.suites.includes(q)) run.suites.push(q); if (m.boss && !m.colere && m.hp > 0 && m.hp <= m.max / 2) { m.colere = 1; m.t = 0; m.las = m.las >= 0 ? -1 : -9; return true; } return false; }
  /* La carte : six étapes, jamais plus de deux chemins. Chaque chemin coûte l'autre. */
  const CARTE = [['combat'], ['combat', 'coffre'], ['combat', 'elite'], ['camp', 'marchand'], ['combat', 'elite'], ['boss']];
  const OR = {combat: 12, elite: 22, boss: 40};
  const monstre = (run, type) => { const R = REGIONS[run.region]; return type === 'boss' ? R.boss : type === 'elite' ? (run.etape > 3 ? (R.elite === 'ferrail' ? 'nocturnal' : 'ferrail') : R.elite) : R.petits[[0, 1, 2, 3, 3, 3][run.etape] % 4]; };
  const melange = (L, h = Math.random) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(h() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const reliquesLibres = run => Object.keys(RELIQUES).filter(k => !run.rel.includes(k) && (!RELIQUES[k].k || run.eq.includes(RELIQUES[k].k)) && !(k === 'pointes' && !run.eq.includes('suiron')));
  const forces = run => Object.keys(FORCES).filter(k => run.eq.includes(FORCES[k].k));
  const repos = (m, k) => k === 'epavine' && m.las === m.t - 1;
  /* Trois récompenses : deux forces et une relique */
  const butin = (run, type) => { const L = type === 'elite' || type === 'coffre' ? melange(reliquesLibres(run)).slice(0, type === 'elite' ? 3 : 2).map(k => ({r: k})) : [...melange(forces(run)).slice(0, 2).map(k => ({f: k})), ...melange(reliquesLibres(run)).slice(0, 1).map(k => ({r: k}))]; if (L.length < 2) L.push(...melange(forces(run)).slice(0, 2).map(k => ({f: k}))); return L; };
  const prend = (run, x) => x.r ? run.rel.push(x.r) : FORCES[x.f].f(run.u);
  /* Défi du jour : le même combat pour tout le monde, tiré de la date. Une équipe trop faible est retirée au sort. */
  const hasard = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let x = Math.imul(h ^ h >>> 15, 1 | h); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; };
  const defi = jour => { for (let n = 0; ; n++) { const d = tirage(jour, n), c = JSON.parse(JSON.stringify(d)); if (n > 30 || gagnable(c.run, c.m)) return d; } };
  const gagnable = (run, m) => { for (let t = 0; t < 12 && m.hp > 0 && run.me > 0; t++) { let B = null; for (const o of ordres(3, run.eq.filter(k => !repos(m, k)))) { const r = tour(run, m, o), v = r.s.hp <= 0 ? 1e4 : r.s.me <= 0 ? -1e4 : r.s.me * 4 - r.s.hp - r.s.sh * .7 + r.s.po * 3 + r.s.gr * 2; if (!B || v > B.v) B = {v, o, r}; } applique(run, m, B.r, B.o); } return m.hp <= 0 && run.me > 2; };
  const tirage = (jour, n) => { const h = hasard(`expedition ${jour} ${n}`), forts = ['enclumot', 'renuit', 'tambourin', 'racinier', 'crochelet', 'epavine'], eq = [...melange(forts, h).slice(0, 2)]; eq.push(...melange(CLES.filter(k => !eq.includes(k)), h).slice(0, 3)); const run = neuf(Math.floor(h() * 3), melange(eq, h)); run.defi = jour; run.etape = 5; run.route = [0, 0, 0, 0, 0]; run.charges = 1; run.rel = melange(reliquesLibres(run), h).slice(0, 3); return {run, m: {...rencontre(run, REGIONS[run.region].boss), type: 'boss'}}; };
  const ordres = (n, C = BASE) => { const O = [], f = p => { if (p.length === n) return O.push(p); C.forEach(k => p.includes(k) || f([...p, k])); }; f([]); return O; };
  return {BASE, DEPART, forces, repos, CLES, MONSTRES, REGIONS, RELIQUES, FORCES, CARTE, OR, neuf, rencontre, coup, tour, applique, monstre, melange, reliquesLibres, butin, prend, defi, ordres};
})();
if (typeof module !== 'undefined') module.exports = Expe;
