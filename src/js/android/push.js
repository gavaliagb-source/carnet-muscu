/* ===================== Notifications push (Firebase Cloud Messaging, appli Android) =====================
   L'appli s'abonne à des « sujets » (marchand du lundi, fin de raid) dans ta langue ; les messages partent d'un envoi programmé
   (GitHub Actions). Sans le module FirebaseMessaging dans l'APK, rien ne se passe. */
async function pushInit() {
  try {
    if (!isNative() || S.settings.push === false || !GAME()) return; const FM = Capacitor.Plugins && Capacitor.Plugins.FirebaseMessaging; if (!FM) return;
    const p = await FM.requestPermissions(); if (!p || p.receive !== 'granted') return;
    const lang = isEN() ? 'en' : 'fr', want = ['shop_' + lang].concat(S.guild ? ['raid_' + lang] : []), had = S.pushTopics || [];
    for (const t of had.filter(x => !want.includes(x))) await FM.unsubscribeFromTopic({topic: t}).catch(() => {});
    for (const t of want.filter(x => !had.includes(x))) await FM.subscribeToTopic({topic: t});
    if (want.join() !== had.join()) { S.pushTopics = want; saveLocal(); }
    if (!pushInit.l) { pushInit.l = 1; FM.addListener('notificationActionPerformed', ev => { const go = ev && ev.notification && ev.notification.data && ev.notification.data.go; if (go === 'shop') shopOpen(); else if (go === 'guild') { S.settings.gTab = 'raid'; setRoot('guild'); render(); } }); }
  } catch (e) {}
}
setTimeout(pushInit, 5000);
/* Compagnon : à partir de « Grand ami », il trouve parfois une potion après une séance (1 par semaine au maximum) */
function compPot(hid) {
  try { const c = compSt(), me = c.own[c.act]; if (!me) return ''; const lv = bondLv(famHearts(c.act)), ch = [0, 0, .12, .18, .25][lv] || 0; if (!ch) return '';
    const wk = calendarWeekKey(new Date()), P = S.cpPot = S.cpPot || {}; if (P[wk]) return ''; if ((hashStr('cp' + hid) % 1000) / 1000 >= ch) return '';
    const k = lv >= 4 && hashStr('cpk' + hid) % 3 === 0 ? 'garde' : 'luck'; Gear.take({key: 'p:' + k, nm: potName(k), pic: potSvg(k, 46), add: () => { potAdd(k); save(); }}); P[wk] = 1; Object.keys(P).sort().slice(0, -4).forEach(x => delete P[x]); save();
    const nm = compOf().name; setTimeout(() => notice(T(`${nm} a trouvé une ${potName(k)} pour toi!`, `${nm} found a ${potName(k)} for you!`)), 2600); return k; } catch (e) { return ''; }
}
/* Donjon : une potion en atteignant la salle 2, une autre en atteignant la salle 4 */
function dgRoomLoot(dg, c) { /* le trésor caché de la salle c (jamais la dernière) : potion, Or ou rien, tiré une fois pour toutes */
  if (c === 1) return {gold: WKC.first}; /* 12.299.0 : palier « Départ », toujours payé */ const h = hashStr('loot' + dg.k + ':' + c) % 100; if (h < 30) return {pot: ['luck', 'luck', 'garde', 'big'][hashStr('lp' + dg.k + c) % 4]}; if (h < 70) return {gold: 10 + hashStr('lg' + dg.k + c) % 31}; return {};
}
function potDgCheck(dg) { /* 9.201 : chaque salle ouverte révèle son trésor caché (ou rien) */
  try { if (!dg || !GAME()) return []; const R = S.dgR = S.dgR || {};
    if (R[dg.k] == null) R[dg.k] = S.potDg && S.potDg[dg.k] ? Math.min(dg.cur, dg.goal - 1) : 0; /* semaine commencée avec l'ancienne règle : pas de double */
    const upto = Math.min(dg.cur, dg.goal - 1), messages = [];
    for (let c = (+R[dg.k] || 0) + 1; c <= upto; c++) {
      const loot = dgRoomLoot(dg, c), name = T(...dgRoom(dg, c - 1));
      const room = name.replace(/^./, ch => ch.toUpperCase());
      let result = T('La salle était vide.', 'The room was empty.');
      if (loot.pot) {
        const pk = loot.pot; result = Gear.take({key: 'p:' + pk, nm: potName(pk), pic: potSvg(pk, 46), add: () => { potAdd(pk); save(); }}) ? T(`Tu as trouvé une potion : ${potName(pk)}.`, `You found a potion: ${potName(pk)}.`)
          : T(`Potion trouvée : ${potName(pk)}. Ton Coffre est plein : vends un objet pour la prendre.`, `Potion found: ${potName(pk)}. Your Chest is full: sell an item to take it.`);
      } else if (loot.gold) {
        goldAdd('dgr' + dg.k + c, loot.gold);
        result = T(`Tu as trouvé ${loot.gold} Or.`, `You found ${loot.gold} Gold.`);
      }
      R[dg.k] = c;
      const text = T(`Salle ${c} ouverte · ${room}. ${result}`, `Room ${c} opened · ${room}. ${result}`);
      notifAdd({type: 'dungeon', key: `dgr:${dg.k}:${c}`, txt: text});
      messages.push(text);
    }
    Object.keys(R).sort().slice(0, -6).forEach(k => delete R[k]);
    return messages; } catch (e) { return []; }
}
/* Quitte ou double : avant d'ouvrir, un lancer de dé (une fois par coffre). Réussi : le coffre monte d'un rang. Raté : il se brise, rien dedans (sauf avec une potion de garde). */
const DICE_NEED = [4, 4, 5]; // commun → rare 4+ (50 %), rare → épique 4+ (50 %), épique → légendaire 5+ (33 %)
function diceSvg(n, sz = 64) {
  const P = {1: [[50, 50]], 2: [[30, 30], [70, 70]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[30, 30], [70, 30], [30, 70], [70, 70]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[30, 26], [70, 26], [30, 50], [70, 50], [30, 74], [70, 74]]}[n] || [];
  return `<svg viewBox="0 0 100 100" width="${sz}" height="${sz}"><rect x="6" y="6" width="88" height="88" rx="18" fill="#f8f5ee" stroke="var(--cc)" stroke-width="4"/>${P.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#1c1917"/>`).join('')}</svg>`;
}
const chestsPending = () => (S.chests || []).filter(c => !c.open);
/* Vrai dé en 3D : 6 faces, lancé d'en haut, rebondit et s'arrête sur le résultat */
const D3_PIPS = {1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9]};
const D3_END = {1: [90, 0], 2: [90, -90], 3: [0, 0], 4: [180, 0], 5: [90, 90], 6: [90, 180]}; // [rotateX, rotateY] qui met la face n sur le dessus (comme un vrai dé : on lit la face du haut)
function dice3d() {
  const face = (n, cls) => `<div class="d3f ${cls}">${Array.from({length: 9}, (_, i) => `<i${D3_PIPS[n].includes(i + 1) ? ' class="on"' : ''}></i>`).join('')}</div>`;
  return `<div class="d3stage"><div class="d3sh"></div><div class="d3t"><div class="d3">${['f1', 'f6', 'f2', 'f5', 'f3', 'f4'].map(c => `<b class="d3c ${c}"></b>`).join('')}${face(1, 'f1')}${face(6, 'f6')}${face(2, 'f2')}${face(5, 'f5')}${face(3, 'f3')}${face(4, 'f4')}</div></div></div>`;
}
function roll3d(st, n, done) {
  const d = st.querySelector('.d3'), sh = st.querySelector('.d3sh'), [ex, ey] = D3_END[n], sx = Math.random() < .5 ? -1 : 1;
  const k = (x, y, tx, ty, sc) => `translate3d(${tx}px,${ty}px,0) rotateX(${x}deg) rotateY(${y}deg)${sc ? ` scale(${sc})` : ''}`;
  const ax = ex + 1080 + 90 * Math.floor(Math.random() * 3), ay = ey + 720 * sx + 90 * Math.floor(Math.random() * 3) * sx;
  const fr = [[0, ax, ay, -120 * sx, -170, 'ease-in'], [.42, ex + 270, ey + 180 * sx, -20 * sx, 0, 'ease-out'], [.6, ex + 90, ey + 60 * sx, 12 * sx, -46, 'ease-in'], [.76, ex + 18, ey + 12 * sx, 6 * sx, 0, 'ease-out'], [.86, ex + 4, ey + 2 * sx, 2 * sx, -10, 'ease-in'], [.94, ex, ey, 0, 0, 'ease-out'], [1, ex, ey, 0, 0]];
  if (!d.animate) { d.style.transform = k(ex, ey, 0, 0); done(); return; }
  d.animate(fr.map(([o, x, y, tx, ty, e]) => ({offset: o, transform: k(x, y, tx, ty), easing: e || 'linear'})), {duration: 1500, fill: 'forwards'});
  sh.animate(fr.map(([o, , , tx, ty, e]) => ({offset: o, transform: `translateX(${tx}px) scale(${1 - Math.min(.65, -ty / 260)})`, opacity: 1 - Math.min(.7, -ty / 240), easing: e || 'linear'})), {duration: 1500, fill: 'forwards'});
  if (S.settings.haptic !== false) [630, 1140, 1410].forEach((t, i) => setTimeout(() => haptic([28, 18, 10][i]), t));
  setTimeout(() => { st.classList.add('land'); done(); }, 1560);
}
function chestSvg(rr, sz, open, empty) { return `<img class="chimg" src="chest/${empty ? 'e' : open ? 'o' : 'c'}${Math.max(0, Math.min(3, rr | 0))}.webp" width="${sz}" height="${sz}" alt="" decoding="async" draggable="false">`; }
/* Bouton du coffre dans l'écran de fin : « Ouvrir ton coffre » tant qu'il est fermé, puis « Coffre ouvert · revoir le butin » */
function chestBtn(c, st) {
  const C = CHR[c.rar], nm = `<b>${esc(T(C[0], C[1]))}</b>`, sty = `--cc:${C[2]}${st ? ';' + st : ''}`;
  return c.open ? `<button class="btn block chbtn done" style="${sty}" data-act="chest-open" data-id="${c.id}">${ic('ccheck', 18)} ${c.broke ? T('Coffre vide (dé raté)', 'Empty chest (dice missed)') : T(`Coffre ${nm} ouvert`, `${nm} chest opened`)}<span class="muted small"> · ${T('revoir le butin', 'see the loot')}</span></button>`
    : `<button class="btn block chbtn" style="${sty}" data-act="chest-open" data-id="${c.id}">🎁 ${T('Ouvrir ton coffre', 'Open your chest')} ${nm}</button>`;
}
function chestBtnSync(c) { document.querySelectorAll('.chbtn[data-id]').forEach(b => { if (b.dataset.id === String(c.id)) { const mb = b.style.marginBottom; b.outerHTML = chestBtn(c, mb ? 'margin-bottom:' + mb : ''); } }); }
function grantRaidChestLoot(chest) {
  const {shards = 0, energy = 0, item} = chest.raidLoot;
  if (!shards && !energy && !item) return;
  const log = S.raidChestLoot ||= {};
  const key = String(chest.id);
  if (Object.hasOwn(log, key)) return;
  log[key] = {week: wkKey(new Date()), day: dkey(new Date()), shards, energy};
  if (shards) matGain('ore', shards);
  if (Object.hasOwn(INV, item || '')) grantChestPotion(chest, item);
}
function grantChestPotion(chest, item) {
  /* 12.134.0 : Coffre plein : la potion attend dans la fenêtre « Coffre plein » (Gear.take) */
  try { const add = () => { if (Object.hasOwn(POT, item)) potAdd(item); else invAdd(item); save(); }, nm = Object.hasOwn(POT, item) ? potName(item) : T(...INV[item].n);
    if (!Gear.take({key: 'p:' + item, nm, pic: Object.hasOwn(POT, item) ? potSvg(item, 46) : invImg(item, 46), add})) (chest.potionWait ||= {})[item] = 1; return; } catch (e) {}
  const added = Object.hasOwn(POT, item) ? potAdd(item) : invAdd(item);
  if (added) return;
  const gold = Math.round(SHOP_P[item] / 2);
  if (goldAdd('c-overflow:' + chest.id + ':' + item, gold)) {
    (chest.potionGold ||= {})[item] = gold;
  }
}
function chestPotionReward(c, id) {
  const potion = Object.hasOwn(POT, id), name = potion ? potName(id) : T(...INV[id].n);
  const image = potion ? potSvg(id, 34) : invImg(id, 34);
  const gold = c.potionGold?.[id];
  if (c.potionWait && c.potionWait[id]) return `<div class="chit">${image}<div><b>${esc(name)}</b><div class="small muted">${T('Coffre plein : vends un objet pour la prendre', 'Chest full: sell an item to take it')}</div></div></div>`;
  return gold ? `<div class="chit gold">${goldIc(34)}<div><b>+${gold} ${T('Or', 'Gold')}</b><div class="small muted">${esc(name)} · ${T('Limite de stock atteinte', 'Stock limit reached')}</div></div></div>`
    : `<div class="chit">${image}<b>+1 ${esc(name)}</b></div>`;
}
function chestOpen(id, fake) {
  if (document.getElementById('chesto')) return;
  const c = fake || (S.chests || []).find(x => x.id === id) || chestsPending()[0]; if (!c) return;
  const C = CHR[c.rar], o = document.createElement('div'); o.id = 'chesto'; o.style.setProperty('--cc', C[2]);
  const source = fake ? T('APERÇU DU COFFRE', 'CHEST PREVIEW')
    : c.dg ? T('DONJON DE LA SEMAINE TERMINÉ', 'WEEKLY DUNGEON CLEARED')
    : c.pr ? T('RECORD BATTU', 'PERSONAL RECORD BROKEN')
    : c.gs ? T('RAVITAILLEMENT DE GUILDE', 'GUILD SUPPLIES')
    : c.shop ? T('ACHAT DU MARCHAND', 'MERCHANT PURCHASE')
    : c.id.startsWith('bday') ? T('RECORD DU JOUR DE TA FÊTE', 'BIRTHDAY PERSONAL RECORD')
    : c.echo || (c.noxp && c.id.endsWith('e') && S.chests.some(x => x.id + 'e' === c.id)) ? T('POTION D’ÉCHO', 'ECHO POTION')
    : T('BUTIN DE SÉANCE', 'WORKOUT LOOT');
  o.innerHTML = `<div class="chw"><button type="button" class="btn sm ch-dismiss" aria-label="${T('Garder le coffre en attente', 'Keep chest pending')}" ${c.open || c.dice || c.broke ? 'hidden disabled' : ''}>×</button><div class="sysh" style="color:var(--cc)">[ ${source} ]</div><div class="chtt">${T('COFFRE', 'CHEST')} ${esc(T(C[0], C[1])).toUpperCase()}</div>
    <div class="chbox${c.open ? ' open' : ''}${c.broke ? ' broke' : ''}">${chestSvg(c.rar, 230, c.open, c.broke)}</div><div class="chrew"></div><div class="muted small chhint">${c.open ? '' : T('Touche le coffre pour l\'ouvrir', 'Tap the chest to open it')}</div><div class="chdice"></div></div>`;
  document.body.appendChild(o);
  const dismiss = o.querySelector('.ch-dismiss');
  const lockDismiss = () => { dismiss.disabled = true; dismiss.hidden = true; };
  dismiss.addEventListener('click', () => {
    if (dismiss.disabled || c.open || c.dice) return;
    o.remove();
    if (!fake) toast(T('Coffre gardé en attente', 'Chest kept pending'));
  });
  const show = () => {
    o.querySelector('.chrew').innerHTML = c.broke ? `<div class="chit"><span>${diceSvg(c.dice || 1, 34)}</span><div><b>${T('Le coffre est vide', 'The chest is empty')}</b><div class="small muted">${T(`Le dé a fait ${c.dice || 1} : le trésor s'est envolé. Le prochain sera le bon!`, `The dice rolled ${c.dice || 1}: the treasure vanished. Next one's yours!`)}</div></div></div>
      <button class="btn primary" data-act="chest-close" style="margin-top:14px;min-width:200px">${T('Dommage', 'Oh well')}</button>${chestsPending().length ? `<button class="btn" data-act="chest-next" style="margin-top:8px;min-width:200px">🎁 ${T('Coffre suivant', 'Next chest')} (${chestsPending().length})</button>` : ''}` : `${c.dice ? `<div class="small" style="color:var(--cc);font-weight:700">${c.miss ? (c.back ? T(`Quitte ou double raté (${c.dice}) : coffre revenu à son rang d'origine`, `Double or nothing missed (${c.dice}): chest back to its starting rank`) : c.lost ? (c.xp ? T(`Dé raté (${c.dice}) : le bonus d'XP est perdu, le reste est à toi`, `Dice missed (${c.dice}): the XP bonus is lost, the rest is yours`) : T(`Dé raté (${c.dice}) : ton coffre reste tel quel`, `Dice missed (${c.dice}): your chest stays as it is`)) : T(`Dé raté (${c.dice}), mais ta potion de garde a protégé ton coffre`, `Dice missed (${c.dice}), but your guard potion saved your chest`)) : T(`Le dé a fait ${c.dice}!`, `The dice rolled ${c.dice}!`)}</div>` : ''}${c.xp > 0 ? `<div class="chit gold"><span>✨</span><div><b>+${c.xp} XP</b><div class="small muted">${T('Bonus du coffre', 'Chest bonus')}</div></div></div>` : ''}
      ${c.mats ? `<div class="chit">${ic('package', 24)}<b>${T(`+${c.mats} éclats de forge, +${c.mats} bois, +${c.mats} herbes`, `+${c.mats} forge shards, +${c.mats} wood, +${c.mats} herbs`)}</b></div>` : ''}
      ${c.gfd ? `<div class="chit">${gfImg(c.gfd[0], 34)}<div><b>${esc(gfTxt(c.gfd))}</b><div class="small muted">${T(`Pour tes familiers de la famille ${GF_FAM[c.gfd[0]].n[0]}, à la Garde du Refuge`, `For your ${GF_FAM[c.gfd[0]].n[1]} family familiars, in Guarding the Refuge`)}</div></div></div>` : ''}
      ${c.raidLoot?.shards ? `<div class="chit">${ic('hammer', 24)}<b>${T(`+${c.raidLoot.shards} éclats de forge`, `+${c.raidLoot.shards} forge shards`)}</b></div>` : ''}
      ${c.raidLoot?.energy ? `<div class="chit">${ic('zap', 24)}<b>${T('+2 énergie de raid · cette semaine', '+2 raid energy · this week')}</b></div>` : ''}
      ${c.raidLoot?.item && Object.hasOwn(INV, c.raidLoot.item) ? chestPotionReward(c, c.raidLoot.item) : ''}
      ${c.gear && c.gear.it ? `<div class="chit"><span>${Gear.art(c.gear.it, 34)}</span><div><b>${esc(Gear.name(c.gear.it))} ${Gear.tag(c.gear.it)}</b><div class="small muted">${c.gear.wait ? T('Coffre plein : vends un objet pour le prendre', 'Chest full: sell an item to take it') : c.gear.sold ? T(`Sac plein : vendu ${c.gear.sold} Or`, `Bag full: sold for ${c.gear.sold} Gold`) : T('Rangé dans ton Coffre', 'Stored in your Chest')}</div></div></div>` : ''}
      ${c.gold ? `<div class="chit gold"><span>${goldIc(34)}</span><div><b>+${c.gold} ${T('Or', 'Gold')}</b><div class="small muted">${T('Pour le marchand ambulant', 'For the wandering merchant')}</div></div></div>` : ''}
      ${c.key ? `<div class="small" style="color:var(--cc);font-weight:700">${T('Clé dorée utilisée : coffre au moins Rare', 'Golden key used: at least a Rare chest')}</div>` : ''}
      ${c.pot && Object.hasOwn(POT, c.pot) ? chestPotionReward(c, c.pot) : ''}
      <button class="btn primary" data-act="chest-close" style="margin-top:14px;min-width:200px">${T('Super!', 'Great!')}</button>${chestsPending().length ? `<button class="btn" data-act="chest-next" style="margin-top:8px;min-width:200px">🎁 ${T('Coffre suivant', 'Next chest')} (${chestsPending().length})</button>` : ''}`;
    o.querySelector('.chrew').classList.add('in');
  };
  if (c.open) { show(); return; }
  let rolling = false, sel = '', gd = false;
  const dz = o.querySelector('.chdice'), has = k => fake || potN(k) > 0;
  const needOf = () => Math.max(2, DICE_NEED[c.rar] - (sel && POT[sel] ? POT[sel].b | 0 : 0) - (moonOn() ? 1 : 0));
  const diceUi = () => {
    if ((c.dice && !c.again) || c.rar >= 3) { dz.innerHTML = ''; return; }
    const need = needOf(), av = POT_K.filter(k => POT[k].b && has(k)), guard = !!(sel && POT[sel].g), ag = !!c.again;   /* 12.275.0 : Grand élixir de chance et Élixir du gardien */
    dz.innerHTML = `<div class="chdq"><b>${ag ? T('Quitte ou double', 'Double or nothing') : T('Tente ta chance', 'Try your luck')}</b>${ag ? `<div class="small" style="color:#f8cf4a;font-weight:700">${T(`Si tu rates, il redevient ${esc(CHR[c.orig.rar][0])}`, `If you miss, it goes back to ${esc(CHR[c.orig.rar][1])}`)}${guard ? T(' (sauf avec ta potion)', ' (unless you use your potion)') : ''}</div>` : ''}${moonOn() ? `<div class="small" style="color:#c4b5fd;font-weight:700">${T('Lune de chance : +1 au dé ce week-end', 'Luck moon: +1 to the dice this weekend')}</div>` : ''}<div class="small muted">${T(`Lance le dé : avec ${needTxt(need)}, ton coffre devient ${esc(CHR[c.rar + 1][0])}. ${guard ? 'Sinon ta potion protège ton coffre : tu ne perds rien.' : ag ? '' : c.xp ? 'Sinon tu perds son bonus d\'XP, mais tu gardes l\'Or et le reste.' : 'Sinon il reste tel quel : tu ne perds rien.'}`, `Roll the dice: on ${needTxt(need)}, your chest becomes ${esc(CHR[c.rar + 1][1])}. ${guard ? 'Otherwise your potion protects your chest: you lose nothing.' : ag ? '' : c.xp ? 'Otherwise you lose its XP bonus, but keep the Gold and the rest.' : 'Otherwise it stays as it is: you lose nothing.'}`)}</div>
      ${fake || (+S.gdie || 0) > 0 ? `<button class="chpot${gd ? ' on' : ''}" data-gdie style="--pc:#f8cf4a;margin-top:8px"><span class="gdie">${diceSvg(6, 30)}</span><span><b>${T('Dé doré', 'Golden die')}</b><small>${T('Si tu rates, il est relancé une fois', 'If you miss, it rerolls once')}${fake ? '' : ' · ×' + S.gdie}</small></span></button>` : ''}
      ${av.length ? `<div class="chpots">${av.map(k => `<button class="chpot${sel === k ? ' on' : ''}" data-pot="${k}" style="--pc:${POT[k].c}">${potSvg(k, 36)}<span><b>${esc(potName(k))}</b><small>${esc(T(POT[k].d[0], POT[k].d[1]))}${fake ? '' : ' · ×' + potN(k)}</small></span></button>`).join('')}</div>` : `<div class="small muted" style="margin-top:6px;font-size:11.5px">${T('Les potions servent maintenant dans le Puits des Runes : tu en choisis une avant de descendre.', 'Potions are now used in the Rune Well: you pick one before descending.')}</div>`}
      <button class="btn sm" data-dice style="margin-top:8px">${diceSvg(6, 20)} ${sel ? T('Boire et lancer', 'Drink and roll') : T('Lancer le dé', 'Roll the dice')}</button></div>`;
  };
  diceUi();
  dz.addEventListener('click', e => {
    const pb = e.target.closest('[data-pot]'); if (pb && !rolling && (!c.dice || c.again)) { sel = sel === pb.dataset.pot ? '' : pb.dataset.pot; diceUi(); return; }
    if (e.target.closest('[data-again]') && !rolling) { sel = ''; gd = false; diceUi(); return; }
    if (e.target.closest('[data-gdie]') && !rolling && (!c.dice || c.again)) { gd = !gd; diceUi(); return; }
    if (!e.target.closest('[data-dice]') || rolling || c.open || (c.dice && !c.again)) return; rolling = true; lockDismiss(); useMark('dice');
    if (!c.orig) c.orig = {rar: c.rar, xp: c.xp, gold: c.gold, pot: c.pot, raidLoot: c.raidLoot || {}}; const again = !!c.again; c.again = 0; delete c.miss; delete c.guard; delete c.lost; delete c.back;
    const need = needOf(), used = sel && has(sel) ? sel : ''; if (used && !fake) pots()[used] = Math.max(0, potN(used) - 1);
    const gUse = gd && (fake || (+S.gdie || 0) > 0); if (gUse && !fake) S.gdie = Math.max(0, +S.gdie - 1); const n0 = 1 + Math.floor(Math.random() * 6), n = gUse && n0 < need ? 1 + Math.floor(Math.random() * 6) : n0, win = n >= need; c.dice = n; if (!fake) { S.d1 = n === 1 ? (+S.d1 || 0) + 1 : 0; if (S.d1 >= 3) { S.d1 = 0; potAdd('luck'); secretGet('dice', T('Trois 1 de suite… Barnabé, ému, te glisse une Fiole de chance. Titre secret : Maudit des dés.', 'Three 1s in a row… Barnaby, moved, slips you a Luck vial. Secret title: Dice-cursed.')); } } if (used) c.potU = used; const rr = gUse && n0 < need ? n0 : 0;
    if (win) {
      const keptPotion = c.pot;
      chestFill(c, c.rar + 1);
      if (keptPotion && !c.pot) c.pot = keptPotion;
      if (c.rar < 3) c.again = 1;
    }
    if (!win) { c.miss = 1; if (used && POT[used].g) c.guard = 1; else if (again) { Object.assign(c, {rar: c.orig.rar, xp: c.orig.xp, gold: c.orig.gold, pot: c.orig.pot, raidLoot: c.orig.raidLoot || {}}); c.back = 1; } else { c.lost = 1; c.xp = 0; } } if (!fake) { save(); saveLocal(true); } // économie v2 : un dé raté ne vide plus le coffre, il retire seulement son bonus d'XP
    dz.innerHTML = dice3d(); const st = dz.firstChild, hn = o.querySelector('.chhint'); hn.style.visibility = 'hidden'; setTimeout(() => { hn.style.visibility = ''; }, 2300);
    roll3d(st, n, () => {
      setTimeout(() => {
        const pl = (used && POT[used].b ? ` <span class="small muted">(${T(`il fallait ${needTxt(need)} avec ta potion`, `you needed ${needTxt(need)} with your potion`)})</span>` : '') + (rr ? `<div class="small" style="color:#f8cf4a;font-weight:700">${T(`Dé doré : ${rr} raté, relancé → ${n}`, `Golden die: ${rr} missed, rerolled → ${n}`)}</div>` : '');
        if (win) { const C2 = CHR[c.rar]; o.style.setProperty('--cc', C2[2]); o.querySelector('.chtt').textContent = `${T('COFFRE', 'CHEST')} ${T(C2[0], C2[1]).toUpperCase()}`; o.querySelector('.chbox').innerHTML = chestSvg(c.rar, 230, false); confetti(90); if (S.settings.haptic !== false) haptic([30, 40, 80]);
          dz.innerHTML = `<div class="chdq"><b style="color:var(--cc)">${n}! ${T(`Ton coffre devient ${esc(C2[0])}`, `Your chest becomes ${esc(C2[1])}`)}</b>${pl}${c.again ? `<button class="btn sm" data-again style="margin-top:8px">${diceSvg(6, 18)} ${T(`Quitte ou double : viser ${esc(CHR[c.rar + 1][0])}`, `Double or nothing: go for ${esc(CHR[c.rar + 1][1])}`)}</button><div class="small muted" style="margin-top:4px">${T(`Si tu rates, il redevient ${esc(CHR[c.orig.rar][0])}. Ou touche le coffre pour l'ouvrir.`, `Miss and it goes back to ${esc(CHR[c.orig.rar][1])}. Or tap the chest to open it.`)}</div>` : ''}</div>`; }
        else if (c.back) { const C0 = CHR[c.rar]; o.style.setProperty('--cc', C0[2]); o.querySelector('.chtt').textContent = `${T('COFFRE', 'CHEST')} ${T(C0[0], C0[1]).toUpperCase()}`; o.querySelector('.chbox').innerHTML = chestSvg(c.rar, 230, false); if (S.settings.haptic !== false) haptic([80, 40, 80]); dz.innerHTML = `<div class="chdq"><b>${n}. ${T('Raté!', 'Missed!')}</b>${pl}<div class="small muted">${T(`Quitte ou double perdu : ton coffre redevient ${esc(C0[0])}, comme au départ. Touche-le pour l'ouvrir.`, `Double or nothing lost: your chest is back to ${esc(C0[1])}, as it started. Tap it to open.`)}</div></div>`; }
        else if (c.guard) { if (S.settings.haptic !== false) haptic([80, 40, 80]); dz.innerHTML = `<div class="chdq"><b>${n}. ${T('Raté!', 'Missed!')}</b>${pl}<div class="small muted">${T(`Ta potion protège ton trésor : ton coffre reste ${esc(CHR[c.rar][0])}, sans rien perdre.`, `Your potion protects your chest: it stays ${esc(CHR[c.rar][1])}, losing nothing.`)}</div></div>`; }
        else if (c.lost) { if (S.settings.haptic !== false) haptic([80, 40, 80]); dz.innerHTML = `<div class="chdq"><b>${n}. ${T('Raté!', 'Missed!')}</b>${pl}<div class="small muted">${(c.xp ? T(`Le bonus d'XP s'envole, mais ton coffre ${esc(CHR[c.rar][0])} garde son Or et le reste. Touche-le pour l'ouvrir.`, `The XP bonus flies away, but your ${esc(CHR[c.rar][1])} chest keeps its Gold and the rest. Tap it to open.`) : T(`Ton coffre ${esc(CHR[c.rar][0])} reste tel quel. Touche-le pour l'ouvrir.`, `Your ${esc(CHR[c.rar][1])} chest stays as it is. Tap it to open.`))}</div></div>`; }
        else { const bx = o.querySelector('.chbox'); bx.innerHTML = chestSvg(c.rar, 230, true, true); bx.classList.add('open', 'broke'); o.querySelector('.chhint').textContent = ''; dz.innerHTML = ''; if (S.settings.haptic !== false) haptic([80, 40, 80]); if (!fake) { RC = {}; DV++; try { chestBtnSync(c); } catch (e) {} } show(); }
        if (dz.innerHTML && !dz.contains(st)) { st.classList.remove('land'); dz.prepend(st); }
        rolling = false; }, 650);
    });
  });
  o.querySelector('.chbox').addEventListener('click', () => {
    if (c.open || rolling) return; lockDismiss(); dz.innerHTML = ''; c.open = true; if (!fake) { if (c.pot && Object.hasOwn(POT, c.pot)) grantChestPotion(c, c.pot); if (c.gold) goldAdd('c' + c.id, c.gold);
      if (c.raidLoot && !c.broke) grantRaidChestLoot(c);
      if (GAME() && !c.broke && !c.shop && !c.mats) { const n = CHEST_MATS[Math.max(0, Math.min(3, c.rar | 0))]; c.mats = n; ['ore', 'wood', 'herb'].forEach(m => matGain(m, n)); } /* 12.64.0 : chaque coffre gagné donne aussi des matériaux (pas les coffres achetés : les matériaux ne s'achètent pas) */
      gfChest(c); /* nourriture de la Garde (nourriture.js) */
      if (c.gi && !c.broke && !c.gear && GAME()) try { const it = RuneliftV2.rollItem(Math.random, {il: Math.max(1, hunter().lvl), weights: RuneliftV2.CHEST_GEAR[Math.max(0, Math.min(3, c.rar | 0))]}), got = Gear.give(it, ['du coffre', 'from the chest']); if (got) c.gear = {it, ...(got.wait ? {wait: 1} : got.sold ? {sold: got.sold} : {id: got.id})}; } catch (e) {}
      if (!c.shop && c.xp > 0) giveXp('chest', c.id, c.xp); /* économie v2 : un coffre acheté ne donne pas d'XP */ RC = {}; DV++; save(); saveLocal(true); try { chestBtnSync(c); } catch (e) {} }
    const bx = o.querySelector('.chbox'); bx.innerHTML = chestSvg(c.rar, 230, true); bx.classList.add('open'); o.querySelector('.chhint').textContent = '';
    if (S.settings.haptic !== false) haptic([40, 60, 120]); setTimeout(() => { confetti(c.rar >= 2 ? 160 : 90); show(); }, 450);
  });
}
