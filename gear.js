/* Runelift 2.0, Phase 3 : l'équipement du héros (armes de butin, armures, anneaux), le butin et l'écran « Équipement ».
   Les règles pures (raretés, types d'armes, effets, tables de butin, revente, recyclage) sont dans runelift-v2.js.
   Ce fichier utilise les outils de index.html (T, ic, modal, S, save…) : il ne s'exécute qu'après leur chargement. */
const Gear = (() => {
  const V2 = RuneliftV2;
  const SLOTS = ['weapon', 'armor', 'ring'];
  const SLOT_N = {weapon: ['Arme', 'Weapon'], armor: ['Armure', 'Armour'], ring: ['Anneau', 'Ring']};
  const SLOT_IC = {weapon: 'sword', armor: 'shield', ring: 'ring'};
  const ARM_IC = 'shield', RING_IC = 'ring';
  const heroLv = () => { try { return hunter().lvl; } catch (e) { return 1; } };
  const I = () => invSt();
  const rarOf = it => Math.max(0, Math.min(4, +((it && it.r) || 0)));
  const rarName = r => T(...V2.RAR[r].n), rarCol = r => V2.RAR[r].c;
  /* Nom d'un objet : sous-type d'arme, ou nom d'armure / d'anneau */
  function name(it) {
    if (!it) return '';
    if (it.t && V2.WTYPE[it.t]) { const W = V2.WTYPE[it.t]; return T(...(W.n[+it.s || 0] || W.n[0])); }
    const g = V2.GEAR[it.k]; return g ? T(...g.n) : '?';
  }
  const fullName = it => `${name(it)}${+it.lv ? ` +${it.lv}` : ''}`;
  const icon = it => it && it.t ? (V2.WTYPE[it.t] || {}).ic || 'sword' : V2.slotOf(it) === 'armor' ? ARM_IC : RING_IC;
  /* Case de l'objet : couleur de la rareté, icône du type, niveau d'amélioration */
  const art = (it, sz = 40) => { css(); return `<span class="grart r${rarOf(it)}" style="--rc:${rarCol(rarOf(it))};width:${sz}px;height:${sz}px">${ic(icon(it), Math.round(sz * .52))}${+it.lv ? `<b>+${it.lv}</b>` : ''}</span>`; };
  const tag = it => { css(); return `<span class="grtag" style="--rc:${rarCol(rarOf(it))}">${esc(rarName(rarOf(it)))}</span>`; };
  const pc = v => { const n = Math.round(v * 1000) / 10; return (Number.isInteger(n) ? String(n) : n.toFixed(1)).replace('.', isEN() ? '.' : ','); };
  /* Effets lisibles d'un objet (mêmes chiffres que ceux appliqués au combat) */
  function fxLines(it, rec) {
    const f = V2.itemFx(it), out = [];
    if (f.wb && !rec) out.push(T(`+${pc(f.wb)} % de dégâts d’arme (Donjon et raid)`, `+${pc(f.wb)}% weapon damage (Dungeon and raid)`));
    if (f.dmg) out.push(T(`+${pc(f.dmg)} % de dégâts au Donjon`, `+${pc(f.dmg)}% damage in the Dungeon`));
    if (f.brk) out.push(T(`Tes coups ignorent ${pc(f.brk)} % de la Garde`, `Your hits ignore ${pc(f.brk)}% of Guard`));
    if (f.crit) out.push(T(`+${pc(f.crit)} % de critique`, `+${pc(f.crit)}% crit`));
    if (f.first) out.push(T('1er coup de chaque combat : critique', '1st hit of each fight: critical'));
    if (f.bleed) out.push(T(`Saignement ${f.bleed} sur ton 1er coup de chaque combat`, `Bleed ${f.bleed} on your 1st hit of each fight`));
    if (f.poison) out.push(T(`Poison +${f.poison} avec ta compétence d’arme`, `Poison +${f.poison} with your weapon skill`));
    if (f.hp) out.push(T(`+${pc(f.hp)} % de PV max au Donjon`, `+${pc(f.hp)}% max HP in the Dungeon`));
    if (f.parry) out.push(T(`+${pc(f.parry)} % de Bouclier sur tes Parades`, `+${pc(f.parry)}% Shield on your Parries`));
    if (f.pay) out.push(T(`+${pc(f.pay)} % d’Or en fin de run du Donjon`, `+${pc(f.pay)}% Gold at the end of a Dungeon run`));
    return out;
  }
  const typeLine = it => it.t ? `${T(...V2.WTYPE[it.t].g)} · ${T(`niv. d’objet ${it.il || 1}`, `item lv. ${it.il || 1}`)}` : `${T(...SLOT_N[V2.slotOf(it)])} · ${T(`niv. d’objet ${it.il || 1}`, `item lv. ${it.il || 1}`)}`;
  /* L'arme de l'Arsenal équipée, vue comme un objet (type selon l'exercice, rareté selon le rang) */
  function recOf(w) {
    if (!w || w.loot) return null;
    let el = ''; try { el = wpInfo(w).el || ''; } catch (e) {}
    return V2.recItem({el, rk: w.rk, fl: w.fl != null ? w.fl : fgLv(w.name)}, heroLv());
  }
  /* Arme de butin équipée, sous la forme qu'attendent le raid et la fiche du héros (eqCur) */
  function eqLoot(id) {
    const it = I().weapons[id]; if (!it || !V2.WTYPE[it.t]) return null;
    const f = V2.itemFx(it), W = V2.WTYPE[it.t];
    return {name: name(it), key: id, loot: 1, item: it, el: W.el, rk: 'EDCBAS'[Math.min(5, rarOf(it) + 1)], fl: +it.lv || 0, bon: f.wb || 0};
  }
  /* Objet d'un emplacement porté : {id, it, rec?} */
  function worn(slot) {
    const id = I().equipped[slot]; if (!id) return null;
    if (slot === 'weapon') {
      const L = I().weapons[id]; if (L && L.t) return {id, it: L};
      const w = typeof eqCur === 'function' ? eqCur() : null; const r = recOf(w);
      return r ? {id, it: r, rec: w} : null;
    }
    const it = I()[V2.bagOf(slot)][id]; return it && V2.GEAR[it.k] ? {id, it} : null;
  }
  const items = slot => V2.itemsOf(S).filter(x => !slot || x.slot === slot).sort((a, b) => rarOf(b.it) - rarOf(a.it) || (+b.it.il || 0) - (+a.it.il || 0) || (+b.it.lv || 0) - (+a.it.lv || 0) || (+b.it.at || 0) - (+a.it.at || 0));
  const isWorn = id => Object.values(I().equipped).includes(id);
  const nameOfId = id => { if (!id) return ''; for (const bag of ['weapons', 'armors', 'rings']) { const it = I()[bag][id]; if (it && (it.t || V2.GEAR[it.k])) return fullName(it); } const w = shadowArmy().find(x => norm(x.name) === id); return w ? w.name : ''; };
  const exists = id => !!id && (['armors', 'rings'].some(b => I()[b][id]) || !!(I().weapons[id] && I().weapons[id].t) || shadowArmy().some(x => norm(x.name) === id));

  /* ---------- Butin ---------- */
  /* Ajoute un objet au sac ; sac plein : vendu tout de suite. Rend {id, it} ou {it, sold}. */
  function give(it, why) {
    const r = V2.addItem(S, it, uid());
    if (!r) return null;
    if (r.sold) goldAdd(null, r.sold);
    save();
    const msg = r.sold ? T(`Sac plein : ${name(it)} (${rarName(rarOf(it))}) vendu ${r.sold} Or`, `Bag full: ${name(it)} (${rarName(rarOf(it))}) sold for ${r.sold} Gold`)
      : T(`Butin${why ? ' ' + why[0] : ''} : ${name(it)} (${rarName(rarOf(it))})`, `Loot${why ? ' ' + why[1] : ''}: ${name(it)} (${rarName(rarOf(it))})`);
    try { (typeof notice === 'function' ? notice : toast)(msg); } catch (e) {}
    return r.sold ? {it, sold: r.sold} : {id: r.id, it};
  }
  /* Fin de run du Donjon : 1 objet garanti si le Boss tombe (35 % d'en avoir un 2e), sinon une chance selon les combats gagnés ;
     Mode Infini : 1 objet de plus tous les 3 étages (3 au plus). Le Palier améliore les raretés. Aucun butin en run de test. */
  function dungeon(r) {
    if (!r || r.test || !GAME()) return [];
    const rng = Math.random, lv = heroLv(), out = [], tier = r.tier || 1;
    const roll = w => { const x = give(V2.rollItem(rng, {il: V2.dropIl(rng, lv), weights: V2.tierShift(w, tier)}), ['du Donjon', 'from the Dungeon']); if (x) out.push(x); };
    if (r.bossDown) { roll(V2.LOOT.dungeonWin); if (rng() < .35) roll(V2.LOOT.dungeonWin); }
    else if (rng() < Math.min(.6, (r.stats && r.stats.wins || 0) * .06)) roll(V2.LOOT.dungeonLoss);
    for (let k = 0; k < Math.min(3, Math.floor((r.infWins || 0) / 3)); k++) roll(V2.LOOT.endless);
    return out;
  }
  /* Raid vaincu : 1 objet Rare ou mieux */
  function raid() { if (!GAME()) return null; const rng = Math.random; return give(V2.rollItem(rng, {il: V2.dropIl(rng, heroLv()) + 2, weights: V2.LOOT.raid}), ['du raid', 'from the raid']); }

  /* ---------- Écran Équipement ---------- */
  const row = (a, title, sub, right = '', attrs = '') => `<div class="grrow"${attrs}>${a}<div class="grrt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>${right}</div>`;
  const slotArt = slot => `<span class="grart gremp" style="width:40px;height:40px">${ic(SLOT_IC[slot], 20)}</span>`;
  let tab = 'all';
  function view() {
    const W = worn('weapon'), wRec = W && W.rec;
    const top = SLOTS.map(slot => {
      const x = worn(slot);
      if (!x) return row(slotArt(slot), `${T(...SLOT_N[slot])} : ${T('aucun', 'none')}`, slot === 'weapon' ? T('Une arme de ton Arsenal ou de ton butin.', 'A weapon from your Arsenal or your loot.') : T('Gagne-en au Donjon, au raid ou à la Forge.', 'Earn some in the Dungeon, the raid or at the Forge.'), `<button class="btn sm" data-act="gr-tab" data-gt="${slot}">${T('Choisir', 'Pick')}</button>`);
      const a = x.rec ? (typeof wpArt === 'function' ? wpArt(x.rec, 40) : art(x.it)) : art(x.it);
      const title = `${esc(x.rec ? x.rec.name + (x.it.lv ? ` +${x.it.lv}` : '') : fullName(x.it))} ${tag(x.it)}`;
      return row(a, title, esc([typeLine(x.it), ...fxLines(x.it, !!x.rec)].join(' · ')), `<button class="btn sm" data-act="gr-item" data-id="${esc(x.id)}">${T('Voir', 'View')}</button>`);
    }).join('');
    const L = items(tab === 'all' ? '' : tab), n = V2.itemsOf(S).length;
    const tabs = [['all', T('Tout', 'All')], ['weapon', T('Armes', 'Weapons')], ['armor', T('Armures', 'Armour')], ['ring', T('Anneaux', 'Rings')]].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-act="gr-tab" data-gt="${k}">${l}</button>`).join('');
    const list = L.length ? L.map(x => row(art(x.it), `${esc(fullName(x.it))} ${tag(x.it)}${isWorn(x.id) ? ` <span class="gron">${T('porté', 'worn')}</span>` : ''}`, esc(typeLine(x.it)), `<button class="btn sm${isWorn(x.id) ? '' : ' primary'}" data-act="gr-item" data-id="${esc(x.id)}">${T('Voir', 'View')}</button>`)).join('')
      : `<p class="small muted grp0">${T('Rien ici pour l’instant. Le Donjon, le raid et la Forge donnent de l’équipement.', 'Nothing here yet. The Dungeon, the raid and the Forge give gear.')}</p>`;
    const ars = tab === 'all' || tab === 'weapon' ? `<button class="btn block" style="margin-top:8px" data-act="gr-arsenal">${ic('dumbbell', 16)} ${T('Arsenal : les armes de tes records', 'Arsenal: your record weapons')}${wRec ? '' : ''}</button>` : '';
    return `<div class="grhd">${ic('package', 22)}<h2>${T('Équipement', 'Gear')}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>
      <div class="grsec"><h3>${T('Porté', 'Worn')}</h3>${top}</div>
      <div class="grsec"><h3>${T(`Sac (${n}/${V2.BAG_MAX})`, `Bag (${n}/${V2.BAG_MAX})`)}</h3><div class="grtabs" role="tablist">${tabs}</div>${list}${ars}</div>`;
  }
  function open(slot) { css(); tab = slot || 'all'; modal(view(), {id: 'gear'}); }
  /* Remet à jour l'écran Équipement et le bâtiment du Village ouverts, sans empiler de fenêtres */
  function refresh() {
    const g = document.getElementById('gear'); if (g) { g.innerHTML = view(); try { iconize(g); } catch (e) {} }
    try { Village.refresh(); } catch (e) {}
  }
  const closeSheet = () => { const t = modals[modals.length - 1]; if (t && t.querySelector('#gearit')) closeModal(); };
  /* Fiche d'un objet : effets, comparaison avec l'objet porté, équiper, améliorer, vendre, recycler */
  function sheet(id) { css(); const h = sheetHtml(id); if (h) modal(h, {id: 'gearit'}); }
  function sheetHtml(id) {
    const x = items().find(y => y.id === id) || (() => { const w = worn('weapon'); return w && w.id === id ? {id, slot: 'weapon', it: w.it, rec: w.rec} : null; })();
    if (!x) return '';
    const F = V2.fx(S), on = isWorn(id), cur = worn(x.slot), lv = +x.it.lv || 0, cap = Math.min(10, F.forgeCap);
    const up = V2.upCost(lv, F.forgeDisc), canUp = !x.rec && lv < cap && Object.entries(up).every(([k, n]) => (k === 'gold' ? goldN() : matN(k)) >= n);
    const cmp = !on && cur ? `<div class="grcmp"><small>${T('À la place de', 'Instead of')} : <b>${esc(cur.rec ? cur.rec.name : fullName(cur.it))}</b> ${tag(cur.it)}</small><small>${esc(fxLines(cur.it, !!cur.rec).join(' · ') || '—')}</small></div>` : '';
    const rec = F.recycle && !x.rec ? V2.recycleMats(x.it, F.recycle) : null, recTxt = rec ? Object.entries(rec).map(([k, n]) => `${n} ${esc(matName(k, n))}`).join(', ') : '';
    const W = x.it.t ? V2.WTYPE[x.it.t] : null;
    return `<div class="grhd">${art(x.it, 48)}<h2>${esc(x.rec ? x.rec.name : name(x.it))}${lv ? ` +${lv}` : ''}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>
      <p class="grp0">${tag(x.it)} <span class="small muted">${esc(typeLine(x.it))}${x.rec ? ' · ' + T('Arsenal (record)', 'Arsenal (record)') : ''}</span></p>
      ${W ? `<p class="small muted grp0">${esc(T(...W.d))}</p>` : ''}
      <ul class="grfx">${fxLines(x.it, !!x.rec).map(l => `<li>${esc(l)}</li>`).join('') || `<li>${T('Aucun effet', 'No effect')}</li>`}</ul>
      ${x.rec ? `<p class="small muted grp0">${T('Sa puissance suit ton niveau, son rang de record et la Forge. Ses dégâts d’arme viennent de ton record.', 'Its power follows your level, its record rank and the Forge. Its weapon damage comes from your record.')}</p>` : ''}
      ${cmp}
      <div class="grbtns">
        ${on ? `<button class="btn" data-act="gr-off" data-slot="${x.slot}">${T('Retirer', 'Unequip')}</button>` : `<button class="btn primary" data-act="gr-on" data-id="${esc(id)}" data-slot="${x.slot}">${T('Équiper', 'Equip')}</button>`}
        ${x.rec ? '' : lv >= 10 ? '' : !F.forgeCap ? `<button class="btn" disabled>${ic('lock', 14)} ${T('Forge à construire', 'Build the Forge')}</button>` : lv >= cap ? `<button class="btn" disabled>${T(`Forge : max +${cap}`, `Forge: max +${cap}`)}</button>`
          : `<button class="btn${canUp ? '' : ''}" data-act="gr-up" data-id="${esc(id)}" ${canUp ? '' : 'disabled'}>${ic('hammer', 14)} +${lv + 1} · ${up.ore} ${ic('pickaxe', 12)} ${up.gold} ${goldIc(12)}</button>`}
        ${x.rec ? `<button class="btn" data-act="gr-arsenal">${ic('hammer', 14)} ${T('Forger à l’Arsenal', 'Forge in the Arsenal')}</button>` : on ? '' : `<button class="btn" data-act="gr-sell" data-id="${esc(id)}">${ic('coins', 14)} ${T(`Vendre ${V2.sellValue(x.it)} Or`, `Sell ${V2.sellValue(x.it)} Gold`)}</button>`}
        ${!x.rec && !on && rec && recTxt ? `<button class="btn" data-act="gr-recy" data-id="${esc(id)}">${ic('recycle', 14)} ${T('Recycler', 'Recycle')} : ${recTxt}</button>` : ''}
      </div>
      ${!x.rec && !on && !F.recycle ? `<p class="small muted grp0">${T('Le recyclage s’ouvre avec la Forge du Village niveau 2.', 'Recycling opens with the Village Forge at level 2.')}</p>` : ''}`;
  }
  /* Choix rapide d'une arme : butin et Arsenal */
  function act(a, b) {
    const id = b.dataset.id, E = I().equipped;
    switch (a) {
      case 'gr-open': open(b.dataset.slot || ''); break;
      case 'gr-tab': tab = b.dataset.gt || 'all'; if (document.getElementById('gear')) refresh(); else open(tab); break;
      case 'gr-item': sheet(id); break;
      case 'gr-arsenal': closeAll(); eqOpen(); break;
      case 'gr-on': {
        const slot = b.dataset.slot; if (!SLOTS.includes(slot) || !exists(id)) break;
        E[slot] = id; save(); RC = {}; closeSheet(); refresh(); toast(T('Équipé', 'Equipped')); break;
      }
      case 'gr-off': { const slot = b.dataset.slot; if (!SLOTS.includes(slot)) break; E[slot] = ''; save(); RC = {}; closeSheet(); refresh(); toast(T('Retiré', 'Removed')); break; }
      case 'gr-up': {
        const x = items().find(y => y.id === id); if (!x) break;
        const F = V2.fx(S), lv = +x.it.lv || 0, c = V2.upCost(lv, F.forgeDisc);
        if (lv >= Math.min(10, F.forgeCap) || !Object.entries(c).every(([k, n]) => (k === 'gold' ? goldN() : matN(k)) >= n)) break;
        S.gold = goldN() - c.gold; matAdd('ore', -c.ore); x.it.lv = lv + 1; save(); RC = {};
        try { sfx('hammer'); } catch (e) {}
        const el = document.getElementById('gearit'); if (el) { el.innerHTML = sheetHtml(id); try { iconize(el); } catch (e) {} }
        refresh(); toast(fullName(x.it)); break;
      }
      case 'gr-sell': {
        const x = items().find(y => y.id === id); if (!x || isWorn(id)) break;
        const g = V2.sellValue(x.it);
        if (!ask(T(`Vendre ${fullName(x.it)} pour ${g} Or ?`, `Sell ${fullName(x.it)} for ${g} Gold?`))) break;
        if (!V2.removeItem(S, id)) break;
        goldAdd(null, g); save(); RC = {}; closeSheet(); refresh(); toast(T(`+${g} Or`, `+${g} Gold`)); break;
      }
      case 'gr-recy': {
        const x = items().find(y => y.id === id), F = V2.fx(S); if (!x || isWorn(id) || !F.recycle) break;
        const m = V2.recycleMats(x.it, F.recycle), txt = Object.entries(m).map(([k, n]) => `${n} ${matName(k, n)}`).join(', ');
        if (!txt || !ask(T(`Recycler ${fullName(x.it)} contre ${txt} ?`, `Recycle ${fullName(x.it)} for ${txt}?`))) break;
        if (!V2.removeItem(S, id)) break;
        for (const [k, n] of Object.entries(m)) matAdd(k, n);
        save(); RC = {}; closeSheet(); refresh(); toast(`+${txt}`); break;
      }
    }
  }
  let done = false;
  function css() {
    if (done) return; done = true;
    const st = document.createElement('style');
    st.textContent = `.grhd{display:flex;align-items:center;gap:10px;margin-bottom:8px}.grhd h2{margin:0;flex:1;font-size:19px}
.grsec{margin-top:12px}.grsec h3{margin:0 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.grrow{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #ffffff10}.grrow:last-child{border-bottom:0}
.grrt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.grrt b{font-size:14px;line-height:1.25}.grrt small{font-size:12px;color:var(--muted);line-height:1.3}
.grart{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:10px;background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--rc) 30%,#1b1f27),#12151b);border:1.5px solid var(--rc);color:var(--rc);box-shadow:0 0 0 1px #0006 inset}
.grart.r4{box-shadow:0 0 10px color-mix(in srgb,var(--rc) 55%,transparent)}.grart.r3{box-shadow:0 0 6px color-mix(in srgb,var(--rc) 40%,transparent)}
.grart.gremp{--rc:#4b5563;border-style:dashed;color:#6b7280;background:#12151b}
.grart b{position:absolute;right:-4px;bottom:-4px;font-size:10px;padding:0 4px;border-radius:6px;background:#0b0d11;color:#f5f5f4;border:1px solid var(--rc)}
.grtag{display:inline-block;font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:999px;color:var(--rc);border:1px solid color-mix(in srgb,var(--rc) 60%,transparent);vertical-align:1px}
.gron{font-size:10.5px;color:var(--accent)}
.grtabs{display:flex;gap:4px;margin-bottom:6px;overflow-x:auto;scrollbar-width:none}.grtabs button{border:1px solid #ffffff1f;background:none;color:inherit;border-radius:999px;padding:5px 11px;font-size:12.5px;white-space:nowrap}.grtabs button.on{background:var(--accent);color:#111;border-color:transparent;font-weight:700}
.grp0{margin:4px 0}.grfx{margin:8px 0;padding-left:18px;font-size:13.5px;line-height:1.45}.grcmp{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:10px;background:#ffffff08;margin:6px 0}
.grbtns{display:flex;flex-direction:column;gap:8px;margin-top:10px}.grbtns .btn{justify-content:center}`;
    document.head.appendChild(st);
  }
  return {SLOTS, refresh, name, fullName, art, tag, rarName, rarCol, rarOf, fxLines, typeLine, recOf, eqLoot, worn, items, isWorn, nameOfId, exists, give, dungeon, raid, open, sheet, act, css};
})();
