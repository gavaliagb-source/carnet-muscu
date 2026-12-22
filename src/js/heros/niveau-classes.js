/* ---------- Système de chasseur (niveau, rang, XP) ---------- */
const HRANKS = [[1, "E", ["Recrue", "Recruit"]], [10, "D", ["Porte-torche", "Torchbearer"]], [20, "C", ["Garde", "Guard"]], [30, "B", ["Lame", "Blade"]], [45, "A", ["Champion", "Champion"]], [60, "S", ["Gardien des runes", "Runekeeper"]], [80, "S+", ["Héros d'Aldrun", "Hero of Aldrun"]], [100, "M", ["Légende", "Legend"]]];
const xpAt = L => 60 * (L - 1) * (L - 1);
/* ---------- Classes de chasseur : Éveillé au niveau 10, classe selon ton style au niveau 40 ---------- */
/* ---------- Classe du joueur : choisie (avec une suggestion d'après tes 4 dernières semaines), changeable une fois par semaine, avec maîtrise ---------- */
/* ===================== Classes (v9.93) =====================
   Ta classe se calcule toute seule d'après tes 6 dernières semaines (4 classes de base + 6 hybrides),
   ou tu la fixes comme objectif. Elle donne des quêtes du jour adaptées et +25 % d'XP sur les séances de ton style.
   La maîtrise monte avec tes résultats dans le style de la classe (pas avec le temps). */
const qIc = n => ic(n, 18); /* icône d'une quête */
const PCL = {
  g: ['swords', ['Guerrier', 'Warrior'], ['Force : armes lourdes et armure lourde. Il encaisse les coups et frappe fort.', 'Strength: heavy weapons and heavy armour. Takes the hits and hits back hard.']],
  r: ['crun', ['Rôdeur', 'Ranger'], ['Endurance : beaucoup de vie et de bons Boucliers. Il tient le front plus longtemps que tous.', 'Endurance: lots of health and solid Shields. Holds the front line longer than anyone.']],
  m: ['flame', ['Moine', 'Monk'], ['Agilité : il esquive et frappe vite, à la dague comme à l\'arc.', 'Agility: dodges and strikes fast, with dagger or bow.']],
  s: ['heart', ['Soigneur', 'Healer'], ['Esprit : soins, familier puissant et bâton chargé de magie.', 'Spirit: heals, a powerful familiar and a staff charged with magic.']],
  gm: ['shield', ['Templier', 'Templar'], ['Le chevalier de fer : frappe lourde et pas vifs. Il cogne fort sans se laisser toucher.', 'The iron knight: heavy blows and quick feet. Hits hard without getting hit.']],
  gs: ['spark', ['Paladin', 'Paladin'], ['Le protecteur : frappe lourde et soins bénis, épaulé par son familier.', 'The protector: heavy blows and blessed heals, backed by his familiar.']],
  gr: ['sword', ['Lame du Col', 'Blade of the Pass'], ['Le soldat complet : frappe lourde et grande résistance, prêt pour tous les combats.', 'The complete soldier: heavy blows and great resilience, ready for any fight.']],
  mr: ['moon', ['Ombre', 'Shadow'], ['Le chasseur silencieux : esquive et endurance. Il use sa proie jusqu\'au dernier souffle.', 'The silent hunter: dodge and endurance. Wears down his prey to its last breath.']],
  rs: ['leaf', ['Druide', 'Druid'], ['Le gardien des bois morts : endurance, familier puissant et magie du bâton.', 'The warden of the dead woods: endurance, a powerful familiar and staff magic.']],
  ms: ['bookopen', ['Sage', 'Sage'], ['Le maître serein : esquive, familier fidèle et savoir des grimoires.', 'The serene master: dodge, a loyal familiar and the lore of grimoires.']]};
