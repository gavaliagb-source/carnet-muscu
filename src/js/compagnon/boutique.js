/* ---------- Boutique du jour (30 déc. 2026, demande du propriétaire : « une boutique du jour », comme les autres jeux) ----------
   Quatre œufs par jour parmi les familiers qui manquent, tirés selon leur rareté, un prix en Or par rareté, un cadeau et un lot de nourriture. La même offre toute la journée.
   Remplace l'ancien Couvoir où tout œuf se choisissait (l'œuf mystère y reste). Deux écrans s'en servent : le Couvoir du Refuge (enclos.js) et l'onglet Boutique de la Garde (garde-ui.js).
   S.fshop = {d: jour, r: fois renouvelée, e: [espèces], b: [places vendues], f: [famille, portions, Or], g: cadeau pris, fb: lot pris} : une centaine d'octets, jamais fusionnée (CB_AUTO : le plus récent gagne).
   Jamais d'argent réel, jamais d'XP. Renouveler contre une pub (cinq fois par jour) : bqRefresh est prêt, mais aucun bouton n'est montré tant que bqAdOk() est faux, c'est-à-dire tant que l'appli n'a pas son module de pub. */
const BQ_N = 4, BQ_GOLD = {c: 300, r: 500, e: 800, l: 1200}, BQ_W = {c: 45, r: 30, e: 18, l: 7}, BQ_FOOD = 15, BQ_FOODG = 45, BQ_GIFT = 5, BQ_ADS = 5, BQ_SNOW = '2027-04-01';
const bqRar = k => (typeof Garde === 'object' && Garde.RAR[k]) || 'c', bqPrice = k => k === 'globelin' ? 2000 : BQ_GOLD[bqRar(k)];
function bqRng(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = (h + 0x6D2B79F5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function bqDraw(d, r) {
  const R = bqRng(d + '#' + r), own = compSt().own, left = compList().filter(k => !own[k]), e = [];
  while (e.length < BQ_N && left.length) { let x = R() * left.reduce((n, k) => n + BQ_W[bqRar(k)], 0), i = 0; while (i < left.length - 1 && (x -= BQ_W[bqRar(left[i])]) > 0) i++; e.push(left.splice(i, 1)[0]); }
  /* l'œuf d'une fête passée revient rarement, bien après sa saison ; ceux qui l'ont eu à la fête gardent leur date dans S.comp.own (at) */
  if (d >= BQ_SNOW && R() < .04 && COMP.globelin && !own.globelin) e[Math.min(e.length, BQ_N - 1)] = 'globelin';
  return {d, r, e, b: [], f: [GF_K[Math.floor(R() * GF_K.length)], BQ_FOOD, BQ_FOODG], g: 0, fb: 0};
}
/* L'offre d'aujourd'hui (n'enregistre rien : la même graine redonne la même offre) */
function bqSt() {
  const d = dkey(new Date()), F = S.fshop;
  if (!F || typeof F !== 'object' || F.d !== d || !Array.isArray(F.e) || !Array.isArray(F.b) || !Array.isArray(F.f)) S.fshop = bqDraw(d, 0);
  return S.fshop;
}
const bqSold = i => { const F = bqSt(); return F.b.includes(i) || !!compSt().own[F.e[i]]; };
/* Prochain œuf possible seulement après le premier, qui se choisit au Refuge */
const bqOpen = () => !!compSt().act;
function bqEgg(i) { const F = bqSt(), k = F.e[i]; if (!bqOpen() || !COMP[k] || bqSold(i) || S.famDup || goldN() < bqPrice(k)) return ''; S.gold = goldN() - bqPrice(k); F.b.push(i); return k; }
/* L'œuf acheté dans la Garde éclot sur place, sans changer le familier qui t'accompagne ; au Couvoir, compPick fait son animation habituelle */
function bqHatch(i) { const k = bqEgg(i); if (!k) return ''; compSt().own[k] = {h: 0, at: new Date().toISOString()}; save(); return k; }
function bqGift() { const F = bqSt(); if (F.g || !gfOn()) return null; F.g = 1; const f = GF_K[(GF_K.indexOf(F.f[0]) + 2) % GF_K.length]; gfAdd(f, BQ_GIFT); save(); return [f, BQ_GIFT]; }
function bqFood() { const F = bqSt(); if (F.fb || !gfOn() || goldN() < F.f[2]) return null; F.fb = 1; S.gold = goldN() - F.f[2]; gfAdd(F.f[0], F.f[1]); save(); return [F.f[0], F.f[1]]; }
/* Module de pub de l'appli Android ou iPhone (à venir) : window.RLPub = {pret: () => bool, montre: () => Promise<bool>} */
const bqAdOk = () => { try { return !!(window.RLPub && window.RLPub.pret()) && bqSt().r < BQ_ADS; } catch (e) { return false; } };
async function bqRefresh() { if (!bqAdOk()) return false; let ok = false; try { ok = await window.RLPub.montre(); } catch (e) {} const F = bqSt(); if (!ok || F.r >= BQ_ADS) return false; S.fshop = {...bqDraw(F.d, F.r + 1), g: F.g}; save(); return true; }
/* Temps avant la prochaine offre (minuit) */
function bqLeft() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n, h = Math.floor(m / 36e5); return h ? T(`${h} h`, `${h} h`) : T(`${Math.max(1, Math.floor(m / 6e4))} min`, `${Math.max(1, Math.floor(m / 6e4))} min`); }
