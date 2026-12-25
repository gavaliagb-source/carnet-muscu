/* ---------- Postes des bâtiments en vraies scènes ----------
   Village.station(id, k) passe par posteDecor : onglets des autres postes du bâtiment, puis l'illustration de la pièce cadrée sur le poste (zones du manifeste d'interiors.js), puis le contenu.
   Refuge : ses scènes à lui (enclos.js). Alambic et Coffre : seulement les onglets, ils ont déjà leur propre dessin. */
const POSTE_NU = {'alchemy.recipes': 1, 'house.storage': 1};
/* Cadrage : l'image (16:9) est agrandie pour que le poste remplisse la scène. Deux positions : téléphone (scène 1.62) et écran large (2.35) */
function posteCadre(z) {
  const cx = (z[0] + z[2] / 2) / 100, cy = (z[1] + z[3] / 2) / 100, zoom = Math.max(1.45, Math.min(2.7, 78 / Math.max(z[3], z[2] * .8))), pos = (c, r) => r > 1.01 ? (Math.max(0, Math.min(1, (c * r - .5) / (r - 1))) * 100).toFixed(1) + '%' : '50%';
  return `--z:${(zoom * 100).toFixed(0)}%;--zl:${(Math.max(zoom, 1.75) * 100).toFixed(0)}%;--p:${pos(cx, 1.7778 * zoom / 1.62)} ${pos(cy, zoom)};--pl:${pos(cx, 1.7778 * Math.max(zoom, 1.75) / 2.35)} ${pos(cy, Math.max(zoom, 1.75))}`;
}
function posteScene(id, k) {
  try {
    const A = Interiors.ART[id], z = A && A.zone && A.zone[k], p = Interiors.posts(id).find(x => x.k === k); if (!z || !p || POSTE_NU[id + '.' + k]) return '';
    const motes = Array.from({length: 8}, (_, i) => `<i class="enm" style="left:${(i * 41 + 9) % 96}%;--d:${(5 + i * 1.3 % 4).toFixed(1)}s;--l:-${(i * 1.7).toFixed(1)}s"></i>`).join('');
    const H = POSTE_HERO[id + '.' + k], h = H ? H() : '';
    return `<div class="ensc poste${h ? ' avec' : ''}" style="${posteCadre(z)}"><i class="pobg" style="background-image:url('${A.s[0]}')" aria-hidden="true"></i>${motes}${h}<p class="pod">${esc(T(...p.d))}</p></div>`;
  } catch (e) { return ''; }
}
/* Ce qui est posé dans la scène : l'arme sur l'enclume, le boss sur son brasier, les bénédictions en cours… */
const poImg = (h, c = '') => `<div class="pohero ${c}">${h}</div>`;
const POSTE_HERO = {
  'forge.upgrade': () => { const x = Gear.worn('weapon'); return x ? poImg(Gear.art(x.it, 104), 'pose') : ''; },
  'runes.sockets': () => { const x = Gear.worn('weapon'); return x ? poImg(Gear.art(x.it, 104), 'pose') : ''; },
  'barnabe.rare': () => poImg(Gear.art(RuneliftV2.barnabeItem(wkKey(new Date()), RuneliftV2.lvOf ? hunter().lvl : 1).it, 104), 'pose'),
  'monument.altar': () => { const wk = wkKey(new Date()), bi = raBossIdx(wk), st = r11State(wk), dn = st && RaidDice.done(st); return poImg(`<img class="poboss${dn ? ' ko' : ''}" src="boss/rc${bi}.webp" alt=""><b class="ponm">${esc(T(...RAID_BOSS[bi]))}</b>`, 'boss'); },
  'sanctuary.stones': () => poImg(`<span class="pogem">${ic('gem', 44)}<b>${matN('soulStone')}</b></span>`, 'pose'),
  'sanctuary.blessings': () => { const L = RuneliftV2.blessAll(S); return poImg(L.length ? L.map(x => `<span class="poorb b-${x.id}">${ic(BLESS_IC[x.id], 26)}<small>${Math.max(1, Math.round((x.until - Date.now()) / 36e5))} h</small></span>`).join('') : `<span class="poorb vide">${ic('sparkles', 24)}<small>${T('Aucune', 'None')}</small></span>`, 'orbs'); },
  'house.mirror': () => poImg(`<img class="poboss pomoi" src="hero/b/${pclArt(clsCur() || 'g')}.webp" alt="" decoding="async" draggable="false"><b class="ponm">${esc((S.settings.name || '').trim().split(/\s+/)[0] || T('Ton héros', 'Your hero'))}</b>`, 'boss'),
  'house.gear': () => { const k = clsCur() || 'g', sl = (s, i) => { const x = Gear.worn(s); return `<button data-act="gr-open" data-slot="${s}" aria-label="${T('Changer', 'Change')}">${x ? Gear.art(x.it, 58) : `<span class="poslot">${ic(i, 26)}</span>`}</button>`; }; const f = compOn() && compOf().sp ? compOf() : null;
    return `<div class="podoll"><div>${sl('weapon', 'sword')}${sl('ring', 'ring')}</div><img class="pohr" src="hero/b/${pclArt(k)}.webp" alt=""><div>${sl('armor', 'shield')}${f ? `<button data-act="in-st" data-b="refuge" data-k="familiars" aria-label="${esc(f.name)}"><span class="poslot"><img src="${f.img}" alt=""></span></button>` : ''}</div></div>`; }
};
const BLESS_IC = {forge: 'hammer', seve: 'leaf', lien: 'paw', garde: 'shield', fortune: 'coins'};
/* ---------- Écrans plein écran du jeu ouverts depuis un poste (demande du propriétaire, 25 déc. 2026 : « tout aussi beau ») ----------
   Le Mur des trophées, le Miroir et les Classements s'ouvrent en plein écran, pas dans la fenêtre du poste : ils n'avaient ni scène ni
   cartes en parchemin. vueDecor (appelée par render, ecran-deplie.js) pose en tête la scène du poste d'où on vient, puis le contenu dans « vparch »
   (mêmes cartes que les postes, decor.css). Le Passe de saison a sa propre scène (passe-saison.js). Le chat et le raid restent nus : ce sont des écrans où on joue.
   Le Grimoire aussi : c'est un livre qui remplit tout l'écran, son pied (boutons) passerait sous la barre du bas si on le poussait. */