const PCL_K = ['g', 'r', 'm', 's'], PCL_HY = ['gm', 'gs', 'gr', 'mr', 'rs', 'ms'], PCL_ALL = [...PCL_K, ...PCL_HY];
const pclParts = k => k && k.length === 2 ? k.split('') : [k];
const PCL_LV = [[0, ['Novice', 'Novice']], [80, ['Apprenti', 'Apprentice']], [250, ['Aguerri', 'Seasoned']], [600, ['Vétéran', 'Veteran']], [1200, ['Maître', 'Master']], [2400, ['Grand maître', 'Grandmaster']]]; // points de maîtrise
const pclName = k => { const x = PCL[k]; return x ? T(x[1][0], x[1][1]) : ''; };
const pclDesc = k => { const x = PCL[k]; return x ? T(x[2][0], x[2][1]) : ''; };
/* 12.255.0 : le trait de classe au Donjon et au raid = l'effet de la classe dans le Puits des Runes (RF.CLASSES) ; les dés de l'Arène sont retirés */
function pclSkill(k) {
  try { const c = RF.CLASSES[k]; if (!c) return null; return {n: T(c.n[0], c.n[1]), d: T(c.d[0], c.d[1])}; } catch (e) { return null; }
}
/* Phase 6 (12.39.0) : héros Dark Fantasy. hero/<classe>-<m|f>[-1|-2|-3].webp = corps entier (768 × 1152), hero/b/… = buste carré (512) ; 3 apparences (1 claire, 2 moyenne, 3 foncée). PCL_ART donne le numéro de l'image sans suffixe. */
const PCL_ART = {"g-f":1,"g-m":1,"gm-f":1,"gm-m":1,"gr-f":2,"gr-m":1,"gs-f":1,"gs-m":1,"m-f":1,"m-m":1,"mr-f":1,"mr-m":1,"ms-f":2,"ms-m":2,"r-f":1,"r-m":1,"rs-f":3,"rs-m":1,"s-f":2,"s-m":1};
const pclSkin = () => [1, 2, 3].includes(+S.settings.skin) ? +S.settings.skin : 0; /* 0 = apparence d'origine de chaque héros */
const pclLook = () => (S.settings.look === 'f' || S.settings.look === 'm') ? S.settings.look : (S.settings.sex === 'f' ? 'f' : 'm');
const pclArt = (k, lk, sk) => { const l = lk || pclLook(), o = l === 'f' ? 'm' : 'f', b = PCL_ART[k + '-' + l] ? k + '-' + l : PCL_ART[k + '-' + o] ? k + '-' + o : ''; if (!b) return ''; const v = sk == null ? pclSkin() : sk; return !v || v === PCL_ART[b] ? b : b + '-' + v; };
const pclIc = (k, sz = 18) => ic((PCL[k] || ['help'])[0], sz); /* icône de la classe (Lucide), quand son portrait manque */
// Image de classe ; une classe hybride sans image montre ses deux classes d'origine côte à côte
const PCL_AC = {g: '#f87171', r: '#4ade80', m: '#60a5fa', s: '#a78bfa'};
const pclImg = (k, sz = 56, lk, ml, full) => { /* full : héros en pied (hauteur sz) */ /* ml : rang de maîtrise ; Vétéran et plus : une aura autour du héros (9.201) */
  if (ml == null && !lk && k && k === (typeof clsCur === 'function' ? clsCur() : '')) { try { ml = pclMast(k).lv; } catch (e) { ml = 0; } }
  const au = ml >= 5 ? 3 : ml >= 4 ? 2 : ml >= 3 ? 1 : 0;
  const art = pclArt(k, lk);
  if (art) {
    const im = full ? `<img class="pclimg full" src="hero/${art}.webp" width="${Math.round(sz * 2 / 3)}" height="${sz}" alt="" decoding="async" draggable="false">`
      : `<img class="pclimg" src="hero/b/${art}.webp" width="${sz}" height="${sz}" alt="" decoding="async" draggable="false">`;
    return au ? `<span class="pclau a${au}${full ? ' full' : ''}" style="--ac:${au === 3 ? '#f5c542' : PCL_AC[pclParts(k)[0]] || '#c6f135'};width:${full ? Math.round(sz * 2 / 3) : sz}px;height:${sz}px">${im}<i></i><i></i><i></i><i></i></span>` : im;
  }
  if (k && k.length === 2 && PCL[k]) { const [a, b] = pclParts(k), s2 = Math.round(sz * .74); return `<span class="pclduo" style="width:${sz}px;height:${sz}px"><span style="width:${s2}px;height:${s2}px">${pclImg(a, s2, lk)}</span><span style="width:${s2}px;height:${s2}px">${pclImg(b, s2, lk)}</span></span>`; }
  return pclIc(k, Math.round(sz * .6));
};
/* Ce qui compte pour chaque classe de base, sur une période */
function clsStats(days) {
  const since = days ? Date.now() - days * 864e5 : 0, H = S.history.filter(h => +new Date(h.date) >= since), SL = (S.stretchLog || []).filter(x => +new Date(x.date) >= since);
  let heavy = 0, cm = 0, hirep = 0, varied = 0; const dd = new Set(), ex = new Set();
  H.forEach(h => { dd.add(dkey(new Date(h.date))); const e1 = new Set(); h.exercises.forEach(e => { ex.add(norm(e.name)); e1.add(norm(e.name)); e.sets.forEach(x => { if (x.t === 'W' || x.done === false) return; if (x.u === 'c') cm += +x.r || 0; else if (x.u !== 's' && +x.w > 0 && +x.r > 0 && +x.r <= 6) heavy++; else if (x.u !== 's' && +x.r >= 15) hirep++; }); }); if (e1.size >= 6) varied++; });
  SL.forEach(x => dd.add(dkey(new Date(x.date))));
  return {n: H.length, heavy, cm: Math.round(cm), hirep, days: dd.size, st: SL.length, ex: ex.size, varied};
}
/* Scores des 6 dernières semaines (1 = style bien marqué) */
/* Choix de la classe à partir des scores : la meilleure, ou un hybride quand les deux premiers styles sont proches.
   prev = classe actuelle : on la garde tant qu'elle reste presque aussi juste (évite de changer pour un rien). */
/* Classe calculée : la meilleure, ou un hybride quand tes deux styles principaux sont proches */
const clsMode = () => S.pcl && S.pcl.mode === 'fix' && PCL[S.pcl.k] ? 'fix' : 'auto';
/* Ta classe actuelle (clé), ou '' si pas encore assez de données */
