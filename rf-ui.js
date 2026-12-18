/* Le Puits des Runes (12.210.0, mode test) : écran. Règles dans rf-engine.js.
   Ouvert depuis le hall de l'Arène (bouton du mode test). Run en cours gardée sur l'appareil (localStorage runelift-rf),
   record dans runelift-rf-best. Aucune récompense tant que le mode test n'est pas validé par le propriétaire. */
const RFUI = (() => {
  'use strict';
  const t = (fr, en) => T(fr, en), nm = n => t(n[0], n[1]), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const KEY = 'runelift-rf', BEST = 'runelift-rf-best';
  /* Icônes Lucide */
  const IP = {
    sword: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
    blank: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    xm: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    roll: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    crown: '<path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/>',
    skull: '<path d="m12.5 17-.5-1-.5 1h1z"/><path d="M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="12" r="1"/>',
    left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
    spark: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/>',
    flask: '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
    gem: '<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>',
    hourglass: '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>'
  };
  const i = (k, sz = 16) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IP[k] || ''}</svg>`;
  const FI = {atk: 'sword', mul: 'flame', def: 'shield', heal: 'heart', gold: 'coins', blank: 'blank', xm: 'xm'};
  /* Images de Runes déjà faites pour l'Arène, reprises quand le thème va ; sinon une tuile dessinée en code */
  const RPIC = {echo: 'echo', jumelles: 'jumeaux', vampire: 'vampire', phenix: 'phenix', hydre: 'hydre', sablier: 'sablier', eternel: 'eternel', contre: 'epines', vide: 'fertile', neant: 'vide', fureur: 'colere', berserk: 'berserk', premier: 'premier', lames: 'duel', ver: 'soif', pur: 'tranchant', ecaille: 'rempart', braise: 'garde', chaine: 'moisson', crane: 'chasseur', couronne: 'maitre', rituel: 'contagion', rage: 'frenesie', miroir: 'lien', roi: 'pacte'};
  const RICO = {avare: 'coins', avidite: 'coins', bourse: 'coins', ornoir: 'coins', paire: 'gem', petite: 'hourglass', brelan: 'gem'};
  const runeArt = id => RPIC[id] ? `<img src="assets/arena/rune_${RPIC[id]}.webp" alt="" draggable="false">` : `<span class="rf-rico">${i(RICO[id] || 'spark', 22)}</span>`;
  const DIR = 'assets/dungeon/', BG = {catacombes: 'arena_dungeon_bg2', givre: 'biome_givre_arena2', forge: 'biome_forge_arena2', neant: 'biome_neant_arena2'};
  const foeName = id => { try { const d = ArenaEngine.FOE_INFO[id]; return d ? nm(d.name) : id; } catch (e) { return id; } };
  const foeArt = id => { try { return DIR + ArenaEngine.FOE_INFO[id].art + '.webp'; } catch (e) { return ''; } };
  const sfx = (k, a, b) => { try { RogueSfx.play(k, a, b); } catch (e) {} };
  const music = k => { try { RogueMusic.play(k); } catch (e) {} };
  const fmt = n => { n = Math.round(n); try { return n.toLocaleString(typeof LOC === 'function' ? LOC() : 'fr-CA'); } catch (e) { return String(n); } };
  const fmtM = m => (Math.round(m * 100) / 100).toString().replace('.', t(',', '.'));
  const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const wait = ms => new Promise(r => setTimeout(r, reduce() ? Math.min(ms, 40) : ms));

  let el = null, run = null, screen = 'hall', busy = false, pop = null, pickItem = -1, live = null, fx = [];

  const store = () => { try { if (run && !run.over) localStorage.setItem(KEY, JSON.stringify(run)); else localStorage.removeItem(KEY); } catch (e) {} };
  const stored = () => { try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); return r && r.v === 1 ? r : null; } catch (e) { return null; } };
  const best = () => { try { return JSON.parse(localStorage.getItem(BEST) || 'null') || {ante: 0, kind: 0, dmg: 0, runs: 0, wins: 0}; } catch (e) { return {ante: 0, kind: 0, dmg: 0, runs: 0, wins: 0}; } };
  function saveBest(r) { try { const b = best(); if (r.ante > b.ante || (r.ante === b.ante && r.kind > b.kind)) { b.ante = r.ante; b.kind = r.kind; } b.dmg = Math.max(b.dmg || 0, r.best || 0); localStorage.setItem(BEST, JSON.stringify(b)); } catch (e) {} }
  const cls = () => { try { const k = (S.attr || {}).cls || 'g'; return RF.CLASSES[k] ? k : 'g'; } catch (e) { return 'g'; } };
  const KIND = k => [t('Petit ennemi', 'Small foe'), t('Gros ennemi', 'Big foe'), t('Boss', 'Boss')][k];

  function css() {
    if (document.getElementById('rf-css')) return;
    const s = document.createElement('style'); s.id = 'rf-css';
    s.textContent = `
.rf{position:fixed;inset:0;z-index:9500;background:#0b0a0f center/cover no-repeat;color:#f4f1ea;display:flex;flex-direction:column;font-family:inherit;overflow:hidden;-webkit-user-select:none;user-select:none}
.rf:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,7,12,.72),rgba(8,7,12,.55) 40%,rgba(8,7,12,.88));pointer-events:none}
.rf>*{position:relative}
.rf-wrap{flex:1;display:flex;flex-direction:column;gap:8px;padding:calc(env(safe-area-inset-top) + 8px) 12px calc(env(safe-area-inset-bottom) + 10px);max-width:560px;width:100%;margin:0 auto;min-height:0;overflow-y:auto}
.rf-top{display:flex;align-items:center;gap:8px}
.rf-top b{flex:1;font-size:15px;line-height:1.15}.rf-top small{display:block;font-weight:600;color:#b9b3a6;font-size:12px}
.rf-ib{width:40px;height:40px;border-radius:12px;border:1px solid #3a3442;background:#17141d;color:#f4f1ea;display:grid;place-items:center;flex:none}
.rf-gold{display:flex;align-items:center;gap:5px;font-weight:800;color:#facc15;background:#1d1812;border:1px solid #4a3b16;border-radius:12px;padding:8px 10px}
.rf-hp{display:flex;align-items:center;gap:8px;font-weight:700;font-size:13px}.rf-bar{flex:1;height:10px;border-radius:6px;background:#2a2430;overflow:hidden}.rf-bar i{display:block;height:100%;background:linear-gradient(90deg,#16a34a,#4ade80);transition:width .45s}.rf-bar.foe i{background:linear-gradient(90deg,#b91c1c,#f87171)}
.rf-shd{display:inline-flex;align-items:center;gap:3px;color:#cbd5e1;font-weight:800}
.rf-runes{display:flex;gap:6px;justify-content:center;min-height:56px}
.rf-rune{width:54px;height:54px;border-radius:12px;border:2px solid var(--rc,#555);background:#16131b;padding:0;display:grid;place-items:center;overflow:hidden;position:relative;color:var(--rc)}
.rf-rune img{width:100%;height:100%;object-fit:cover}.rf-rune.rf-slot{border-style:dashed;opacity:.35}.rf-rune.off{filter:grayscale(1) brightness(.5)}
.rf-rune .rf-rv{position:absolute;bottom:1px;right:3px;font-size:11px;font-weight:900;color:#fff;text-shadow:0 1px 2px #000}
.rf-rune.fire{animation:rfFire .32s ease-out}@keyframes rfFire{0%{transform:scale(1)}40%{transform:scale(1.22) rotate(-4deg);box-shadow:0 0 22px var(--rc)}100%{transform:scale(1)}}
.rf-rico{display:grid;place-items:center;width:100%;height:100%;background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--rc) 35%,transparent),transparent 70%)}
.rf-foe{display:flex;gap:12px;align-items:center;background:rgba(20,17,26,.78);border:1px solid #352d3d;border-radius:16px;padding:10px}
.rf-foe img{width:96px;height:96px;object-fit:contain;flex:none;filter:drop-shadow(0 6px 10px #000)}
.rf-foe.hit img{animation:rfHit .4s}@keyframes rfHit{0%,100%{transform:none;filter:drop-shadow(0 6px 10px #000)}30%{transform:translateX(-8px) scale(.95);filter:brightness(2.5) drop-shadow(0 0 12px #f87171)}60%{transform:translateX(6px)}}
.rf-fi{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}.rf-fi b{font-size:16px}.rf-fi small{color:#b9b3a6;font-size:12px}
.rf-int{display:flex;align-items:center;gap:6px;font-weight:800;font-size:13px;color:#fca5a5}.rf-int.now{color:#fff;background:#991b1b;border-radius:8px;padding:3px 8px;animation:rfPulse 1s infinite}@keyframes rfPulse{50%{background:#dc2626}}
.rf-mods{display:flex;flex-direction:column;gap:4px}.rf-mod{background:#2a1520;border:1px solid #7f1d1d;color:#fecaca;border-radius:10px;padding:6px 9px;font-size:12px}.rf-mod b{color:#fff}
.rf-score{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;background:rgba(14,12,18,.85);border:1px solid #352d3d;border-radius:16px;padding:10px}
.rf-ch,.rf-mu{border-radius:12px;padding:8px 6px;text-align:center;font-size:30px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1;transition:transform .12s}
.rf-ch{background:#1d4ed8;box-shadow:inset 0 -3px 0 #1e3a8a}.rf-mu{background:#dc2626;box-shadow:inset 0 -3px 0 #7f1d1d}
.rf-ch small,.rf-mu small{display:block;font-size:10px;font-weight:800;letter-spacing:.5px;opacity:.85;margin-top:3px}
.rf-x{font-size:26px;font-weight:900;color:#f4f1ea}.rf-bump{transform:scale(1.18)}
.rf-tot{grid-column:1/-1;text-align:center;font-size:15px;font-weight:800;color:#e7e2d6;min-height:24px}.rf-tot b{font-size:22px;color:#fde68a}
.rf-tot.big b{font-size:clamp(30px,10vw,46px);color:#fff;text-shadow:0 0 18px #f59e0b,0 0 4px #000;display:inline-block;animation:rfBoom .5s ease-out}@keyframes rfBoom{0%{transform:scale(.4)}60%{transform:scale(1.25)}100%{transform:scale(1)}}
.rf-dice{display:flex;gap:7px;justify-content:center;padding-top:16px}
.rf-die{width:min(17.5vw,70px);height:min(17.5vw,70px);border-radius:14px;border:2px solid #3a3442;background:linear-gradient(160deg,#2a2532,#18151e);color:var(--fc);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:0;position:relative;font-weight:900;font-size:20px;transition:transform .15s,border-color .15s;box-shadow:0 4px 0 #0c0a10}
.rf-die small{font-size:10px;font-weight:800;color:#b9b3a6}
.rf-die.sel{transform:translateY(-14px);border-color:#fde68a;box-shadow:0 8px 18px rgba(253,230,138,.25),0 4px 0 #0c0a10}
.rf-die .rf-ord{position:absolute;top:-9px;left:-7px;width:22px;height:22px;border-radius:50%;background:#fde68a;color:#1a1408;font-size:12px;display:grid;place-items:center}
.rf-die.or{border-color:#facc15}.rf-die.cri{border-color:#a5f3fc;background:linear-gradient(160deg,#164e63,#18151e)}.rf-die.aci{border-color:#cbd5e1;background:linear-gradient(160deg,#475569,#18151e)}
.rf-die.fire{animation:rfDie .3s ease-out}@keyframes rfDie{0%{transform:translateY(-14px)}40%{transform:translateY(-24px) scale(1.15)}100%{transform:translateY(-14px)}}
.rf-die.roll{animation:rfRoll .35s ease-out}@keyframes rfRoll{0%{transform:rotate(-25deg) scale(.7);opacity:.3}100%{transform:none;opacity:1}}
.rf-btns{display:flex;gap:8px;margin-top:auto}.rf-btn{flex:1;min-height:52px;border-radius:14px;border:1px solid #3a3442;background:#1c1822;color:#f4f1ea;font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:center;gap:7px}
.rf-btn.pri{background:linear-gradient(180deg,#e11d48,#9f1239);border-color:#be123c}.rf-btn.gold{background:linear-gradient(180deg,#ca8a04,#854d0e);border-color:#a16207}.rf-btn:disabled{opacity:.4}
.rf-hint{text-align:center;color:#b9b3a6;font-size:12.5px;min-height:18px}
.rf-float{position:fixed;z-index:9600;pointer-events:none;font-weight:900;font-size:22px;text-shadow:0 2px 4px #000;animation:rfFl .8s ease-out forwards}.rf-float.ch{color:#93c5fd}.rf-float.mu{color:#fca5a5}.rf-float.xm{color:#fb7185;font-size:28px}.rf-float.go{color:#fde047}.rf-float.he{color:#86efac}.rf-float.bl{color:#cbd5e1}.rf-float.dmg{color:#fff;font-size:36px}
@keyframes rfFl{0%{transform:translate(-50%,0) scale(.6);opacity:0}20%{opacity:1;transform:translate(-50%,-14px) scale(1.15)}100%{transform:translate(-50%,-56px) scale(1);opacity:0}}
.rf.rf-shake{animation:rfShake .45s}@keyframes rfShake{0%,100%{transform:none}20%{transform:translate(-7px,3px)}40%{transform:translate(6px,-4px)}60%{transform:translate(-4px,2px)}80%{transform:translate(3px,-1px)}}
.rf.rf-flash:after{content:"";position:absolute;inset:0;background:#fff;opacity:0;animation:rfFlash .35s;pointer-events:none}@keyframes rfFlash{20%{opacity:.35}}
.rf-card{background:rgba(20,17,26,.88);border:1px solid #352d3d;border-radius:16px;padding:12px}
.rf-card h3{margin:0 0 8px;font-size:14px;color:#fde68a;letter-spacing:.3px;text-transform:uppercase}
.rf-title{text-align:center;padding:10px 0}.rf-title b{display:block;font-size:30px;letter-spacing:.5px;text-shadow:0 0 20px rgba(225,29,72,.6)}.rf-title small{color:#b9b3a6}
.rf-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.rf-stats div{background:rgba(20,17,26,.85);border:1px solid #352d3d;border-radius:14px;padding:10px 6px;text-align:center}.rf-stats b{display:block;font-size:22px}.rf-stats small{color:#b9b3a6;font-size:11.5px}
.rf-offer{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.rf-it{background:#16131b;border:2px solid var(--rc,#3a3442);border-radius:14px;padding:10px;display:flex;flex-direction:column;gap:6px;text-align:left;color:#f4f1ea}
.rf-it .rf-rune{width:46px;height:46px}.rf-it b{font-size:14px}.rf-it small{color:#cfc8ba;font-size:12px;line-height:1.35;flex:1}.rf-it em{font-style:normal;font-size:11px;font-weight:800;color:var(--rc)}
.rf-it .rf-btn{min-height:40px;font-size:14px}.rf-it.sold{opacity:.35}
.rf-row{display:flex;align-items:center;gap:10px}.rf-row>div{flex:1;min-width:0}
.rf-pay{display:flex;flex-direction:column;gap:6px;font-weight:700}.rf-pay div{display:flex;justify-content:space-between;border-bottom:1px dashed #3a3442;padding-bottom:5px}.rf-pay span:last-child{color:#facc15}
.rf-pop{position:fixed;inset:0;z-index:9700;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}
.rf-sheet{width:100%;max-width:560px;background:#16131b;border:1px solid #352d3d;border-radius:20px 20px 0 0;padding:16px 16px calc(env(safe-area-inset-bottom) + 16px);display:flex;flex-direction:column;gap:10px;max-height:86vh;overflow-y:auto}
.rf-sheet h2{margin:0;font-size:19px}.rf-sheet p{margin:0;color:#d6cfc1;line-height:1.45;font-size:14px}
.rf-faces{display:flex;flex-direction:column;gap:8px}.rf-frow{display:flex;gap:5px;align-items:center}.rf-frow>span{width:22px;color:#b9b3a6;font-weight:800;font-size:12px}
.rf-face{flex:1;height:48px;border-radius:10px;border:2px solid #3a3442;background:#1f1b26;color:var(--fc);display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:14px;padding:0}.rf-face small{font-size:9px;color:#b9b3a6}
.rf-face:disabled{opacity:.25}.rf-face.or{border-color:#facc15}.rf-face.cri{border-color:#a5f3fc}.rf-face.aci{border-color:#cbd5e1}
.rf-lv{display:flex;gap:6px;flex-wrap:wrap;font-size:12px;color:#cfc8ba}.rf-lv span{background:#1f1b26;border:1px solid #352d3d;border-radius:8px;padding:3px 7px}
@media (max-height:700px){.rf-foe img{width:72px;height:72px}.rf-ch,.rf-mu{font-size:24px}.rf-rune{width:46px;height:46px}.rf-runes{min-height:48px}.rf-btn{min-height:46px}}
@media (prefers-reduced-motion:reduce){.rf *,.rf{animation-duration:.01s!important;transition-duration:.01s!important}}`;
    document.head.appendChild(s);
  }

  /* ---------- Morceaux d'écran ---------- */
  const faceTxt = f => { const v = run ? RF.val(run, run.fight, f) : f.v; return f.k === 'blank' ? '' : f.k === 'xm' ? '×' + fmtM(v) : (f.k === 'mul' ? '+' : '') + v; };
  const faceLbl = f => nm(RF.KINDS[f.k].n);
  function dieHtml(k) {
    const c = run.fight, f = RF.faceOf(run, c, k), o = c.sel.indexOf(k);
    return `<button class="rf-die${o >= 0 ? ' sel' : ''}${f.ed ? ' ' + f.ed : ''}" data-rf="die" data-k="${k}" style="--fc:${RF.KINDS[f.k].col}" aria-label="${esc(faceLbl(f) + ' ' + faceTxt(f))}${o >= 0 ? ', ' + t('choisi', 'picked') + ' ' + (o + 1) : ''}">${o >= 0 ? `<span class="rf-ord">${o + 1}</span>` : ''}${i(FI[f.k], 22)}<span>${faceTxt(f)}</span>${f.ed ? `<small>${esc(nm(RF.ED[f.ed].n))}</small>` : ''}</button>`;
  }
  function runeTile(id, k, off) {
    const R0 = RF.RUNES[id], col = RF.RAR[R0.r].col, rv = run && run.rv[id];
    return `<button class="rf-rune${off ? ' off' : ''}" data-rf="rinfo" data-k="${k}" style="--rc:${col}" aria-label="${esc(nm(R0.n))}">${runeArt(id)}${rv ? `<span class="rf-rv">${id === 'phenix' || id === 'hydre' ? '×' + fmtM(1 + rv) : '+' + rv}</span>` : ''}</button>`;
  }
  function runesRow() {
    const n = RF.slots(run), c = run.fight, off = c && c.mod.includes('voleur') ? run.runes.length - 1 : -1, L = [];
    for (let k = 0; k < n; k++) L.push(run.runes[k] ? runeTile(run.runes[k], k, k === off) : `<span class="rf-rune rf-slot"></span>`);
    return `<div class="rf-runes">${L.join('')}</div>`;
  }
  const hpRow = () => `<div class="rf-hp">${i('heart', 16)}<div class="rf-bar"><i style="width:${Math.max(0, run.hp / run.hpMax * 100)}%"></i></div><span>${Math.max(0, run.hp)}/${run.hpMax}</span>${run.fight && run.fight.shield ? `<span class="rf-shd">${i('shield', 15)}${run.fight.shield}</span>` : ''}</div>`;
  const top = (title, sub) => `<div class="rf-top"><button class="rf-ib" data-rf="close" aria-label="${t('Quitter', 'Leave')}">${i('x', 18)}</button><b>${title}${sub ? `<small>${sub}</small>` : ''}</b>${run ? `<span class="rf-gold">${i('coins', 16)}${run.gold}</span>` : ''}<button class="rf-ib" data-rf="help" aria-label="${t('Comment jouer', 'How to play')}">${i('help', 18)}</button></div>`;
  const where = () => `${t('Prof.', 'Depth')} ${run.ante}${run.ante <= RF.TUNE.antes ? '/' + RF.TUNE.antes : ''} · ${KIND(run.kind)}`;
  function preview() {
    const c = run.fight; if (!c || !c.sel.length) return {ch: 0, mu: RF.score(run, c, []).mu, dmg: 0};
    return RF.score(run, c, c.sel);
  }

  function fightHtml() {
    const c = run.fight, f = c.foe, p = live || preview(), hit = f.cd <= 1;
    const mods = c.mod.map(k => `<div class="rf-mod"><b>${esc(nm(RF.MODS[k].n))}</b> · ${esc(nm(RF.MODS[k].d))}</div>`).join('');
    const kill = !live && c.sel.length && p.dmg >= f.hp;
    return `${top(where(), esc(foeName(f.id)))}
      ${runesRow()}
      <div class="rf-foe" id="rf-foe"><img src="${foeArt(f.id)}" alt="" onerror="this.style.visibility='hidden'"><div class="rf-fi"><b>${esc(foeName(f.id))}</b>
        <div class="rf-hp"><div class="rf-bar foe"><i id="rf-fhp" style="width:${f.hp / f.max * 100}%"></i></div><span id="rf-fhpn">${fmt(f.hp)}</span></div>
        <div class="rf-int${hit ? ' now' : ''}">${i('skull', 15)} ${hit ? t(`Frappe à la fin de ce tour : ${f.atk}`, `Strikes at the end of this turn: ${f.atk}`) : t(`Frappe dans ${f.cd} tours : ${f.atk}`, `Strikes in ${f.cd} turns: ${f.atk}`)}</div></div></div>
      ${mods ? `<div class="rf-mods">${mods}</div>` : ''}
      <div class="rf-score"><div class="rf-ch" id="rf-ch">${fmt(p.ch)}<small>${t('POINTS', 'CHIPS')}</small></div><div class="rf-x">×</div><div class="rf-mu" id="rf-mu">${fmtM(p.mu)}<small>${t('MULTI', 'MULT')}</small></div>
        <div class="rf-tot" id="rf-tot">${c.sel.length || live ? `= <b>${fmt(p.dmg)}</b> ${t('dégâts', 'damage')}${kill ? ' · ' + t('suffit pour l’abattre', 'enough to kill it') : ''}${!live && p.bl ? ` · ${i('shield', 13)} ${p.bl}` : ''}${!live && p.he ? ` · ${i('heart', 13)} ${p.he}` : ''}` : t('Choisis les dés à jouer', 'Pick the dice to play')}</div></div>
      ${hpRow()}
      <div class="rf-dice">${run.dice.map((d, k) => dieHtml(k)).join('')}</div>
      <div class="rf-hint">${c.rolls > 0 ? t('Touche les dés à jouer, dans l’ordre. « Relancer » change les autres.', 'Tap the dice to play, in order. “Reroll” changes the others.') : t('Plus de Relance : joue tes dés.', 'No rerolls left: play your dice.')}</div>
      <div class="rf-btns"><button class="rf-btn" data-rf="reroll" ${c.rolls > 0 && !busy && (!c.mod.includes('avare') || run.gold > 0) ? '' : 'disabled'}>${i('roll', 18)} ${t('Relancer', 'Reroll')} (${c.rolls})</button><button class="rf-btn pri" data-rf="play" ${c.sel.length && !busy ? '' : 'disabled'}>${i('sword', 18)} ${t('Jouer', 'Play')}</button></div>`;
  }

  function payHtml() {
    const p = run.last || {base: 0, fast: 0, interest: 0, extra: 0};
    const line = (a, b) => b ? `<div><span>${a}</span><span>+${b}</span></div>` : '';
    const boss = run.kind === 2;
    return `${top(t('Ennemi vaincu', 'Enemy slain'), where())}
      <div class="rf-title"><b>${boss ? t('Boss abattu', 'Boss down') : t('Victoire', 'Victory')}</b><small>${t('Plus gros coup de la run', 'Biggest hit of the run')} : ${fmt(run.best)}</small></div>
      <div class="rf-card"><h3>${t('Or gagné', 'Gold earned')}</h3><div class="rf-pay">${line(t('Combat gagné', 'Fight won'), p.base)}${line(t(`Rapide (${p.fast} tour${p.fast > 1 ? 's' : ''} d’avance)`, `Fast (${p.fast} turn${p.fast > 1 ? 's' : ''} early)`), p.fast)}${line(t('Intérêts (1 par 5 Or, 5 au plus)', 'Interest (1 per 5 Gold, 5 max)'), p.interest)}${line(t('Runes et classe', 'Runes and class'), p.extra)}</div></div>
      ${boss ? `<p class="rf-hint">${t('Après un Boss, tu regagnes 30 % de ta vie.', 'After a Boss, you regain 30% of your health.')}</p>` : ''}
      <div class="rf-btns"><button class="rf-btn pri" data-rf="toshop">${t('À la boutique', 'To the shop')} ${i('right', 18)}</button></div>`;
  }

  function nextFoeTxt() {
    const k = run.kind; return k === 2 ? t('Prochain combat : le Boss de la Profondeur. Il change une règle.', 'Next fight: the Depth Boss. It changes a rule.') : t(`Prochain combat : ${KIND(k).toLowerCase()}.`, `Next fight: ${KIND(k).toLowerCase()}.`);
  }
  function shopHtml() {
    const s = run.shop, lv = Object.entries(run.lv).filter(([k, v]) => v);
    const rc = s.runes.map((o, k) => { const R0 = RF.RUNES[o.id], col = RF.RAR[R0.r].col, P = RF.runePrice(o.id);
      return `<div class="rf-it${o.sold ? ' sold' : ''}" style="--rc:${col}"><div class="rf-row"><span class="rf-rune" style="--rc:${col}">${runeArt(o.id)}</span><div><b>${esc(nm(R0.n))}</b><br><em>${esc(nm(RF.RAR[R0.r].n))}</em></div></div><small>${esc(t(...R0.d(run)))}</small>
        <button class="rf-btn gold" data-rf="buyr" data-k="${k}" ${o.sold || run.gold < P ? 'disabled' : ''}>${o.sold ? t('Acheté', 'Bought') : `${i('coins', 15)} ${P}`}</button></div>`; }).join('');
    const ic2 = {aff: 'sword', grm: 'flame', dor: 'coins', cri: 'gem', aci: 'shield', vid: 'blank', lvA: 'book', lvM: 'book', lvD: 'book', pot: 'flask'};
    const it = s.items.map((o, k) => { const I = RF.ITEMS[o.k];
      return `<div class="rf-it${o.sold ? ' sold' : ''}" style="--rc:#a78bfa"><div class="rf-row"><span class="rf-rune" style="--rc:#a78bfa"><span class="rf-rico">${i(ic2[o.k] || 'spark', 22)}</span></span><div><b>${esc(nm(I.n))}</b><br><em>${I.face ? t('Gravure', 'Engraving') : I.lv ? t('Grimoire', 'Grimoire') : t('Potion', 'Potion')}</em></div></div><small>${esc(nm(I.d))}</small>
        <button class="rf-btn gold" data-rf="buyi" data-k="${k}" ${o.sold || run.gold < I.p || (I.pot && run.hp >= run.hpMax) ? 'disabled' : ''}>${o.sold ? t('Acheté', 'Bought') : `${i('coins', 15)} ${I.p}`}</button></div>`; }).join('');
    return `${top(t('Boutique', 'Shop'), where())}
      ${runesRow()}
      <p class="rf-hint">${t(`Runes : ${run.runes.length}/${RF.slots(run)}. Touche une Rune pour la vendre ou la déplacer : elles jouent de gauche à droite.`, `Runes: ${run.runes.length}/${RF.slots(run)}. Tap a Rune to sell or move it: they trigger left to right.`)}</p>
      ${hpRow()}
      <div class="rf-card"><h3>${t('Runes', 'Runes')}</h3><div class="rf-offer">${rc || `<small>${t('Tu as toutes les Runes.', 'You own every Rune.')}</small>`}</div></div>
      <div class="rf-card"><h3>${t('Gravures et grimoires', 'Engravings and grimoires')}</h3><div class="rf-offer">${it}</div>${lv.length ? `<div class="rf-lv" style="margin-top:8px">${lv.map(([k, v]) => `<span>${esc(nm(RF.KINDS[k].n))} ${t('niveau', 'level')} ${v + 1}</span>`).join('')}</div>` : ''}</div>
      <p class="rf-hint">${nextFoeTxt()}</p>
      <div class="rf-btns"><button class="rf-btn" data-rf="srr" ${run.gold < s.cost ? 'disabled' : ''}>${i('roll', 17)} ${t('Relancer', 'Reroll')} · ${s.cost}</button><button class="rf-btn pri" data-rf="go">${t('Combat suivant', 'Next fight')} ${i('right', 18)}</button></div>`;
  }

  function hallHtml() {
    const b = best(), k = stored(), C = RF.CLASSES[cls()];
    return `${top(t('Le Puits des Runes', 'The Rune Well'), t('Mode test', 'Test mode'))}
      <div class="rf-title"><b>${t('Le Puits des Runes', 'The Rune Well')}</b><small>${t('8 Profondeurs, 3 combats chacune, puis l’infini', '8 Depths, 3 fights each, then endless')}</small></div>
      <div class="rf-stats"><div><b>${b.ante ? b.ante : '–'}</b><small>${t('Profondeur record', 'Best depth')}</small></div><div><b>${b.dmg ? fmt(b.dmg) : '–'}</b><small>${t('plus gros coup', 'biggest hit')}</small></div><div><b>${b.wins || 0}</b><small>${t('runs gagnées', 'runs won')}</small></div></div>
      <div class="rf-card"><h3>${t('Ta classe', 'Your class')}</h3><p style="margin:0"><b>${esc(nm(C.n))}</b> · ${esc(nm(C.d))}</p></div>
      <div class="rf-card"><h3>${t('Le principe', 'The idea')}</h3><p style="margin:0;color:#d6cfc1;line-height:1.5;font-size:14px">${t('Chaque tour, tes dés font des <b style="color:#93c5fd">points</b> et du <b style="color:#fca5a5">multi</b>. Dégâts = points × multi. Les Runes s’ajoutent, se multiplient et grandissent : trouve le combo qui explose. L’ennemi frappe quand son compte à rebours tombe à zéro.', 'Each turn your dice make <b style="color:#93c5fd">chips</b> and <b style="color:#fca5a5">mult</b>. Damage = chips × mult. Runes add, multiply and grow: find the combo that explodes. The enemy strikes when its countdown hits zero.')}</p></div>
      <p class="rf-hint">${t('Mode test : sans Clé et sans récompense.', 'Test mode: no Key, no rewards.')}</p>
      <div class="rf-btns">${k ? `<button class="rf-btn" data-rf="new">${t('Nouvelle run', 'New run')}</button><button class="rf-btn pri" data-rf="resume">${t('Reprendre', 'Resume')} · ${t('Prof.', 'Depth')} ${k.ante}</button>` : `<button class="rf-btn pri" data-rf="new">${t('Commencer', 'Start')}</button>`}</div>`;
  }

  function endHtml() {
    const w = run.over === 'win';
    return `${top(w ? t('Victoire', 'Victory') : t('Fin de la run', 'Run over'), where())}
      <div class="rf-title"><b>${w ? t('Le Puits est vaincu', 'The Well is conquered') : t('Tu es tombé', 'You fell')}</b><small>${w ? t('Les 8 Profondeurs sont à toi.', 'All 8 Depths are yours.') : t(`Profondeur ${run.ante}, ${KIND(run.kind).toLowerCase()}.`, `Depth ${run.ante}, ${KIND(run.kind).toLowerCase()}.`)}</small></div>
      <div class="rf-stats"><div><b>${fmt(run.best)}</b><small>${t('plus gros coup', 'biggest hit')}</small></div><div><b>${run.kills}</b><small>${t('ennemis vaincus', 'enemies slain')}</small></div><div><b>${run.turns}</b><small>${t('tours joués', 'turns played')}</small></div></div>
      ${run.runes.length ? `<div class="rf-card"><h3>${t('Tes Runes', 'Your Runes')}</h3>${runesRow()}</div>` : ''}
      <div class="rf-btns">${w ? `<button class="rf-btn" data-rf="hall">${t('Terminer', 'Finish')}</button><button class="rf-btn pri" data-rf="endless">${t('Mode infini', 'Endless')}</button>` : `<button class="rf-btn" data-rf="hall">${t('Quitter', 'Leave')}</button><button class="rf-btn pri" data-rf="new">${t('Rejouer', 'Play again')}</button>`}</div>`;
  }

  /* Fenêtres du bas : détail d'une Rune, choix de la face d'une gravure, règles */
  function popHtml() {
    if (!pop) return '';
    if (pop.t === 'rune') { const id = run.runes[pop.k]; if (!id) return ''; const R0 = RF.RUNES[id], col = RF.RAR[R0.r].col;
      return `<div class="rf-pop" data-rf="popx"><div class="rf-sheet" data-rf="stay"><div class="rf-row"><span class="rf-rune" style="--rc:${col}">${runeArt(id)}</span><div><h2>${esc(nm(R0.n))}</h2><em style="color:${col};font-style:normal;font-weight:800;font-size:12px">${esc(nm(RF.RAR[R0.r].n))}</em></div></div>
        <p>${esc(t(...R0.d(run)))}</p>${id === 'miroir' ? `<p>${t('Place-la juste à gauche de la Rune à copier.', 'Place it just left of the Rune to copy.')}</p>` : ''}
        <div class="rf-btns"><button class="rf-btn" data-rf="mv" data-d="-1" ${pop.k > 0 ? '' : 'disabled'}>${i('left', 18)}</button><button class="rf-btn" data-rf="mv" data-d="1" ${pop.k < run.runes.length - 1 ? '' : 'disabled'}>${i('right', 18)}</button><button class="rf-btn gold" data-rf="sell" ${busy ? 'disabled' : ''}>${t('Vendre', 'Sell')} +${RF.sellPrice(id)}</button></div>
        <button class="rf-btn" data-rf="popx">${t('Fermer', 'Close')}</button></div></div>`; }
    if (pop.t === 'face') { const o = run.shop.items[pop.k], I = RF.ITEMS[o.k];
      return `<div class="rf-pop" data-rf="popx"><div class="rf-sheet" data-rf="stay"><h2>${esc(nm(I.n))}</h2><p>${esc(nm(I.d))} ${t('Choisis la face.', 'Pick the face.')}</p>
        <div class="rf-faces">${run.dice.map((d, di) => `<div class="rf-frow"><span>${di + 1}</span>${d.map((f, fi) => `<button class="rf-face${f.ed ? ' ' + f.ed : ''}" data-rf="face" data-d="${di}" data-f="${fi}" style="--fc:${RF.KINDS[f.k].col}" ${I.face(f) ? '' : 'disabled'}>${i(FI[f.k], 15)}<span>${faceTxt(f)}</span>${f.ed ? `<small>${esc(nm(RF.ED[f.ed].n))}</small>` : ''}</button>`).join('')}</div>`).join('')}</div>
        <button class="rf-btn" data-rf="popx">${t('Annuler', 'Cancel')}</button></div></div>`; }
    if (pop.t === 'help') return `<div class="rf-pop" data-rf="popx"><div class="rf-sheet" data-rf="stay"><h2>${t('Comment jouer', 'How to play')}</h2>
      <p>${t('<b>Un tour.</b> Tes 5 dés sont lancés. Touche ceux que tu veux jouer : l’ordre compte, le numéro sur le dé le montre. « Relancer » change les dés que tu n’as pas choisis (2 fois par tour).', '<b>A turn.</b> Your 5 dice are rolled. Tap the ones you want to play: order matters, the number on the die shows it. “Reroll” changes the dice you didn’t pick (twice a turn).')}</p>
      <p>${t('<b>Le calcul.</b> Épée = points (bleu). Multi = s’ajoute au multi (rouge). Bouclier = bloque le prochain coup. Soin = vie. Or = de l’Or. Dégâts = points × multi.', '<b>Scoring.</b> Sword = chips (blue). Mult = adds to mult (red). Shield = blocks the next hit. Heal = health. Gold = gold. Damage = chips × mult.')}</p>
      <p>${t('<b>Les Runes</b> (5 places) jouent de gauche à droite, après chaque dé puis à la fin : « + multi » s’ajoute, « × multi » multiplie tout ce qu’il y a déjà. Mets les × à droite. Certaines grandissent pendant la run.', '<b>Runes</b> (5 slots) trigger left to right, after each die and then at the end: “+ mult” adds, “× mult” multiplies everything so far. Put the × ones on the right. Some grow during the run.')}</p>
      <p>${t('<b>L’ennemi</b> frappe quand son compte à rebours tombe à 0. Ton Bouclier tient jusqu’à son coup. Finir vite rapporte de l’Or, et garder de l’Or donne des intérêts.', '<b>The enemy</b> strikes when its countdown reaches 0. Your Shield lasts until its hit. Finishing fast earns Gold, and keeping Gold earns interest.')}</p>
      <p>${t('<b>La run</b> : 8 Profondeurs de 3 combats (petit, gros, Boss). Chaque Boss change une règle. Entre deux combats, la boutique : Runes, gravures de faces, grimoires qui montent le niveau d’une sorte de face.', '<b>The run</b>: 8 Depths of 3 fights (small, big, Boss). Each Boss changes a rule. Between fights, the shop: Runes, face engravings, grimoires that level up a kind of face.')}</p>
      <button class="rf-btn pri" data-rf="popx">${t('Compris', 'Got it')}</button></div></div>`;
    return '';
  }

  function draw() {
    if (!el) return;
    const bg = run && run.fight ? BG[run.fight.biome] : run ? BG[RF.BIOMES[Math.floor((run.ante - 1) / 2) % 4].k] : BG.catacombes;
    el.style.backgroundImage = `url(${DIR}${bg}.webp)`;
    const body = screen === 'fight' && run && run.fight ? fightHtml() : screen === 'pay' ? payHtml() : screen === 'shop' && run && run.shop ? shopHtml() : screen === 'end' && run ? endHtml() : hallHtml();
    if (screen !== 'fight') document.querySelectorAll('.rf-float').forEach(x => x.remove());
    el.innerHTML = `<div class="rf-wrap">${body}</div>${popHtml()}`;
  }

  /* ---------- Animation du calcul ---------- */
  function float(target, txt, k) {
    if (!el || !target) return; const r = target.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'rf-float ' + k; d.textContent = txt; d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top - 4) + 'px';
    document.body.appendChild(d); setTimeout(() => d.remove(), 850);
  }
  const bump = q => { const x = el && el.querySelector(q); if (!x) return; x.classList.remove('rf-bump'); void x.offsetWidth; x.classList.add('rf-bump'); setTimeout(() => x && x.classList.remove('rf-bump'), 120); };
  const fire = (q, c) => { const x = el && el.querySelector(q); if (!x) return null; x.classList.remove(c); void x.offsetWidth; x.classList.add(c); return x; };
  function setLive(ch, mu, dmg) {
    live = {ch, mu, dmg}; const a = el && el.querySelector('#rf-ch'), b = el && el.querySelector('#rf-mu');
    if (a) a.firstChild.nodeValue = fmt(ch); if (b) b.firstChild.nodeValue = fmtM(mu);
  }
  async function playTurn() {
    if (busy || !run || !run.fight || !run.fight.sel.length) return; const me = el;
    try { await turn(me); } catch (e) { try { console.error(e); } catch (x) {} }
    if (el === me && busy) { busy = false; live = null; if (run) draw(); }
  }
  async function turn(me) {
    const c = run.fight; busy = true;
    const plan = RF.score(run, c, c.sel), base = RF.score(run, c, []);
    live = {ch: 0, mu: base.mu, dmg: 0}; draw();
    let n = 0, gap = 300;
    for (const e of plan.ev) {
      if (el !== me) return;
      const d = e.d, tgt = e.t === 'rune' ? fire(`[data-rf="rinfo"][data-k="${e.at}"]`, 'fire') : fire(`[data-rf="die"][data-k="${e.i}"]`, 'fire');
      if (d.ch) float(tgt, '+' + fmt(d.ch), 'ch'); if (d.mu) float(tgt, '+' + fmtM(d.mu), 'mu'); if (d.xm && d.xm !== 1) float(tgt, '×' + fmtM(d.xm), 'xm');
      if (d.bl) float(tgt, '+' + d.bl, 'bl'); if (d.he) float(tgt, '+' + d.he, 'he'); if (d.go) float(tgt, '+' + d.go, 'go');
      if (d.xm) sfx('mult', n); else if (e.re) sfx('retrigger', n); else if (d.mu) sfx('pop', n + 2); else if (d.ch) sfx('pop', n); else if (d.bl) sfx('shield'); else if (d.he) sfx('heal'); else if (d.go) sfx('gold');
      setLive(e.ch, e.mu, 0); if (d.ch) bump('#rf-ch'); if (d.mu || d.xm) bump('#rf-mu');
      n++; await wait(gap); gap = Math.max(120, gap * .88);
    }
    if (el !== me) return;
    /* Total : le chiffre monte, l'écran tremble selon la taille du coup */
    const tot = el.querySelector('#rf-tot'), dmg = plan.dmg, f = c.foe, big = dmg >= f.hp * .5 || dmg >= 1000;
    if (tot) { tot.classList.add('big'); const steps = 12; for (let s = 1; s <= steps; s++) { tot.innerHTML = `= <b>${fmt(dmg * s / steps)}</b>`; await wait(30); } }
    sfx(dmg >= f.hp ? 'crit' : big ? 'slam' : 'impact', .8, n); if (big && !reduce()) { el.classList.remove('rf-shake', 'rf-flash'); void el.offsetWidth; el.classList.add('rf-shake', 'rf-flash'); }
    const res = RF.play(run, c); store();
    const fe = el.querySelector('#rf-foe'); if (fe) { fe.classList.remove('hit'); void fe.offsetWidth; fe.classList.add('hit'); float(fe.querySelector('img'), '−' + fmt(dmg), 'dmg'); }
    const bar = el.querySelector('#rf-fhp'), num = el.querySelector('#rf-fhpn'); if (bar) bar.style.width = (f.hp / f.max * 100) + '%'; if (num) num.textContent = fmt(f.hp);
    await wait(650);
    if (res && res.hits && res.hits.length) { const h = res.hits[0]; sfx(h.loss > 0 ? 'hurt' : 'shield'); live = null; draw();
      const hp = el && el.querySelector('.rf-hp'); if (hp) float(hp, h.loss > 0 ? '−' + h.loss : t('Bloqué', 'Blocked'), h.loss > 0 ? 'mu' : 'bl');
      if (res.riposte) { const fe2 = el.querySelector('#rf-foe img'); float(fe2, '−' + fmt(res.riposte), 'dmg'); }
      if (h.loss > 0 && el && !reduce()) { el.classList.remove('rf-shake'); void el.offsetWidth; el.classList.add('rf-shake'); }
      await wait(650); }
    busy = false; live = null;
    if (c.over === 'win') { saveBest(run); if (run.over === 'win') { const b = best(); b.wins = (b.wins || 0) + 1; try { localStorage.setItem(BEST, JSON.stringify(b)); } catch (e) {} sfx('win'); music('victory'); screen = 'end'; store(); draw(); return; }
      sfx('gold'); screen = 'pay'; music('camp'); store(); draw(); return; }
    if (c.over === 'lose' || run.over === 'lose') { saveBest(run); sfx('lose'); music('calm'); screen = 'end'; store(); draw(); return; }
    sfx('toss'); draw(); el && el.querySelectorAll('.rf-die').forEach(d => d.classList.add('roll'));
  }

  function moodFight() { const c = run && run.fight; music(c ? (run.kind === 2 ? 'boss' : run.kind === 1 ? 'elite' : 'fight') : 'calm'); }
  function newRun() { run = RF.newRun({cls: cls(), free: true, hpBonus: hpBonus()}); RF.startFight(run); screen = 'fight'; pop = null; store(); moodFight(); sfx('toss'); draw(); el && el.querySelectorAll('.rf-die').forEach(d => d.classList.add('roll')); }
  /* Équipement : petit bonus de vie (25 % au plus), le reste ne compte pas pour garder le jeu difficile */
  const hpBonus = () => { try { const s = RogueUI._sheet(), b = ArenaEngine.playerStats({}); return s && s.maxHp > b.maxHp ? Math.min(.25, (s.maxHp - b.maxHp) / b.maxHp / 2) : 0; } catch (e) { return 0; } };

  function onClick(ev) {
    const b = ev.target.closest('[data-rf]'); if (!b || !el) return; const a = b.dataset.rf;
    if (a === 'stay') return;
    if (a === 'popx') { pop = null; draw(); return; }
    if (a === 'close') { close(); return; }
    if (a === 'help') { pop = {t: 'help'}; draw(); return; }
    if (a === 'new') { newRun(); return; }
    if (a === 'resume') { run = stored(); if (!run) { draw(); return; } screen = run.shop ? 'shop' : run.fight && !run.fight.over ? 'fight' : 'shop'; if (screen === 'shop' && !run.shop) run.shop = RF.newShop(run); moodFight(); draw(); return; }
    if (a === 'hall') { if (run && run.over) { try { localStorage.removeItem(KEY); } catch (e) {} } run = null; screen = 'hall'; music('calm'); draw(); return; }
    if (!run) return;
    if (a === 'die' && screen === 'fight' && !busy) { RF.toggle(run, run.fight, +b.dataset.k); sfx('tick'); store(); draw(); return; }
    if (a === 'reroll' && !busy) { if (RF.reroll(run, run.fight)) { sfx('reroll'); store(); draw(); el.querySelectorAll('.rf-die:not(.sel)').forEach(d => d.classList.add('roll')); } return; }
    if (a === 'play') { playTurn(); return; }
    if (a === 'rinfo') { pop = {t: 'rune', k: +b.dataset.k}; draw(); return; }
    if (a === 'mv' && pop) { RF.move(run, pop.k, +b.dataset.d); pop.k += +b.dataset.d; sfx('tick'); store(); draw(); return; }
    if (a === 'sell' && pop && !busy) { const g = RF.sell(run, pop.k); pop = null; sfx('gold'); store(); draw(); return; }
    if (a === 'toshop') { RF.next(run); screen = 'shop'; store(); draw(); return; }
    if (a === 'buyr') { const r = RF.buyRune(run, +b.dataset.k); if (r === 'ok') sfx('buy'); else if (r === 'full') { try { toast(t('Tes 5 places sont pleines : vends une Rune d’abord.', 'All your slots are full: sell a Rune first.')); } catch (e) {} } store(); draw(); return; }
    if (a === 'buyi') { const k = +b.dataset.k, I = RF.ITEMS[run.shop.items[k].k]; if (I.face) { pop = {t: 'face', k}; draw(); return; } const r = RF.buyItem(run, k); if (r === 'ok') sfx(I.pot ? 'potion' : 'buy'); store(); draw(); return; }
    if (a === 'face' && pop && pop.t === 'face') { const r = RF.buyItem(run, pop.k, +b.dataset.d, +b.dataset.f); if (r === 'ok') { sfx('buy'); pop = null; } store(); draw(); return; }
    if (a === 'srr') { if (RF.shopReroll(run)) sfx('reroll'); store(); draw(); return; }
    if (a === 'go') { RF.leaveShop(run); screen = 'fight'; store(); moodFight(); sfx('toss'); draw(); el.querySelectorAll('.rf-die').forEach(d => d.classList.add('roll')); return; }
    if (a === 'endless') { RF.goEndless(run); screen = 'shop'; store(); draw(); return; }
  }

  function open() {
    if (el) return; css();
    el = document.createElement('div'); el.className = 'rf'; el.id = 'rf'; el.addEventListener('click', onClick);
    try { document.documentElement.classList.add('dnj-on'); } catch (e) {}
    el._onclose = () => { try { store(); } catch (e) {} el = null; run = null; pop = null; busy = false; live = null; screen = 'hall'; try { document.documentElement.classList.remove('dnj-on'); } catch (e) {} try { RogueMusic.stop(); } catch (e) {} try { render(); } catch (e) {} };
    document.body.appendChild(el); try { modals.push(el); } catch (e) {}
    screen = 'hall'; run = null; pop = null; music('calm'); draw();
  }
  function close() { if (!el) return; try { if (modals[modals.length - 1] === el) { closeModal(); return; } const k = modals.indexOf(el); if (k >= 0) modals.splice(k, 1); } catch (e) {} const f = el._onclose; el.remove(); f(); }
  /* Pour les tests */
  const _state = () => ({screen, run, busy, pop});
  const _set = r => { run = r; screen = r && r.shop ? 'shop' : 'fight'; draw(); };
  return {open, close, _state, _set, _draw: () => draw(), _play: () => playTurn()};
})();
