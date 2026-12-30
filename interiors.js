/* Runelift 2.0, Phase 3.0b : l'intérieur des bâtiments du Village.
   Chaque bâtiment s'ouvre en vue plein écran (VIEWS.vint, cur().k = bâtiment) : en haut l'illustration intérieure avec ses postes cliquables
   (positions en %) ou, tant qu'il n'y a pas d'image, la vignette du bâtiment ; en dessous, les postes en tuiles. Un poste ouvre un panneau du bas
   (sections fournies par Village.station) ou une action (écran, boutique).
   Ajouter un poste = une ligne dans POSTS. Ajouter une image = une entrée dans ART (même forme que assets/village/interiors/manifest.json).
   Ce fichier utilise les outils de index.html (T, ic, modal, S…) et de village.js : il ne s'exécute qu'après leur chargement. */
const Interiors = (() => {
  const V2 = RuneliftV2;
  /* 4 états visuels : 0 = ruines ou chantier (niveau 0), 1 = niveaux 1-2, 2 = niveaux 3-4, 3 = niveau 5 */
  const stateOf = L => L <= 0 ? 0 : L <= 2 ? 1 : L <= 4 ? 2 : 3;
  const STATE_N = [['En ruines', 'In ruins'], ['Atelier modeste', 'Modest workshop'], ['Bien équipé', 'Well equipped'], ['Chef-d’œuvre', 'Masterpiece']];
  /* Illustrations intérieures (vide tant que le propriétaire n'a pas fourni les images) :
     ART[bâtiment] = {s: ['fichier état 0', 'état 1', 'état 2', 'état 3'], pos: {poste: [x %, y %]}} */
  const ART = {};
  /* Postes : [clé, icône Lucide, nom, rôle, niveau requis, action] ; action absente = panneau du bas avec Village.station(bâtiment, clé) */
  const POSTS = {
    house: [
      ['mirror', 'user', ['Miroir', 'Mirror'], ['Ton niveau, ta classe et ton apparence', 'Your level, class and look'], 0, () => { closeAll(); heroMirror(); }] /* 12.190.0 : classe et apparence tout de suite ; niveau et XP par la plaque du bas (mir-stat → vue ghero) */,
      ['journal', 'book', ['Grimoire du héros', 'Hero grimoire'], ['Tes attributs, tes talents de classe et de combat', 'Your attributes, class and combat talents'], 0, () => { closeAll(); Grimoire.open('attr'); }],
      ['gear', 'shield', ['Équipement', 'Gear'], ['Ce que tu portes, et tout ton sac', 'What you wear, and your whole bag'], 1],
      ['builds', 'package', ['Râtelier d’équipement', 'Build rack'], ['Enregistre un équipement complet et remets-le d’un seul toucher', 'Save and re-equip a build in one tap'], 1],
      ['storage', 'store', ['Coffre', 'Chest'], ['Tout ce que tu as : équipement, potions, Gemmes, matériaux. Vendre et détruire', 'Everything you own: gear, potions, Gems, materials. Sell and destroy'], 1],
      ['trophies', 'trophy', ['Mur des trophées', 'Trophy wall'], ['Trophées, médailles, bestiaire et collection (anneaux, auras…)', 'Trophies, medals, bestiary and collection (rings, auras…)'], 1, () => { closeAll(); go('trophies'); }],
      ['attic', 'home', ['Grenier', 'Attic'], ['La pièce cachée sous le toit', 'The hidden room under the roof'], 0, () => { closeAll(); go('vint', {k: 'attic'}); }], /* 12.125.0 : seulement une fois la trappe trouvée (atticFound) */
      ['cellar', 'down', ['Sous-sol', 'Cellar'], ['Des coffres pour agrandir ton Coffre', 'Chests to enlarge your Chest'], 2, () => { closeAll(); go('vint', {k: 'cellar'}); }] /* 12.138.0 */
    ],
    /* 12.138.0 : le sous-sol de la Maison : 4 coffres à acheter puis à monter (RuneliftV2.CELLAR), l'escalier pour remonter */
    cellar: [
      ['c1', 'package', ['Coffre 1', 'Chest 1'], ['+10 cases, puis +5 par niveau', '+10 slots, then +5 per level'], 0, () => celSheet(0)],
      ['c2', 'package', ['Coffre 2', 'Chest 2'], ['+10 cases, puis +5 par niveau', '+10 slots, then +5 per level'], 0, () => celSheet(1)],
      ['c3', 'package', ['Coffre 3', 'Chest 3'], ['+10 cases, puis +5 par niveau', '+10 slots, then +5 per level'], 0, () => celSheet(2)],
      ['c4', 'package', ['Coffre 4', 'Chest 4'], ['+10 cases, puis +5 par niveau', '+10 slots, then +5 per level'], 0, () => celSheet(3)],
      ['trap', 'up', ['Remonter', 'Go up'], ['Retour dans la Maison', 'Back to the house'], 0, () => { closeAll(); back(); }]
    ],
    /* 12.125.0 : le grenier secret (easter egg de la Maison) : le nid du Lutin des poussières, la trappe pour redescendre */
    attic: [
      ['nest', 'egg', ['Le nid', 'The nest'], ['Un nid de vieilles couvertures sous la lune', 'A nest of old blankets under the moon'], 0, () => atticNest()],
      ['trap', 'down', ['Redescendre', 'Go down'], ['Retour dans la Maison', 'Back to the house'], 0, () => { closeAll(); back(); }]
    ],
    forge: [
      ['upgrade', 'hammer', ['Enclume', 'Anvil'], ['Améliorer ton équipement de +1 à +10', 'Upgrade your gear from +1 to +10'], 1],
      ['craft', 'sparkles', ['Établi', 'Workbench'], ['Fabriquer une arme, une armure ou un anneau', 'Craft a weapon, armor or ring'], 1],
      ['shop', 'store', ['Étal du forgeron', 'Smith’s stall'], ['Les objets de la semaine', 'This week’s items'], 1],
      ['recycle', 'recycle', ['Fonderie', 'Smelter'], ['Recycler un objet contre des matériaux', 'Recycle an item for materials'], 2]
    ],
    alchemy: [
      ['recipes', 'flask', ['Alambic', 'Alembic'], ['Brasser et fusionner des potions, avec des herbes et du bois', 'Brew and fuse potions, with herbs and wood'], 1]
    ],
    runes: [
      ['shop', 'store', ['Vitrine', 'Display case'], ['Anneaux et Gemmes de la semaine', 'This week’s rings and Gems'], 1],
      ['sockets', 'gem', ['Établi de sertissage', 'Setting bench'], ['Sertir ou retirer les Gemmes de ton arme', 'Set or remove your weapon’s Gems'], 1],
      ['cut', 'diamond', ['Meule', 'Grinding wheel'], ['Tailler des Gemmes', 'Cut Gems'], 1],
      ['fuse', 'sparkles', ['Creuset', 'Crucible'], ['Fusionner 3 Gemmes identiques', 'Fuse 3 identical Gems'], 4]
    ],
    sanctuary: [
      ['stones', 'gem', ['Autel des âmes', 'Altar of souls'], ['Pierres d’âme : replacer tes points', 'Soul stones: respec your points'], 1],
      ['ritual', 'flame', ['Cercle rituel', 'Ritual circle'], ['Purifier ou maudire un objet', 'Purify or curse an item'], 1],
      ['blessings', 'sparkles', ['Bassin des bénédictions', 'Blessing pool'], ['Un bonus pour un ou deux jours', 'A bonus for a day or two'], 1]
    ],
    refuge: [
      ['familiars', 'paw', ['Enclos', 'Pen'], ['Tes familiers et le familier actif', 'Your familiars and the active one'], 1],
      ['ritual', 'sparkles', ['Autel d’éveil', 'Awakening altar'], ['Rituel pour faire évoluer ton familier', 'Ritual to evolve your familiar'], 1]
    ],
    /* 12.41.0 : la Guilde dans le Monument (5 postes, ouverts même avant de le construire) ; positions de l'illustration dans assets/village/interiors/manifest.json */
    monument: [
      ['altar', 'flame', ['Brasier du Boss', 'Boss brazier'], ['Raid de la semaine, Posture et relais', 'This week’s raid, Posture and relays'], 0],
      ['quests', 'clip', ['Tableau des quêtes', 'Quest board'], ['Quêtes du jour, de la semaine et du mois', 'Daily, weekly and monthly quests'], 0, () => { closeAll(); go('gquests'); }], /* 12.127.0 */
      ['war', 'users', ['Table de guerre', 'War table'], ['Membres, rôles et classements : ligue, saison, guildes', 'Members, roles and rankings: league, season, guilds'], 0],
      ['supply', 'package', ['Caisses et chariots', 'Crates and carts'], ['Ravitaillement et paliers du Monument', 'Supplies and Monument tiers'], 0],
      ['board', 'chat', ['Feu de camp', 'Campfire'], ['Le chat de la guilde', 'The guild chat'], 0, () => { closeAll(); if (S.guild && S.guild.id) go('gchat'); else { toast(T('Rejoins une guilde pour parler avec elle.', 'Join a guild to chat with it.')); station('monument', 'war'); } }],
      ['stele', 'book', ['Stèle gravée', 'Engraved stele'], ['Règles du raid, saison et gestion de la guilde', 'Raid rules, season and guild management'], 0]
    ],
    /* 25 déc. 2026 : les lieux autour du Village (LIEUX, src/js/village/lieux.js) : images, familier et fiche viennent de là */
    bois: [
      ['door', 'back', ['Village', 'Village'], ['Retour au Village', 'Back to the Village'], 0, () => { closeAll(); setRoot('village'); render(); }],
      ['trip', 'trees', ['Tas de bûches', 'Log pile'], ['Envoyer un familier chercher du butin ici', 'Send a familiar here to look for loot'], 0]
    ],
    carriere: [
      ['door', 'back', ['Village', 'Village'], ['Retour au Village', 'Back to the Village'], 0, () => { closeAll(); setRoot('village'); render(); }],
      ['trip', 'pickaxe', ['Wagonnet', 'Mine cart'], ['Envoyer un familier chercher du butin ici', 'Send a familiar here to look for loot'], 0],
      ['mine', 'compass', ['Entrer dans la mine', 'Enter the mine'], ['Ce qui reste sous la montagne', 'What is left under the mountain'], 0, () => { closeAll(); go('vint', {k: 'mine'}); }]
    ],
    mine: [
      ['door', 'back', ['Sortir', 'Exit'], ['Retour à la Carrière', 'Back to the Quarry'], 0, () => { closeAll(); back(); }],
      ['cristal', 'sparkles', ['Cristaux', 'Crystals'], ['Ils tintent quand on les touche', 'They ring when touched'], 0, () => { const z = document.querySelector('#app .inzone[data-k="cristal"]'); if (z) halo(z); try { haptic(12); sfx('orb'); } catch (e) {} }]
    ],
    pres: [
      ['door', 'back', ['Village', 'Village'], ['Retour au Village', 'Back to the Village'], 0, () => { closeAll(); setRoot('village'); render(); }],
      ['trip', 'leaf', ['Séchoir à herbes', 'Herb rack'], ['Envoyer un familier chercher du butin ici', 'Send a familiar here to look for loot'], 0]
    ],
    barnabe: [
      ['stall', 'store', ['Étal de Barnabé', 'Barnaby’s stall'], ['Potions, coffres et objets du sac', 'Potions, chests and bag items'], 0, () => { closeAll(); shopOpen(); }],
      ['rare', 'sparkles', ['Pièce rare', 'Rare find'], ['1 objet Rare ou mieux par semaine', '1 Rare or better item each week'], 0]
    ]
  };
  /* ---------- Ambiance vivante (12.45.0) : un seul <canvas> par scène, ~30 images/s, arrêté hors de la scène ou écran caché ----------
     fx (manifest) : {dust: nombre de poussières, shafts: [[x, y, r]] rayons de lumière où elles brillent plus, emit: [{t, x, y, w, r, c}]}
     t = snow (neige), leaf (feuilles mortes), smoke (fumée lente), steam (vapeur claire), ember (braises qui montent), spark (étincelles vives, par salves), mote (lucioles colorées) ; x, y, w en % ; r = débit par seconde ; c = couleur */
  const fxOk = () => { try { return !matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return true; } };
  const AMB = {raf: 0, cv: null};
  function puff(col, soft) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, col); r.addColorStop(soft ? .5 : .35, col.replace(/[\d.]+\)$/, (soft ? .25 : .5) + ')')); r.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; }
  function ambStart(fx) {
    cancelAnimationFrame(AMB.raf); AMB.raf = 0;
    const cv = document.querySelector('#app .infx'); if (!cv || !fx) return; AMB.cv = cv;
    const ctx = cv.getContext('2d'); let W = 0, H = 0;
    const size = () => { const r = cv.getBoundingClientRect(); W = cv.width = Math.max(1, Math.round(r.width)); H = cv.height = Math.max(1, Math.round(r.height)); };
    size();
    const SM = puff('rgba(190,180,165,.20)', 1), ST = puff('rgba(235,240,235,.28)', 1), EM = puff('rgba(255,170,70,.95)'), rnd = (a, b) => a + Math.random() * (b - a);
    const shafts = (fx.shafts || []).map(([x, y, r]) => [x / 100, y / 100, r / 100]);
    const dust = Array.from({length: Math.min(70, fx.dust || 30)}, () => ({x: Math.random(), y: Math.random(), vx: rnd(-.004, .004), vy: rnd(-.006, .002), s: rnd(.6, 1.8), p: Math.random() * 6.28}));
    const P = [], emit = (fx.emit || []).map(e => ({...e, acc: Math.random()}));
    const spawn = e => { const x = (e.x + rnd(-e.w / 2, e.w / 2)) / 100, y = e.y / 100;
      if (e.t === 'smoke' || e.t === 'steam') P.push({t: e.t, x, y, vx: rnd(-.004, .004), vy: e.t === 'steam' ? rnd(-.05, -.03) : rnd(-.03, -.018), s: rnd(.025, .045), g: e.t === 'steam' ? .05 : .035, l: 0, L: rnd(3, 5.5)});
      else if (e.t === 'snow' || e.t === 'leaf') P.push({t: e.t, x, y: y - .02, vx: rnd(-.012, .012), vy: rnd(.07, .13), s: e.t === 'snow' ? rnd(1, 2.4) : rnd(2.2, 3.6), l: 0, L: rnd(8, 13), p: Math.random() * 6.28, c: e.t === 'snow' ? '#fff' : ['#d9782d', '#c9962f', '#a8481f'][Math.floor(rnd(0, 3))]});
      else if (e.t === 'spark') { for (let i = 0; i < 6; i++) P.push({t: 'spark', x, y, vx: rnd(-.12, .12), vy: rnd(-.22, -.08), s: rnd(1, 2), l: 0, L: rnd(.4, .9), c: e.c || '#ffcf6a'}); }
      else P.push({t: e.t, x, y, vx: rnd(-.01, .01), vy: e.t === 'mote' ? rnd(-.012, .004) : rnd(-.09, -.04), s: e.t === 'mote' ? rnd(1.4, 2.4) : rnd(1.6, 3), l: 0, L: e.t === 'mote' ? rnd(3, 6) : rnd(1.2, 2.6), p: Math.random() * 6.28, c: e.c || (e.t === 'ember' ? '' : '#ffd98a')}); };
    let last = performance.now(), acc = 0;
    const frame = now => {
      if (!cv.isConnected) { AMB.raf = 0; return; }
      AMB.raf = requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      acc += now - last; last = now; if (acc < 33) return; const dt = Math.min(.1, acc / 1000); acc = 0;
      if (cv.width !== Math.round(cv.getBoundingClientRect().width)) size();
      ctx.clearRect(0, 0, W, H);
      /* poussières : flottent, brillent plus dans les rayons de lumière */
      ctx.globalCompositeOperation = 'lighter';
      for (const d of dust) { d.p += dt * .8; d.x += (d.vx + Math.sin(d.p) * .002) * dt; d.y += (d.vy + Math.cos(d.p * .7) * .002) * dt;
        if (d.x < 0) d.x += 1; if (d.x > 1) d.x -= 1; if (d.y < 0) d.y += 1; if (d.y > 1) d.y -= 1;
        let lit = .12; for (const [sx, sy, sr] of shafts) { const dx = (d.x - sx) * 1.78, dy = d.y - sy, q = (dx * dx + dy * dy) / (sr * sr); if (q < 1) lit = Math.max(lit, .55 * (1 - q) + .12); }
        ctx.globalAlpha = lit * (.6 + .4 * Math.sin(d.p * 2.3)); ctx.fillStyle = '#ffe9c4'; ctx.beginPath(); ctx.arc(d.x * W, d.y * H, d.s, 0, 6.283); ctx.fill(); }
      /* sources : fumée, vapeur, braises, étincelles, lucioles */
      for (const e of emit) { e.acc += dt * (e.r || 1) * (e.t === 'spark' ? (Math.random() < .5 ? 1 : 0) : 1); while (e.acc >= 1 && P.length < 160) { e.acc -= 1; spawn(e); } if (e.acc >= 1) e.acc = 0; }
      for (let i = P.length - 1; i >= 0; i--) { const q = P[i]; q.l += dt; if (q.l > q.L) { P.splice(i, 1); continue; } const k = q.l / q.L;
        q.x += q.vx * dt; q.y += q.vy * dt;
        if (q.t === 'snow' || q.t === 'leaf') { q.p += dt * 1.6; q.x += Math.sin(q.p) * .012 * dt; if (q.y > 1) { P.splice(i, 1); continue; } ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = q.t === 'snow' ? .8 : .9; ctx.fillStyle = q.c; ctx.beginPath(); if (q.t === 'snow') ctx.arc(q.x * W, q.y * H, q.s, 0, 6.283); else ctx.ellipse(q.x * W, q.y * H, q.s, q.s * (.35 + .3 * Math.abs(Math.cos(q.p))), q.p, 0, 6.283); ctx.fill(); }
        else if (q.t === 'smoke' || q.t === 'steam') { q.vx += Math.sin((q.l + q.x * 40) * 1.3) * .004 * dt; q.s += q.g * dt; ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.sin(k * 3.14) * (q.t === 'steam' ? .5 : .55); const r = q.s * W; ctx.drawImage(q.t === 'steam' ? ST : SM, q.x * W - r, q.y * H - r, r * 2, r * 2); }
        else { ctx.globalCompositeOperation = 'lighter'; if (q.t === 'spark') q.vy += .35 * dt; else { q.p += dt * 3; q.x += Math.sin(q.p) * .003 * dt; }
          ctx.globalAlpha = (q.t === 'mote' ? Math.sin(k * 3.14) * (.55 + .45 * Math.sin(q.p * 2)) : 1 - k); const r = q.s * (q.t === 'spark' ? 1.6 : 3);
          if (q.t === 'ember' && !q.c) ctx.drawImage(EM, q.x * W - r, q.y * H - r, r * 2, r * 2); else { ctx.fillStyle = q.c; ctx.shadowColor = q.c; ctx.shadowBlur = q.t === 'spark' ? 4 : 8; ctx.beginPath(); ctx.arc(q.x * W, q.y * H, q.s, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0; } } }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    };
    AMB.raf = requestAnimationFrame(frame);
  }
  /* Toucher un lieu : un halo s'allume sur l'objet, dans le décor */
  function halo(z) { const pan = z.closest('.inpan'); if (!pan) return; const h = document.createElement('i'); h.className = 'inhalo'; h.style.cssText = `left:${parseFloat(z.style.left) + parseFloat(z.style.width) / 2}%;top:${parseFloat(z.style.top) + parseFloat(z.style.height) / 2}%;width:${Math.max(parseFloat(z.style.width), parseFloat(z.style.height) * .5625) * 1.1}%`; pan.appendChild(h); setTimeout(() => h.remove(), 900); }
  /* 12.45.1 : halo au toucher retiré (choix du propriétaire) ; halo() reste disponible */
  /* Pastille sur un poste (nouveaux messages du chat de guilde) */
  /* 12.62.0 : pastille « nouveau stock » tant que l'étal de la semaine n'a pas été ouvert (S.seenWk[lieu.poste] = semaine vue), et rituel d'éveil prêt */
  const WEEKLY = ['forge.shop', 'runes.shop', 'barnabe.rare'];
  const fresh = key => { try { return (S.seenWk || {})[key] !== wkKey(new Date()) ? 1 : 0; } catch (e) { return 0; } };
  const BADGE = {monument: {board: () => { try { return S.guild && typeof gcUnread === 'function' ? gcUnread() : 0; } catch (e) { return 0; } },
      quests: () => { try { const q = dailyQuest(); return q && !q.rest && !q.done ? 1 : 0; } catch (e) { return 0; } }}, /* 12.127.0 : quête du jour à faire */
    forge: {shop: () => fresh('forge.shop')}, runes: {shop: () => fresh('runes.shop')},
    barnabe: {rare: () => fresh('barnabe.rare'), stall: () => { try { return S.shopSeen !== shopWeek().wk ? 1 : 0; } catch (e) { return 0; } }},
    bois: {trip: () => lieuTodo('bois')}, carriere: {trip: () => lieuTodo('carriere')}, pres: {trip: () => lieuTodo('pres')},
    refuge: {familiars: () => encTripDot() ? 1 : 0, ritual: () => { try { return Object.keys((compSt() || {}).own || {}).some(k => { const E = V2.evolveCheck(S, k); return E && E.ready; }) ? 1 : 0; } catch (e) { return 0; } }}};
  /* Lueurs d'état sur la scène : '' (rien), 'on' (braise), 'brk' (boss brisé) */
  const GLOW = {
    /* autel : brisé > énergie disponible (vif) > boss debout (braise) */
    monument: {altar: () => { try { if (typeof raid11On !== 'function' || !raid11On()) return ''; const wk = wkKey(new Date()), st = r11State(wk); if (RaidDice.done(st)) return ''; return RaidDice.broken(st, Date.now()) ? 'brk' : r11Energy(wk).stock > 0 ? 'on rdy' : 'on'; } catch (e) { return ''; } }},
    /* rune d'éveil : vive quand un familier peut faire son rituel */
    refuge: {rune: () => { try { const own = Object.keys((compSt() || {}).own || {}); return own.some(k => { const E = V2.evolveCheck(S, k); return E && E.ready; }) ? 'on rdy' : 'on'; } catch (e) { return 'on'; } }}
  };
  const bdgN = (id, k) => { const f = (BADGE[id] || {})[k]; return f && open(id, k) ? f() : 0; };
  const badge = (id, k) => { const n = bdgN(id, k); return n ? `<em class="inbdg">${n > 9 ? '9+' : n}</em>` : ''; };
  const todo = id => (POSTS[id] || []).reduce((t, p) => t + (bdgN(id, p[0]) || 0), 0); /* pour la carte du Village */
  /* Illustrations intérieures : remplies par assets/village/interiors/manifest.json s'il existe (rien ne casse tant qu'il manque) */
  try { fetch('assets/village/interiors/manifest.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).then(m => { if (m && typeof m === 'object') { Object.assign(ART, m); if (cur().v === 'vint' || (typeof VUE_SCENE !== 'undefined' && VUE_SCENE[cur().v] && !modals.length)) render(); /* les écrans du jeu qui portent une scène l'attendaient aussi */ } }).catch(() => {}); } catch (e) {}
  /* 12.48.0 : une porte « Sortir » dans les 6 pièces qui en ont une : retour au Village */
  const EXIT = ['door', 'back', ['Sortir', 'Exit'], ['Retour au Village', 'Back to the Village'], 0, () => { closeAll(); setRoot('village'); render(); }];
  /* 12.63.1 : aussi chez Barnabé (l'ouverture de la tente) et au Monument (l'arche à la fenêtre, à droite) ; ajoutée en premier pour rester sous les autres zones */
  ['house', 'forge', 'alchemy', 'runes', 'sanctuary', 'refuge'].forEach(id => { if (POSTS[id] && !POSTS[id].some(p => p[0] === 'door')) POSTS[id].push(EXIT); });
  ['barnabe', 'monument'].forEach(id => { if (!POSTS[id].some(p => p[0] === 'door')) POSTS[id].unshift(EXIT); });
  const isBarn = id => id === 'barnabe', isAttic = id => id === 'attic', isCellar = id => id === 'cellar', isLieu = id => typeof LIEUX === 'object' && !!LIEUX[id], fixed = id => isLieu(id) || isBarn(id) || isAttic(id) || isCellar(id); /* lieux sans niveau à construire */
  const lvOf = id => fixed(id) ? 1 : Village.lv(id);
  const nameOf = id => isLieu(id) ? lieuNom(id) : isBarn(id) ? T('Barnabé', 'Barnabé') : isAttic(id) ? T('Le grenier', 'The attic') : isCellar(id) ? T('Le sous-sol', 'The cellar') : Village.name(id);
  const iconOf = id => isLieu(id) ? 'compass' : isBarn(id) ? 'store' : isAttic(id) ? 'home' : isCellar(id) ? 'down' : Village.ICON[id];
  /* ---------- Grenier secret (12.125.0) : S.attic = {found, egg (œuf pris), gift (dernier jour où le Lutin a rapporté un objet)} ---------- */
  const AT = () => (S.attic = S.attic && typeof S.attic === 'object' ? S.attic : {});
  const atticFound = () => !!AT().found;
  const lutinOwned = () => { try { return !!compSt().own.lutin; } catch (e) { return false; } };
  const posts = id => (POSTS[id] || []).map(([k, icon, n, d, need, fn]) => ({k, icon, n: id === 'cellar' && /^c\d$/.test(k) ? celLab(+k[1] - 1) : n, d: id === 'cellar' && /^c\d$/.test(k) ? celDesc(+k[1] - 1) : d, need, fn})).filter(p => !(id === 'house' && p.k === 'attic' && !atticFound()));
  /* Trappe : 3 touches de suite (moins de 4 s entre deux) ; 1 : grincement, 2 : la lumière vacille, 3 : elle s'ouvre et on monte */
  let trapN = 0, trapT = 0;
  function trapTap(el) {
    const now = Date.now(); trapN = now - trapT < 4000 ? trapN + 1 : 1; trapT = now;
    const g = document.querySelector('#app .intrap'); if (g) { g.classList.remove('t1', 't2', 't3'); void g.offsetWidth; g.classList.add('t' + Math.min(3, trapN)); }
    try { navigator.vibrate && navigator.vibrate(trapN >= 3 ? [30, 40, 60] : 15); } catch (e) {}
    if (trapN === 1) { try { sfx('trap'); } catch (e) {} return; }
    if (trapN === 2) { try { sfx('shadow'); } catch (e) {} return; }
    trapN = 0; AT().found = 1; save(); try { sfx('bless'); } catch (e) {}
    const sc = document.querySelector('#app .intw'); if (sc) sc.classList.add('infade');
    setTimeout(() => go('vint', {k: 'attic'}), 650);
  }
  /* Le nid : l'œuf la première fois (il éclot dans tes mains), ensuite le Lutin qui dort et rapporte un objet perdu une fois par jour */
  function atticNest() {
    const A = AT();
    if (!lutinOwned()) {
      modal(`<div style="text-align:center"><img src="${compEgg('lutin')}" alt="" style="width:150px;height:150px;object-fit:contain;filter:drop-shadow(0 0 18px #ffd98a88)"><h2 style="margin:8px 0 4px">${T('Un œuf couvert de poussière', 'A dust-covered egg')}</h2><p class="muted">${T('Quelqu’un l’a caché ici il y a longtemps. Il est encore tiède, et une lueur dorée bouge sous la coquille.', 'Someone hid it here long ago. It is still warm, and a golden glow moves under the shell.')}</p><button class="btn primary block" data-act="in-egg">${ic('egg', 16)} ${T('Le prendre', 'Take it')}</button><button class="btn block" style="margin-top:8px" data-act="close">${T('Le laisser', 'Leave it')}</button></div>`);
      return;
    }
    const day = dkey(new Date()), got = A.gift !== day;
    const L = [[T('un bouton de nacre', 'a pearl button'), 12], [T('une vieille pièce', 'an old coin'), 20], [T('une clé rouillée', 'a rusty key'), 15], [T('un dé à coudre', 'a thimble'), 10], [T('une bague sans pierre', 'a stoneless ring'), 25]], it = L[hashStr('lt' + day) % L.length];
    let line = T('Le Lutin dort en boule dans le nid. Il a l’air de rêver à des trésors.', 'The Sprite sleeps curled up in the nest. It seems to dream of treasures.');
    if (got) { A.gift = day; save(); giveGold('lutin', day, it[1]); line = T(`Le Lutin s’éveille et te tend ${it[0]} trouvé dans la poussière : +${it[1]} Or.`, `The Sprite wakes up and hands you ${it[0]} found in the dust: +${it[1]} Gold.`); }
    let st = 0; try { st = famForm('lutin'); } catch (e) {}
    modal(`<div style="text-align:center"><img src="${compPic('lutin', st, got ? '' : 's')}" alt="" style="width:160px;height:160px;object-fit:contain;filter:drop-shadow(0 0 16px #ffd98a66)"><h2 style="margin:8px 0 4px">${T('Lutin des poussières', 'Dust sprite')}</h2><p class="muted">${line}</p>${got ? '' : `<p class="small muted">${T('Reviens demain : il ramène un objet perdu chaque jour.', 'Come back tomorrow: it brings back a lost thing every day.')}</p>`}<button class="btn primary block" data-act="close">${T('Fermer', 'Close')}</button></div>`);
    if (got) try { confetti(60); sfx('orb'); } catch (e) {}
  }
  function eggTake() {
    if (lutinOwned()) return; const c = compSt(), from = compOf(); AT().egg = 1;
    c.own.lutin = {h: 0, at: new Date().toISOString()}; c.act = 'lutin'; save(); closeAll(); render();
    try { compEvolve({...from, st: -1, img: compEgg('lutin'), sp: '', mood: 'egg', name: T('Œuf du grenier', 'Attic egg'), ready: true}, compOfSp('lutin')); } catch (e) {}
    secretGet('attic', T('Titre secret : Gardien du grenier.', 'Secret title: Attic keeper.'));
  }
  /* ---------- Sous-sol (12.138.0) : fiche d'un coffre (niveau, cases, prochain pas, coût), achat et amélioration ---------- */
  const celName = i => T(`Coffre ${i + 1}`, `Chest ${i + 1}`);
  const celLab = i => { const lv = V2.cellarOf(S)[i]; return lv ? [`Coffre ${i + 1} · niv. ${lv}`, `Chest ${i + 1} · lv. ${lv}`] : [`Coffre ${i + 1} · à acheter`, `Chest ${i + 1} · to buy`]; }; /* 12.143.0 : l'état du coffre sur son repère */
  const celDesc = i => { const lv = V2.cellarOf(S)[i], c = V2.CELLAR.cost[1]; return lv ? [`Niveau ${lv} · ${V2.cellarCase(lv)} cases`, `Level ${lv} · ${V2.cellarCase(lv)} slots`] : [`À acheter : ${c.gold} Or et ${c.wood} bois`, `To buy: ${c.gold} Gold and ${c.wood} wood`]; };
  const celSub = () => { const n = V2.cellarOf(S).filter(Boolean).length; return T(`${n}/4 coffres · +${V2.cellarSlots(S)} cases dans ton Coffre`, `${n}/4 chests · +${V2.cellarSlots(S)} slots in your Chest`); };
  function celSheet(i) {
    const c = V2.cellarCheck(S, i, {gold: goldN()}); if (!c) return;
    Village.css(); closeAll();
    const sp = Gear.space(), H = V2.lvOf(S, 'house'), slots = V2.cellarCase(c.lv);
    const state = c.lv ? T(`Niveau ${c.lv} · ${slots} cases`, `Level ${c.lv} · ${slots} slots`) : T('Pas encore acheté', 'Not bought yet');
    const gain = c.next ? (c.next === 1 ? 10 : 5) : 0;
    const why = c.why === 'max' ? T('Niveau maximal : ce coffre donne 30 cases.', 'Maximum level: this chest gives 30 slots.')
      : c.why === 'house' ? T(`Le sous-sol s’ouvre au niveau ${c.need} de la Maison.`, `The cellar opens at House level ${c.need}.`)
      : c.why === 'cap' ? T(`Un coffre ne dépasse pas le niveau de la Maison (niveau ${H}) : monte la Maison au niveau ${c.need} d’abord.`, `A chest never goes above the House level (level ${H}): upgrade the House to level ${c.need} first.`) : '';
    const cost = c.cost && c.why !== 'max' ? `<h3 class="vlh3">${c.next === 1 ? T('Acheter ce coffre', 'Buy this chest') : T(`Niveau ${c.next}`, `Level ${c.next}`)} · ${T(`+${gain} cases`, `+${gain} slots`)}</h3>${Village.costRows({gold: c.cost.gold, mats: {wood: c.cost.wood}})}` : '';
    const btn = c.why === 'max' ? '' : `<button class="btn block${c.ok ? ' primary' : ''}" style="margin-top:12px" data-act="in-cel" data-i="${i}" ${c.ok ? '' : 'disabled'}>${ic(c.lv ? 'upc' : 'coins', 16)} ${c.lv ? T(`Améliorer au niveau ${c.next}`, `Upgrade to level ${c.next}`) : T('Acheter', 'Buy')}</button>`;
    modal(`<div class="instk"><div class="vlhd">${ic('package', 22)}<h2>${esc(celName(i))}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>${Village.resBar()}</div>
      <div class="inlock"><span class="inlki">${ic(c.lv ? 'package' : 'lock', 30)}</span><b>${state}</b><p class="muted">${T(`Ton Coffre : ${sp.used}/${sp.cap} cases (Maison ${10 * Math.max(1, H)}, sous-sol ${V2.cellarSlots(S)}).`, `Your Chest: ${sp.used}/${sp.cap} slots (House ${10 * Math.max(1, H)}, cellar ${V2.cellarSlots(S)}).`)}</p></div>
      ${cost}${why ? `<p class="small muted" style="margin:10px 0 0">${why}</p>` : ''}${btn}`, {id: 'vlst'});
  }
  function celUp(i) {
    const r = V2.cellarUp(S, i, {gold: goldN()});
    if (!r) { toast(T('Il manque encore quelque chose.', 'Something is still missing.')); return; }
    save(); try { sfx('bless'); } catch (e) {}
    notice(r.lv === 1 ? T(`${celName(i)} acheté : +10 cases dans ton Coffre.`, `${celName(i)} bought: +10 slots in your Chest.`) : T(`${celName(i)} au niveau ${r.lv} : +5 cases dans ton Coffre.`, `${celName(i)} at level ${r.lv}: +5 slots in your Chest.`));
    closeAll(); if (cur().v === 'vint') render(); celSheet(i);
  }
  const open = (id, k) => { const L = lvOf(id), p = posts(id).find(x => x.k === k); return !!p && L >= p.need; };
  const title = () => { const id = cur().k; return POSTS[id] ? nameOf(id) : T('Village', 'Village'); };

  /* ---------- Vue ---------- */
  function view() {
    Village.css(); css();
    const id = cur().k, P = posts(id); if (isLieu(id)) ART[id] = lieuArt(id); /* saison et heure du moment */
    if (!P.length) return `<div class="card"><p>${T('Bâtiment inconnu.', 'Unknown building.')}</p></div>`;
    const L = lvOf(id), s = stateOf(L), art = ART[id] && ART[id].s && ART[id].s[s];
    if (typeof firstTip === 'function' && !isAttic(id)) firstTip(isBarn(id) ? 'barnabe' : id); /* 12.138.0 : 'cellar' a sa fiche dans TIPS */ /* 12.56.0 : première visite */
    const lock = p => L < p.need;
    /* Scène large (ar, ex. 16:9) : panoramique qui défile à l'horizontale, zones cliquables (zone) et repères (pos) en % de l'image, lueurs (glow) */
    const A = ART[id] || {}, wide = art && A.ar && A.ar[0] > A.ar[1];
    if (wide) {
      const zones = P.map(p => { const z = (A.zone || {})[p.k]; return z ? `<button class="inzone${lock(p) ? ' off' : ''}" style="left:${z[0]}%;top:${z[1]}%;width:${z[2]}%;height:${z[3]}%" data-act="in-st" data-b="${id}" data-k="${p.k}" aria-label="${esc(T(...p.n))}"></button>` : ''; }).join('');
      const pins = P.map(p => { const xy = (A.pos || {})[p.k]; return xy ? `<button class="inpin${lock(p) ? ' off' : ''}" style="left:${xy[0]}%;top:${xy[1]}%" data-act="in-st" data-b="${id}" data-k="${p.k}" tabindex="-1" aria-hidden="true">${ic(lock(p) ? 'lock' : p.icon, 13)}<b>${esc(T(...p.n))}</b>${badge(id, p.k)}</button>` : ''; }).join('');
      const glows = Object.entries(A.glow || {}).map(([k, g]) => { const c = (GLOW[id] || {})[k], st = c ? c() : 'on'; /* sans règle : lueur d'ambiance (feu, braises) */ const h = (g[0] * 7 + g[1] * 13) % 10; return st ? `<i class="inglow ${st}" style="left:${g[0]}%;top:${g[1]}%;width:${g[2]}%;--d1:${(2.3 + h * .37).toFixed(2)}s;--d2:${(1.1 + h * .21).toFixed(2)}s;--dl:-${h * .4}s"></i>` : ''; }).join('');
      let up2 = ''; if (!fixed(id)) { const c = Village.check(id); if (c && !c.maxed) up2 = `<button class="btn sm inup${c.ok ? ' primary' : ''}" data-act="vl-up" data-id="${id}">${ic(L ? 'upc' : 'hammer', 14)} ${L ? T(`Niveau ${c.next}`, `Level ${c.next}`) : T('Construire', 'Build')}</button>`; }
      requestAnimationFrame(() => { ambStart(A.fx); if (isLieu(id) && typeof decorVif === 'function') decorVif(id); /* décor vivant : src/js/village/decor-vivant.js */ else if (typeof decorPiece === 'function') decorPiece(); /* les pièces : src/js/village/decor-pieces.js */ const sc = document.querySelector('#app .inscene'); if (sc && !sc.dataset.set) { sc.dataset.set = 1; sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) * (A.start == null ? .5 : A.start); } });
      let extra = isLieu(id) ? lieuScene(id) : '';
      if (id === 'house' && !atticFound()) { const z = (A.zone || {}).attic; if (z) extra = `<i class="intrap" style="left:${z[0]}%;top:${z[1]}%;width:${z[2]}%;height:${z[3]}%"></i><button class="inzone" style="left:${z[0]}%;top:${z[1]}%;width:${z[2]}%;height:${z[3]}%" data-act="in-trap" aria-label="${T('Plafond', 'Ceiling')}"></button>`; }
      if (isAttic(id)) { const xy = lutinOwned() ? [62, 65.5] : [62, 65]; let st = 0; try { st = famForm('lutin'); } catch (e) {} extra = lutinOwned() ? `<img class="innest slp" src="${compPic('lutin', st, 's')}" alt="" style="left:${xy[0]}%;top:${xy[1]}%">` : `<img class="innest egg" src="${compEgg('lutin')}" alt="" style="left:${xy[0]}%;top:${xy[1]}%">`; }
      return `<div class="intw wide" data-b="${id}" data-s="${s}"><div class="inwal">${Village.resBar()}</div><div class="inscene${S.settings.lab && S.settings.inZones ? ' dbg' : ''}"><div class="inpan" style="aspect-ratio:${A.ar[0]}/${A.ar[1]}"><img src="${art}" alt="" decoding="async" draggable="false">${glows}${A.fx && fxOk() ? '<canvas class="infx" aria-hidden="true"></canvas>' : ''}${extra}${zones}${pins}</div></div><div class="inbar"><p class="inhint">${ic('hand', 13)} ${isAttic(id) ? T('Chut… quelque chose vit ici.', 'Shh… something lives here.') : T('Glisse pour explorer, touche un lieu.', 'Swipe to explore, tap a spot.')}</p>${S.settings.lab ? `<button class="btn sm${S.settings.inZones ? ' primary' : ''}" data-act="in-dbg">${T('Zones', 'Zones')}</button>` : ''}${typeof dvBouton === 'function' ? dvBouton(id) : '' /* les lieux, et les pièces qui ont un décor vivant */}${up2}</div></div>`;
    }
    const head = art
      ? `<div class="inart"><img src="${art}" alt="" decoding="async">${P.map(p => { const xy = (ART[id].pos || {})[p.k]; return xy ? `<button class="inpin${lock(p) ? ' off' : ''}" style="left:${xy[0]}%;top:${xy[1]}%" data-act="in-st" data-b="${id}" data-k="${p.k}" aria-label="${esc(T(...p.n))}">${ic(p.icon, 14)}<b>${esc(T(...p.n))}</b>${badge(id, p.k)}</button>` : ''; }).join('')}</div>`
      : `<div class="inban s${s}">${isBarn(id) || isCellar(id) ? `<span class="inbart">${ic(iconOf(id), 44)}</span>` : Village.pic(id, Math.max(1, L), 'inbimg')}<div><b>${esc(nameOf(id))}</b><small>${isBarn(id) ? T('Marchand ambulant', 'Traveling merchant') : isCellar(id) ? celSub() : `${T(`Niveau ${L}`, `Level ${L}`)} · ${esc(T(...STATE_N[s]))}`}</small></div></div>`;
    let up = '';
    if (!fixed(id)) { const c = Village.check(id); if (c && !c.maxed) up = `<button class="btn block inup${c.ok ? ' primary' : ''}" data-act="vl-up" data-id="${id}">${ic(L ? 'upc' : 'hammer', 16)} ${L ? T(`Niveau ${c.next} : ${V2.BEN[id][c.next][0]}`, `Level ${c.next}: ${V2.BEN[id][c.next][1]}`) : T('Construire ce bâtiment', 'Build this building')}</button>`; }
    const tiles = P.map(p => `<button class="intile${lock(p) ? ' off' : ''}" data-act="in-st" data-b="${id}" data-k="${p.k}">${ic(p.icon, 22)}<b>${esc(T(...p.n))}</b><small>${esc(T(...p.d))}</small>${badge(id, p.k)}${lock(p) ? `<i>${ic('lock', 11)} ${L ? T(`Niv. ${p.need}`, `Lv. ${p.need}`) : T('À construire', 'To build')}</i>` : ''}</button>`).join('');
    return `<div class="intw" data-b="${id}" data-s="${s}">${Village.resBar()}${head}${up}<div class="intiles">${tiles}</div></div>`;
  }
  /* Panneau du bas d'un poste */
  /* Pastille « nouveau stock » retirée dès que le poste est vu */
  function seen(id, k) {
    if (WEEKLY.includes(id + '.' + k) && fresh(id + '.' + k)) { S.seenWk = S.seenWk || {}; S.seenWk[id + '.' + k] = wkKey(new Date()); save(); const pn = document.querySelector(`#app .inpin[data-k="${k}"] .inbdg, #app .intile[data-k="${k}"] .inbdg`); if (pn) pn.remove(); }
  }
  function station(id, k) {
    const p = posts(id).find(x => x.k === k); if (!p) return;
    /* 12.61.0 : un poste fermé ouvre une fiche (à quoi il sert, ce qu'il faut, le coût, le bouton) au lieu d'un message ou d'un panneau vide */
    const body = p.fn ? '' : isLieu(id) ? lieuFiche(id) : Village.station(id, k), shut = !open(id, k) && !(S.settings && S.settings.lab && (p.fn || body));
    if (!shut) seen(id, k);
    if (p.fn && !shut) { p.fn(); return; }
    Village.css(); css(); closeAll();
    const hd = `<div class="instk"><div class="vlhd">${ic(shut ? 'lock' : p.icon, 22)}<h2>${esc(T(...p.n))}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>${Village.resBar()}</div>`;
    const sh = modal(hd + (shut ? lockBody(id, p) : `<div class="vlin" data-vlin="${id}" data-st="${k}">${body || `<p class="muted inempty">${T('Rien à faire ici pour l’instant.', 'Nothing to do here for now.')}</p>`}</div>`), {id: 'vlst'}); if (ART[id] && ART[id].ar && sh && sh.firstChild) sh.firstChild.classList.add('parch');
  }
  function lockBody(id, p) {
    const L = lvOf(id), c = fixed(id) ? null : Village.check(id), nm = esc(nameOf(id));
    const why = L ? T(`Ce poste s’ouvre au niveau ${p.need} : ${nm} est au niveau ${L}.`, `This station opens at level ${p.need}: ${nm} is level ${L}.`) : T('Ce bâtiment n’est pas encore construit. Construis-le pour ouvrir ce poste.', 'This building is not built yet. Build it to open this station.');
    const cost = c && !c.maxed ? `<h3 class="vlh3">${L ? T(`Coût du niveau ${c.next}`, `Level ${c.next} cost`) : T('Coût de construction', 'Building cost')}</h3>${Village.costRows(c.cost)}<button class="btn block${c.ok ? ' primary' : ''}" style="margin-top:12px" data-act="vl-up" data-id="${id}">${ic(L ? 'upc' : 'hammer', 16)} ${L ? T(`Améliorer au niveau ${c.next}`, `Upgrade to level ${c.next}`) : T('Construire', 'Build')}</button>` : '';
    return `<div class="inlock"><span class="inlki">${ic(p.icon, 30)}</span><b>${esc(T(...p.d))}</b><p class="muted">${why}</p></div>${cost}`;
  }
  function act(a, b) {
    if (a === 'in-st') station(b.dataset.b, b.dataset.k);
    if (/^in-l[wgtvsmop]$/.test(a)) lieuAct(a, b);
    if (a === 'in-vif' && typeof dvBascule === 'function') dvBascule(); /* couper ou remettre le décor vivant */
    if (a === 'in-trap') trapTap(b);
    if (a === 'in-egg') eggTake();
    if (a === 'in-cel') celUp(+b.dataset.i);
    if (a === 'in-dbg') { S.settings.inZones = !S.settings.inZones; save(); const sc = document.querySelector('#app .inscene'); if (sc) sc.classList.toggle('dbg', !!S.settings.inZones); const bt = document.querySelector('#app [data-act="in-dbg"]'); if (bt) bt.classList.toggle('primary', !!S.settings.inZones); } /* mode test : contour des zones pour vérifier l'alignement */
  }
  let done = false;
  function css() {
    if (done) return; done = true;
    const st = document.createElement('style');
    st.textContent = `.intw{display:flex;flex-direction:column;gap:12px;padding-bottom:12px}
.inban{display:flex;align-items:center;gap:14px;padding:12px;border-radius:16px;background:linear-gradient(160deg,#ffffff0d,#ffffff04);border:1px solid #ffffff14}
.inban img{width:96px;height:96px;object-fit:contain;flex:none;filter:drop-shadow(0 6px 10px #0008)}.inban.s0 img{filter:grayscale(.85) brightness(.7)}.inban .inbimg{width:112px}.inban.s0 .inbimg{filter:grayscale(.85) brightness(.7)}
.inban b{font-size:18px;display:block}.inban small{color:var(--muted);font-size:13px}
.inbart{width:96px;height:96px;flex:none;display:flex;align-items:center;justify-content:center;border-radius:18px;background:#c9a86a22;color:#e6c88f}
.inart{position:relative;width:100%;aspect-ratio:3/4;border-radius:16px;overflow:hidden;background:#111}.inart img{width:100%;height:100%;object-fit:cover;display:block}
.inpin{position:absolute;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:999px;border:1px solid #c9a86a88;background:#0d0f14d9;color:#f3e7cf;font-size:11.5px;box-shadow:0 2px 8px #0009}.inpin.off{opacity:.55}
.inup{margin:0}
.intiles{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.intile{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;padding:12px;border-radius:14px;border:1px solid #ffffff1a;background:#ffffff08;color:inherit;min-height:104px;position:relative}
.intile svg{color:var(--accent)}.intile b{font-size:14px;line-height:1.2}.intile small{font-size:12px;color:var(--muted);line-height:1.3}
.inbdg{position:absolute;top:8px;right:8px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#ef4444;color:#fff;font:700 11px/18px system-ui;font-style:normal;text-align:center}.inpin .inbdg{position:static;margin-left:2px}
.intw.wide{position:relative;display:block;margin:-16px -16px 0;padding:0;height:calc(100vh - var(--hdh,56px) - var(--navh,72px));height:calc(100dvh - var(--hdh,56px) - var(--navh,72px));min-height:280px;background:#0a0908;overflow:hidden}
html:has(.intw.wide) body,#app:has(.intw.wide){padding-bottom:0!important;margin-bottom:0!important}
.inscene{position:absolute;inset:0;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;scrollbar-width:none;background:#0a0908;mask-image:linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent)}.inscene::-webkit-scrollbar{display:none}
.inpan{position:relative;height:100%;max-width:none;margin:0 auto}.inpan > img{height:100%;width:auto;display:block;user-select:none;-webkit-user-drag:none}
.inzone{position:absolute;padding:0;border:0;background:transparent;border-radius:14px;cursor:pointer;-webkit-tap-highlight-color:transparent}
.inscene.dbg .inzone{outline:2px dashed #4ade80;background:#4ade8018}.inscene.dbg .inzone::after{content:attr(data-k);position:absolute;left:4px;top:2px;font:700 10px system-ui;color:#4ade80}
.inzone:active{background:radial-gradient(closest-side,#f5b04233,transparent)}
.inpan .inpin{z-index:3;font-size:11px;padding:3px 8px;border-color:#c9a86a99;background:#16110bd9;letter-spacing:.2px}
.infx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}
.inglow{position:absolute;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(closest-side,#ffa04a88,#ff5a1f2e 55%,transparent);animation:inEmb var(--d1,2.6s) ease-in-out var(--dl,0s) infinite}
.inglow::after{content:'';position:absolute;inset:18%;border-radius:50%;background:radial-gradient(closest-side,#ffd38a66,transparent);animation:inFlk var(--d2,1.3s) steps(1,end) var(--dl,0s) infinite}
.inglow.rdy{background:radial-gradient(closest-side,#ffb35cbb,#ff6a1f44 55%,transparent)}.inglow.rdy::after{background:radial-gradient(closest-side,#fff1c4aa,transparent)}
@keyframes inFlk{0%{opacity:.55}17%{opacity:.9}31%{opacity:.4}48%{opacity:1}63%{opacity:.6}79%{opacity:.85}100%{opacity:.5}}
.inhalo{position:absolute;z-index:2;aspect-ratio:1;transform:translate(-50%,-50%) scale(.6);border-radius:50%;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(closest-side,#ffe2a6aa,#ffb24a44 45%,transparent);animation:inHalo .9s ease-out forwards}
@keyframes inHalo{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}25%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(1.15)}}
@media (hover:hover){.inzone:hover{background:radial-gradient(closest-side,#ffd38a22,transparent)}}
.inglow.brk{background:radial-gradient(closest-side,#ff3b2f99,#ff6a1f33 55%,transparent);animation-duration:1.4s}
@keyframes inEmb{0%,100%{opacity:.55;transform:translate(-50%,-50%) scale(.96)}50%{opacity:1;transform:translate(-50%,-50%) scale(1.06)}}
@media (prefers-reduced-motion:reduce){.inglow,.inglow::after,.inhalo{animation:none}.inhalo{display:none}}
.inwal{position:absolute;left:0;right:0;top:0;z-index:5}.inwal .vlres{background:#16110be6;border-bottom:1px solid #c9a86a44}
.instk{position:sticky;top:-16px;z-index:6;margin:-16px -16px 10px;padding:14px 16px 0;background:inherit;border-radius:18px 18px 0 0}.instk .vlhd{margin-bottom:8px}.instk .vlres{margin:0 -16px;padding:7px 14px;background:#0006;border-top:1px solid #c9a86a33;border-bottom:1px solid #c9a86a33}
.inlock{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:14px 8px 6px}.inlock b{font-size:15px}.inlock p{margin:0;font-size:13.5px;line-height:1.4}.inlki{width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#c9a86a1f;border:1px solid #c9a86a55;color:#e6c88f}.inempty{text-align:center;padding:18px 0}
.inbar{position:absolute;left:10px;right:10px;bottom:10px;z-index:4;display:flex;align-items:center;gap:8px;pointer-events:none}
.inbar > *{pointer-events:auto}
.inhint{margin:0;flex:1;min-width:0;font-size:11.5px;color:#e8dcc4;display:flex;gap:5px;align-items:center;text-shadow:0 1px 3px #000;animation:inHint 6s ease forwards}
@keyframes inHint{0%,70%{opacity:1}100%{opacity:0;visibility:hidden}}
.inbar .btn{background:#16110bd9;border:1px solid #c9a86a77;color:#f3e7cf;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);box-shadow:0 2px 10px #000a;padding:7px 12px;font-size:12.5px;min-height:0;width:auto;margin:0}
.inbar .btn.primary{background:var(--accent);color:#111;border-color:transparent}
@media (prefers-reduced-motion:reduce){.inhint{animation:none}}
#vlst.parch{background:linear-gradient(180deg,#2a2118,#17120d);border-top:1px solid #c9a86a55;box-shadow:0 -12px 40px #000c}
#vlst.parch .vlsec{background:#ffffff06;border:1px solid #c9a86a22;border-radius:14px;padding:10px}
#vlst.parch .vlhd h2{font-family:Georgia,'Times New Roman',serif;color:#f1e2c2;letter-spacing:.3px}
.intile.off{opacity:.55}.intile.off svg{color:var(--muted)}.intile i{font-style:normal;font-size:11px;color:var(--muted);display:inline-flex;align-items:center;gap:3px;margin-top:auto}
.vlpin.barn{background:#2a1f10e6;border-color:#e6c88f99}
.intrap{position:absolute;pointer-events:none;border-radius:10px;z-index:2}.intrap.t1{animation:inTrap1 .5s ease}.intrap.t2{animation:inTrap2 .9s ease}.intrap.t3{animation:inTrap3 .7s ease forwards}
@keyframes inTrap1{0%,100%{transform:none}25%{transform:translate(-2px,1px) rotate(-.6deg)}50%{transform:translate(2px,-1px) rotate(.6deg)}75%{transform:translate(-1px,1px)}}
@keyframes inTrap2{0%,100%{box-shadow:none}30%{box-shadow:0 0 22px 6px #ffc96b88,inset 0 0 14px #ffd98a66}60%{box-shadow:0 0 6px 2px #ffc96b44}80%{box-shadow:0 0 26px 8px #ffc96baa}}
@keyframes inTrap3{to{box-shadow:0 0 60px 30px #ffd98acc,inset 0 0 40px #fff3}}
.intw.infade{animation:inFade .65s ease forwards}@keyframes inFade{to{opacity:0;filter:brightness(1.6) blur(2px)}}
.inpan > img.innest{position:absolute;height:auto;transform:translate(-50%,-50%);width:9%;pointer-events:none;z-index:2;filter:drop-shadow(0 0 14px #ffe2a088)}.inpan > img.innest.egg{width:5.5%;animation:inEgg 2.8s ease-in-out infinite}.inpan > img.innest.slp{width:13%;animation:inSlp 4s ease-in-out infinite}
@keyframes inEgg{0%,100%{transform:translate(-50%,-50%) rotate(0)}45%{transform:translate(-50%,-50%) rotate(0)}50%{transform:translate(-50%,-52%) rotate(-5deg)}55%{transform:translate(-50%,-50%) rotate(4deg)}60%{transform:translate(-50%,-50%) rotate(0)}}
@keyframes inSlp{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.03,.98)}}
@media (prefers-reduced-motion:reduce){.innest,.intrap,.intw.infade{animation:none!important}}`;
    document.head.appendChild(st);
  }
  return {POSTS, ART, stateOf, view, title, station, seen, act, open, posts, css, todo, atticFound};
})();
