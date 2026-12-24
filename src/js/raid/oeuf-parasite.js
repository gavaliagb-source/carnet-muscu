/* ---------- Œuf parasite : un raid raté laisse un œuf dans chaque membre de l'équipe ---------- */
const EGG_PCT = .3, EGG_GOLD_PCT = .25, EGG_N = 4, EGG_DAYS = 28, EGG_BACK = .5, EGG_START = '2026-11-30';
const eggOn = () => !!(S.egg && !S.egg.done && Date.now() - S.egg.t0 < EGG_DAYS * 864e5);
const eggEnd = () => S.egg ? new Date(S.egg.t0 + EGG_DAYS * 864e5).toLocaleDateString(LOC(), {day: 'numeric', month: 'long'}) : '';
const eggImg = (bi, sz) => `<img class="eggpar" src="boss/egg.webp" alt="" decoding="async" style="height:${sz}px">`;
const eggResources = (xp, gold) => T(`${gFmt(xp)} XP et ${gFmt(gold)} Or`, `${gFmt(xp)} XP and ${gFmt(gold)} Gold`);
const eggGoldTotal = egg => (S.xpb || []).reduce((total, entry) =>
  entry.k === 'egg' && entry.eggWeek === egg.wk ? total + (+entry.goldAbsorbed || 0) : total, 0);
const eggRates = () => T(`Absorbe ${EGG_PCT * 100} % de l’XP et ${EGG_GOLD_PCT * 100} % de l’Or de séance, bonus de record inclus.`,
  `Absorbs ${EGG_PCT * 100}% of workout XP and ${EGG_GOLD_PCT * 100}% of workout Gold, including record bonuses.`);
const EGG_RULES = () => T(`Si le boss survit jusqu’à la fin du raid, il laisse un Œuf parasite à chaque membre. ${eggRates()} Termine ${EGG_N} séances pour récupérer la moitié de l’XP et de l’Or absorbés et gagner un titre. Au bout de ${EGG_DAYS} jours, l’œuf éclot seul et garde tout. Tu peux porter un seul œuf à la fois.`,
  `If the boss survives the raid, every team member gets a Parasite egg. ${eggRates()} Finish ${EGG_N} workouts to recover half your absorbed XP and Gold and earn a title. After ${EGG_DAYS} days the egg hatches on its own and keeps everything. You can carry one egg at a time.`);
