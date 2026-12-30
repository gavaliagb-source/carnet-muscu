/* ---------- Passe de saison dans la Garde (30 déc. 2026, demande du propriétaire : « je vois pas la saison passe là-dedans non plus ») ----------
   Un passe par mois, deux pistes de dix niveaux côte à côte (sa décision : « deux chemins »).
   - En jouant : chaque partie donne des points (GPAS_PTS), sans limite. Récompenses à toucher : nourriture et Or. Jamais d'XP du héros, jamais d'œuf rare.
   - En s'entraînant : c'est le passe du Village (passe-saison.js, psLv), le même niveau et les mêmes récompenses, versées toutes seules ; ici s'ajoutent deux œufs (GPAS_E), qu'on n'a qu'en s'entraînant.
   S.gpas = {m: 'AAAA-MM', x: points, p: [niveaux touchés, piste du jeu], t: [œufs touchés], l: plus haut niveau d'entraînement vu ce mois-ci, r: saisons finies}. Réuni entre appareils par gpasMerge (firebase.js).
   Au changement de mois, ce qui était gagné et pas touché est versé tout seul (gpasSweep) : rien ne se perd. Jamais d'argent réel. */
const GPAS_N = 10, GPAS_STEP = 60, GPAS_PTS = {win: 10, draw: 6, loss: 4, solo: .5, soloMax: 10, minWave: 3}, GPAS_E = {4: 'r', 8: 'e'};
const GPAS_R = [null, {f: 10}, {g: 20}, {f: 15}, {f: 10, g: 20}, {f: 20}, {g: 40}, {f: 20, g: 10}, {f: 30}, {g: 60}, {all: 15, g: 100}];
const gpasM = () => dkey(new Date()).slice(0, 7);
const gpasNew = m => ({m, x: 0, p: [], t: [], l: 0});
const gpasTrain = () => { try { const t = trk(); return t ? psLv(t) : 0; } catch (e) { return 0; } };
function gpasSt() {
  const m = gpasM(); let G = S.gpas; const ok = G && typeof G === 'object' && typeof G.m === 'string';
  if (!ok) G = S.gpas = gpasNew(m);
  if (G.m < m) { gpasSweep(G); G = S.gpas = gpasNew(m); }
  if (!Array.isArray(G.p)) G.p = []; if (!Array.isArray(G.t)) G.t = []; G.x = Math.max(0, +G.x || 0);
  if (G.m === m) G.l = Math.max(+G.l || 0, gpasTrain());
  return G;
}
const gpasLv = () => Math.min(GPAS_N, Math.floor(gpasSt().x / GPAS_STEP));
/* la nourriture d'un niveau : une famille par niveau, la même pour tout le mois */
const gpasFam = (m, n) => GF_K[(+m.slice(5, 7) * 2 + n) % GF_K.length];
const gpasOpen = n => { const G = gpasSt(); return n >= 1 && n <= gpasLv() && !G.p.includes(n); };
const gpasEggOpen = n => { const G = gpasSt(); return !!GPAS_E[n] && bqOpen() && (+G.l || 0) >= n && !G.t.includes(n); };
const gpasWait = () => { let c = 0; for (let n = 1; n <= GPAS_N; n++) c += (gpasOpen(n) ? 1 : 0) + (gpasEggOpen(n) ? 1 : 0); return c; };
function gpasPay(m, n) { const R = GPAS_R[n], o = {food: [], gold: R.g || 0}; if (R.f) o.food.push([gpasFam(m, n), R.f]); if (R.all) GF_K.forEach(f => o.food.push([f, R.all])); o.food.forEach(([f, k]) => gfAdd(f, k)); if (o.gold) S.gold = goldN() + o.gold; return o; }
/* Toucher une récompense du jeu. Rend {food: [[famille, portions]], gold} ou null */
function gpasTake(n) { if (!gfOn() || !gpasOpen(n)) return null; const G = gpasSt(); G.p.push(n); const o = gpasPay(G.m, n); save(); return o; }
/* L'œuf d'un étage : un familier de cette rareté qui manque ; sinon d'une autre ; plus rien à trouver : de la nourriture. Rend {egg} ou {food} ou null */
function gpasEggPick(r) { const own = compSt().own, L = compList().filter(k => !own[k]), A = L.filter(k => bqRar(k) === r), B = A.length ? A : L; return B.length ? B[Math.floor(Math.random() * B.length)] : ''; }
function gpasEggPay(n) { const k = bqOpen() ? gpasEggPick(GPAS_E[n]) : ''; if (k) { compSt().own[k] = {h: 0, at: new Date().toISOString()}; return {egg: k}; } const f = gpasFam(gpasM(), n); gfAdd(f, 40); return {food: [[f, 40]], gold: 0}; }
function gpasEgg(n) { if (!gfOn() || !gpasEggOpen(n)) return null; gpasSt().t.push(n); const o = gpasEggPay(n); save(); return o; }
function gpasSweep(G) { if (!gfOn()) return; const lv = Math.min(GPAS_N, Math.floor((+G.x || 0) / GPAS_STEP)); for (let n = 1; n <= GPAS_N; n++) { if (n <= lv && !(G.p || []).includes(n)) gpasPay(G.m, n); if (GPAS_E[n] && (+G.l || 0) >= n && !(G.t || []).includes(n)) gpasEggPay(n); } }
/* Fin d'une partie : rend les points gagnés */
function gpasPlay(o) { if (!gfOn() || !o) return 0; const P = GPAS_PTS, w = Math.max(0, +o.wave || 0), n = o.res === 'win' ? P.win : o.res === 'draw' ? P.draw : o.res === 'solo' ? Math.min(P.soloMax, Math.floor(w * P.solo)) : w >= P.minWave ? P.loss : 0; if (n) gpasSt().x += n; return n; }
/* Deux appareils : même mois, on réunit ; sinon le mois le plus récent */
function gpasMerge(b, r) { const ok = x => x && typeof x === 'object' && typeof x.m === 'string'; if (!ok(r)) return b; if (!ok(b) || r.m > b.m) return r; if (r.m < b.m) return b; const u = z => [...new Set([...(b[z] || []), ...(r[z] || [])])].sort((x, y) => x - y); return {...r, ...b, x: Math.max(+b.x || 0, +r.x || 0), l: Math.max(+b.l || 0, +r.l || 0), p: u('p'), t: u('t')}; }