const VUE_SCENE = {trophies: 'house.trophies', medals: 'house.trophies', shadows: 'house.trophies', bestiary: 'house.trophies', garmory: 'house.trophies',
  ghero: 'house.mirror', ranks: 'monument.war', gleague: 'monument.war', gseason: 'monument.war', world: 'monument.war'};
function vueDecor(v, body) {
  try { const s = VUE_SCENE[v]; if (!s || !body || !GAME()) return body; const [id, k] = s.split('.'), sc = posteScene(id, k); return sc ? `<div class="vparch"><div class="vsc">${sc}</div>${body}</div>` : body; } catch (e) { return body; }
}
/* Onglets : les postes du même bâtiment qui s'ouvrent dans cette fenêtre */
function posteTabs(id, k) {
  try { const L = Interiors.posts(id).filter(p => !p.fn && p.k !== 'door'); if (L.length < 2) return '';
    return `<div class="entabs potabs" role="tablist">${L.map(p => { const o = Interiors.open(id, p.k); return `<button role="tab" aria-selected="${p.k === k}" class="${p.k === k ? 'on' : ''}${o ? '' : ' off'}" data-act="po-tab" data-b="${id}" data-k="${p.k}">${ic(o ? p.icon : 'lock', 17)}<span>${esc(T(...(POSTE_CT[id + '.' + p.k] || p.n)))}</span></button>`; }).join('')}</div>`; } catch (e) { return ''; }
}
const POSTE_CT = {'house.gear': ['Équipement', 'Gear'], 'house.builds': ['Râtelier', 'Rack'], 'forge.shop': ['Étal', 'Stall'], 'runes.sockets': ['Sertissage', 'Setting'], 'sanctuary.stones': ['Âmes', 'Souls'], 'sanctuary.ritual': ['Rituel', 'Ritual'], 'sanctuary.blessings': ['Bénédictions', 'Blessings'], 'monument.altar': ['Raid', 'Raid'], 'monument.war': ['Guilde', 'Guild'], 'monument.supply': ['Caisses', 'Crates'], 'monument.stele': ['Stèle', 'Stele'], 'runes.cut': ['Meule', 'Wheel']};
const posteDecor = (id, k, body) => id === 'refuge' || !body ? body : `<div class="podec">${posteTabs(id, k)}${posteScene(id, k)}</div>${body}`;
/* Changer de poste sans refermer la fenêtre */
function posteTab(id, k) {
  const st = document.getElementById('vlst'), box = st && st.querySelector('[data-vlin]'), p = Interiors.posts(id).find(x => x.k === k); if (!p) return;
  if (!box || box.dataset.vlin !== id || !Interiors.open(id, k) || p.fn) { Interiors.station(id, k); return; }
  if (box.dataset.st === k) return; Interiors.seen(id, k); box.dataset.st = k; box.innerHTML = Village.station(id, k); const h = st.querySelector('.vlhd h2'), i = st.querySelector('.vlhd>.ico, .vlhd>svg'); if (h) h.textContent = T(...p.n); if (i) i.outerHTML = ic(p.icon, 22);
  try { iconize(box); } catch (e) {} st.scrollTop = 0; try { haptic(8); } catch (e) {}
}