function eggReturn(egg, portion) {
  const xp = Math.round(egg.x * portion), gold = Math.round(eggGoldTotal(egg) * portion);
  if (xp) giveXp('eggb', egg.wk, xp, '');
  if (gold) goldAdd('egg-return:' + egg.wk, gold);
  return eggResources(xp, gold);
}
function eggTick() {
  const E = S.egg; if (!E || E.done) return;
  if (Date.now() - E.t0 >= EGG_DAYS * 864e5) {
    E.done = 'lost';
    save();
    const lost = eggResources(E.x, eggGoldTotal(E));
    notifAdd({type: 'egg', key: 'egl:' + E.wk, name: '', txt: T(`L’Œuf parasite a éclos seul. Perte définitive de ${lost}.`, `The Parasite egg hatched on its own. You lost ${lost}.`)});
    return;
  }
  if (Date.now() - E.t0 < 4 * 864e5 && (FRS().list.length || S.guild)) {
  }
}
var PAR_ART = true; /* images de la Larve : fam/larve-*.webp */
function parGrant(fresh) { /* le familier parasite : seulement pour ceux qui ont fait éclore un œuf */
  try { if (!S.parU || !PAR_ART || !COMP.parasite) return; const c = compSt(); if (c.own.parasite) return; c.own.parasite = {h: 0, at: new Date().toISOString()}; save();
    setTimeout(() => notifAdd({type: 'egg', key: 'par:1', name: '', txt: T('Quelque chose est sorti de l\'œuf… et il te suit. Un familier parasite a rejoint tes compagnons.', 'Something crawled out of the egg… and it follows you. A parasite familiar joined your companions.')}, true), fresh ? 4200 : 1500); } catch (e) {}
}
function eggFinish(h, grossGold = 0) {
  const E = S.egg;
  if (!eggOn() || !h || +new Date(h.date) < E.t0 - 6 * 3600e3) return null;
  const sets = h.exercises.reduce((total, ex) => total + work(ex.sets).length, 0);
  const base = 100 + Math.min(60, sets) * 5 + Math.min(15, prCounts().get(h.id) || 0) * 40;
  const xp = Math.round(base * EGG_PCT), gold = Math.round(grossGold * EGG_GOLD_PCT);
  if (!giveXp('egg', h.id, -xp, '', {eggWeek: E.wk, goldAbsorbed: gold})) return null;
  E.x += xp; E.n++;
  if (E.n >= EGG_N) {
    E.done = 'ok';
    const returned = eggReturn(E, EGG_BACK);
    (S.raidLoot = S.raidLoot || {}).egg = 1;
    if (!S.parU) { S.parU = 1; parGrant(true); }
    setTimeout(() => notice(T(`Œuf parasite éclos · ${returned} récupérés et titre « Briseur de coquille ».`, `Parasite egg hatched · recovered ${returned} and earned the “Shell breaker” title.`)), 2600);
  } else {
    const absorbed = eggResources(xp, gold);
    setTimeout(() => notice(T(`Œuf parasite · ${absorbed} absorbés · éclosion ${E.n}/${EGG_N}`, `Parasite egg · ${absorbed} absorbed · hatching ${E.n}/${EGG_N}`)), 2600);
  }
  save();
  return {xp, gold};
}
function eggInfo(fresh) {
  const E = S.egg, on = eggOn(), bi = E ? E.bi : raBossIdx(wkKey(new Date())), nm = RAID_BOSS[bi];
  modal(`<div class="row between"><h2 style="margin:0">${T('Œuf parasite', 'Parasite egg')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <div class="center" style="margin:12px 0">${eggImg(bi, 110)}</div>
    ${on ? `<p class="small">${fresh ? T(`Le raid de la semaine passée est raté. ${esc(nm[0].replace(/^./, c => c.toUpperCase()))} a pondu un œuf dans chaque membre de l'équipe.`, `Last week's raid failed. ${esc(nm[1].replace(/^./, c => c.toUpperCase()))} laid an egg in every team member.`) : T('Un œuf est accroché à toi depuis le raid raté.', 'An egg is attached to you since the failed raid.')}</p>
      <p class="small">${eggRates()} ${T('Déjà absorbé', 'Absorbed so far')}${CLN()} <b>${eggResources(E.x, eggGoldTotal(E))}</b></p>
      <div class="small row between"><span>${T('Éclosion', 'Hatching')}</span><b>${E.n}/${EGG_N} ${T('séances', 'workouts')}</b></div><div class="goal" style="margin:6px 0 10px"><div style="width:${Math.round(E.n / EGG_N * 100)}%"></div></div>
      <p class="small muted">${T(`Fais encore ${EGG_N - E.n} séance${EGG_N - E.n > 1 ? 's' : ''} pour le faire éclore : tu récupères la moitié de l’XP et de l’Or absorbés et le titre « Briseur de coquille ». Sinon, il éclot seul le ${eggEnd()} et garde tout.`, `Do ${EGG_N - E.n} more workout${EGG_N - E.n > 1 ? 's' : ''} to hatch it: you get back half of the absorbed XP and Gold and the "Shell breaker" title. Otherwise it hatches on its own on ${eggEnd()} and keeps everything.`)}</p>`
    : `<p class="small">${EGG_RULES()}</p>`}
    <button class="btn primary block" data-act="close">${on ? T('Compris', 'Got it') : 'OK'}</button>`);
}
const RAID_BOSS = [
  ["Murmagma, la forteresse vivante", "Magmawall, the Living Fortress"],
  ["Orfeld, le colosse de bronze", "Orfeld, the Bronze Colossus"],
  ["Sablegueule, le ver des sables", "Sandmaw, the Dune Worm"],
  ["Tissedemain, la reine araignée", "Weavemorrow, the Spider Queen"],
  ["Hrimvald, le géant de glace", "Hrimvald, the Frost Giant"],
  ["Tordorage, le serpent des tempêtes", "Stormcoil, the Tempest Serpent"]
];
function raidCard() {
  if (!GAME()) return '';
  return typeof raid11On === 'function' && raid11On() ? raid11Card() : ''; /* raid aux 5 dés (guild.js) ; 12.128.0 : ancien raid retiré */
}
