/* Le Puits des Runes (12.212.0, mode test) : écran du jeu de cartes. Règles dans rf-engine.js.
   Ouvert depuis le hall de l'Arène (bouton du mode test). Run en cours gardée sur l'appareil (localStorage runelift-rf),
   record dans runelift-rf-best. Aucune récompense tant que le propriétaire n'a pas validé le jeu.
   Toutes les classes d'état sont préfixées rf- : une classe courte (ex. « flash ») peut exister dans l'appli et casser l'écran (12.211.0). */
const RFUI = (() => {
  'use strict';
  const t = (fr, en) => T(fr, en), nm = n => t(n[0], n[1]), en = () => { try { return isEN(); } catch (e) { return false; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const KEY = 'runelift-rf', BEST = 'runelift-rf-best';
  /* Icônes Lucide (tracés d'origine) */
  const IP = {
    f: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    g: '<line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
    e: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    o: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    roll: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    crown: '<path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/>',
    skull: '<path d="m12.5 17-.5-1-.5 1h1z"/><path d="M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="12" r="1"/>',
    left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
    spark: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/>',
    scroll: '<path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
    gem: '<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    sword: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    list: '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>'
  };
  const i = (k, sz = 16) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IP[k] || ''}</svg>`;
  /* Couleurs des éléments sur une carte claire */
  const SC = {f: '#d9480f', g: '#0b74b5', e: '#b7791f', o: '#6d28d9'};
  /* Images de Runes déjà faites (Arène) quand le thème va ; sinon une tuile dessinée */
  const RPIC = {fureur: 'colere', orage: 'tempete', jumeaux: 'jumeaux', duelliste: 'duel', echo: 'echo', hydre: 'hydre', phenix: 'phenix', sang: 'soif', miroir: 'lien', glacon: 'sangfroid', forgeron: 'forgevive', lance: 'perce', acrobate: 'elan', sournois: 'chasseur', couronne: 'maitre', trinite: 'faux', banniere: 'egide', mystere: 'pacte'};
  const RICO = {braise: 'f', glace: 'g', nuit: 'o', bourse: 'coins', avare: 'coins', tresor: 'coins', savant: 'book', constellation: 'spark', baron: 'crown', rois: 'crown', masque: 'skull', sourire: 'spark', quatre: 'layers', raccourci: 'right', alliage: 'layers', abstrait: 'gem', eclipse: 'o', ouroboros: 'roll'};
  const runeArt = id => RPIC[id] ? `<img src="assets/arena/rune_${RPIC[id]}.webp" alt="" draggable="false">` : `<span class="rf-rico">${i(RICO[id] || 'spark', 24)}</span>`;
  const DIR = 'assets/dungeon/', BG = {catacombes: 'arena_dungeon_bg2', givre: 'biome_givre_arena2', forge: 'biome_forge_arena2', neant: 'biome_neant_arena2'};
  const foeName = id => { try { const d = ArenaEngine.FOE_INFO[id]; return d ? nm(d.name) : id; } catch (e) { return id; } };
  const foeArt = id => { try { return DIR + ArenaEngine.FOE_INFO[id].art + '.webp'; } catch (e) { return ''; } };
  const sfx = (k, a, b) => { try { RogueSfx.play(k, a, b); } catch (e) {} };
  const music = k => { try { RogueMusic.play(k); } catch (e) {} };
  const fmt = n => { n = Math.round(n); try { return n.toLocaleString(typeof LOC === 'function' ? LOC() : 'fr-CA'); } catch (e) { return String(n); } };
  const fmtM = m => { const v = Math.round(m * 100) / 100; return (v >= 1000 ? fmt(v) : String(v)).replace('.', t(',', '.')); };
  const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  let speed = 1;
  const wait = ms => new Promise(r => setTimeout(r, reduce() ? Math.min(ms, 30) : ms / speed));

  let el = null, run = null, screen = 'hall', busy = false, pop = null, anim = null, dealt = [];

  const store = () => { try { if (run && !run.over) localStorage.setItem(KEY, JSON.stringify(run)); else localStorage.removeItem(KEY); } catch (e) {} };
  const stored = () => { try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); return r && r.v === 2 ? r : null; } catch (e) { return null; } };
  const best0 = {ante: 0, kind: 0, dmg: 0, wins: 0, runs: 0};
  const best = () => { try { return {...best0, ...(JSON.parse(localStorage.getItem(BEST) || 'null') || {})}; } catch (e) { return {...best0}; } };
  function saveBest(r, won) { try { const b = best(); if (r.ante > b.ante || (r.ante === b.ante && r.kind > b.kind)) { b.ante = r.ante; b.kind = r.kind; } b.dmg = Math.max(b.dmg, r.best || 0); if (won) b.wins++; localStorage.setItem(BEST, JSON.stringify(b)); } catch (e) {} }
  const cls = () => { try { const k = (S.attr || {}).cls || 'g'; return RF.CLASSES[k] ? k : 'g'; } catch (e) { return 'g'; } };
  const KIND = k => [t('Petit ennemi', 'Small foe'), t('Gros ennemi', 'Big foe'), t('Boss', 'Boss')][k];
  const where = () => `${t('Prof.', 'Depth')} ${run.ante}${run.ante <= RF.TUNE.antes ? '/' + RF.TUNE.antes : ''} · ${KIND(run.kind)}`;

  function css() {
    if (document.getElementById('rf-css')) return;
    const s = document.createElement('style'); s.id = 'rf-css';
    s.textContent = `
.rf{position:fixed;inset:0;z-index:9500;background:#0b0a0f center/cover no-repeat;color:#f4f1ea;display:flex;flex-direction:column;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;font-variant-numeric:tabular-nums}
.rf:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 30%,rgba(10,8,14,.35),rgba(6,5,9,.92) 75%);pointer-events:none}
.rf>*{position:relative}
.rf-wrap{flex:1;display:flex;flex-direction:column;gap:7px;padding:calc(env(safe-area-inset-top) + 8px) 10px calc(env(safe-area-inset-bottom) + 10px);max-width:560px;width:100%;margin:0 auto;min-height:0}
.rf-scroll{overflow-y:auto}
.rf-top{display:flex;align-items:center;gap:7px}.rf-top b{flex:1;font-size:15px;line-height:1.15;min-width:0}.rf-top small{display:block;font-weight:600;color:#b9b3a6;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rf-ib{width:38px;height:38px;border-radius:11px;border:1px solid #3a3442;background:#17141d;color:#f4f1ea;display:grid;place-items:center;flex:none;padding:0}
.rf-gold{display:flex;align-items:center;gap:4px;font-weight:900;color:#facc15;background:#1d1812;border:1px solid #4a3b16;border-radius:11px;padding:0 9px;height:38px}
.rf-lives{display:flex;gap:1px;color:#ef4444;align-items:center;height:38px}.rf-lives .rf-lx{color:#3f3a45}
.rf-bar1{display:flex;gap:6px;align-items:stretch}
.rf-runes{flex:1;display:flex;gap:5px;min-width:0}
.rf-rune{flex:1;max-width:58px;aspect-ratio:1;border-radius:11px;border:2px solid var(--rc,#555);background:#16131b;padding:0;display:grid;place-items:center;overflow:hidden;position:relative;color:var(--rc)}
.rf-rune img{width:100%;height:100%;object-fit:cover}.rf-rune.rf-slot{border-style:dashed;border-color:#3a3442;opacity:.5}.rf-rune.rf-off{filter:grayscale(1) brightness(.45)}
.rf-rune .rf-rv{position:absolute;bottom:1px;right:3px;font-size:10px;font-weight:900;color:#fff;text-shadow:0 1px 2px #000}
.rf-rico{display:grid;place-items:center;width:100%;height:100%;background:radial-gradient(circle at 50% 38%,color-mix(in srgb,var(--rc) 40%,transparent),#120f17 75%)}
.rf-jig{animation:rfJig .34s ease-out}@keyframes rfJig{0%{transform:none}30%{transform:scale(1.2) rotate(-7deg)}60%{transform:scale(1.08) rotate(5deg)}100%{transform:none}}
.rf-cons{display:flex;gap:5px}.rf-con{width:40px;border-radius:9px;border:2px solid #6d28d9;background:linear-gradient(170deg,#2e1d4a,#15101f);color:#c4b5fd;display:grid;place-items:center;padding:0}.rf-con.rf-g{border-color:#0e7490;background:linear-gradient(170deg,#0f3446,#101820);color:#67e8f9}.rf-con.rf-slot{border:2px dashed #3a3442;background:none}
.rf-foe{display:flex;gap:10px;align-items:center;background:rgba(20,17,26,.8);border:1px solid #352d3d;border-radius:14px;padding:7px 10px}
.rf-foe img{width:70px;height:70px;object-fit:contain;flex:none;filter:drop-shadow(0 5px 8px #000)}
.rf-foe.rf-hit img{animation:rfHit .45s}@keyframes rfHit{0%,100%{transform:none}25%{transform:translateX(-8px) scale(.94);filter:brightness(3) drop-shadow(0 0 14px #ef4444)}55%{transform:translateX(7px)}}
.rf-fi{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}.rf-fi b{font-size:15px}.rf-fhp{display:flex;align-items:center;gap:7px;font-weight:900;font-size:15px}
.rf-bar{flex:1;height:11px;border-radius:6px;background:#2a2430;overflow:hidden}.rf-bar i{display:block;height:100%;background:linear-gradient(90deg,#b91c1c,#f87171);transition:width .5s}
.rf-mod{background:#2a1520;border:1px solid #7f1d1d;color:#fecaca;border-radius:9px;padding:5px 8px;font-size:12px;line-height:1.3}.rf-mod b{color:#fff}
.rf-score{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px;background:rgba(14,12,18,.88);border:1px solid #352d3d;border-radius:14px;padding:7px 8px;position:relative}
.rf-hn{grid-column:1/-1;text-align:center;font-weight:900;font-size:15px;min-height:20px;letter-spacing:.2px}.rf-hn small{color:#b9b3a6;font-weight:700;margin-left:5px}
.rf-ch,.rf-mu{border-radius:11px;padding:6px 4px;text-align:center;font-size:27px;font-weight:900;line-height:1;transition:transform .1s}
.rf-ch{background:#1d4ed8;box-shadow:inset 0 -3px 0 #1e3a8a}.rf-mu{background:#dc2626;box-shadow:inset 0 -3px 0 #7f1d1d}
.rf-x{font-size:22px;font-weight:900}.rf-bump{transform:scale(1.16)}
.rf-tot{grid-column:1/-1;text-align:center;font-weight:800;font-size:14px;color:#e7e2d6;min-height:22px}.rf-tot b{font-size:21px;color:#fde68a}
.rf-tot.rf-big b{font-size:clamp(30px,10vw,44px);color:#fff;text-shadow:0 0 16px #f59e0b,0 0 3px #000;display:inline-block;animation:rfBoom .45s ease-out}@keyframes rfBoom{0%{transform:scale(.3)}60%{transform:scale(1.25)}100%{transform:scale(1)}}
.rf-score.rf-blaze{box-shadow:0 0 0 2px #f59e0b,0 0 26px 6px rgba(245,158,11,.55),0 -14px 30px -4px rgba(239,68,68,.7);animation:rfBlaze .5s ease-in-out infinite alternate}@keyframes rfBlaze{to{box-shadow:0 0 0 2px #fde047,0 0 34px 10px rgba(245,158,11,.7),0 -22px 38px -2px rgba(239,68,68,.85)}}
.rf-info{display:flex;gap:6px;justify-content:center;font-size:12.5px;font-weight:800;flex-wrap:wrap}.rf-info span{background:#17141d;border:1px solid #352d3d;border-radius:9px;padding:4px 9px;display:flex;align-items:center;gap:5px}.rf-info .rf-h{color:#93c5fd}.rf-info .rf-d{color:#fca5a5}
.rf-info button{background:#17141d;border:1px solid #352d3d;border-radius:9px;padding:4px 9px;color:#e7e2d6;font-weight:800;font-size:12.5px;display:flex;align-items:center;gap:5px;font-family:inherit}
.rf-table{flex:1;min-height:92px;display:flex;align-items:center;justify-content:center;gap:4px;position:relative}
.rf-table .rf-hint{color:#a39d90;font-size:13px;text-align:center;padding:0 10px}
.rf-hand{position:relative;height:calc(var(--cw) * 1.4 + 46px);margin:0 8px}
.rf-hand .rf-card{position:absolute;left:var(--x);bottom:22px;transform:translateY(var(--y)) rotate(var(--r));transform-origin:50% 120%;transition:transform .16s ease-out,left .2s ease-out}
.rf-hand .rf-card.rf-sel{transform:translateY(calc(var(--y) - 24px)) rotate(var(--r));box-shadow:0 0 0 2px #fde68a,0 10px 18px rgba(0,0,0,.6)}
.rf-card{--cw:62px;width:var(--cw);height:calc(var(--cw) * 1.4);border-radius:8px;background:linear-gradient(165deg,#fdf6e6,#eadcbe);border:1.5px solid #2a2118;box-shadow:0 3px 7px rgba(0,0,0,.55);color:var(--sc);overflow:hidden;padding:0;flex:none;font-family:inherit;position:relative}
.rf-card .rf-cr{position:absolute;top:3px;left:4px;display:flex;flex-direction:column;align-items:center;font-weight:900;font-size:calc(var(--cw) * .27);line-height:1;gap:1px}
.rf-card .rf-cr2{top:auto;left:auto;bottom:3px;right:4px;transform:rotate(180deg)}
.rf-card .rf-cc{position:absolute;inset:0;display:grid;place-items:center}
.rf-card .rf-fl{font-weight:900;font-size:calc(var(--cw) * .42);font-family:Georgia,serif;width:56%;height:48%;display:grid;place-items:center;border:1.5px solid currentColor;border-radius:6px;background:color-mix(in srgb,var(--sc) 12%,transparent)}
.rf-card .rf-badge{position:absolute;left:50%;bottom:3px;transform:translateX(-50%);font-size:10px;font-weight:900;padding:0 5px;border-radius:6px;color:#fff;white-space:nowrap}
.rf-card .rf-seal{position:absolute;right:3px;top:4px;width:11px;height:11px;border-radius:50%;box-shadow:0 0 0 1.5px #fff8}
.rf-e-bonus{background:linear-gradient(165deg,#e3efff,#b9d1f5)}.rf-e-mult{background:linear-gradient(165deg,#ffe4e4,#f5b5b5)}
.rf-e-verre{background:linear-gradient(135deg,rgba(235,247,255,.92),rgba(170,205,235,.6) 55%,rgba(235,247,255,.85));border-color:#7fb2d8}
.rf-e-acier{background:linear-gradient(160deg,#e2e8f0,#94a3b8 50%,#cbd5e1)}.rf-e-or{background:linear-gradient(160deg,#fff1b8,#e9b949 50%,#fbe08a);border-color:#8a6116}
.rf-e-chance{background:linear-gradient(165deg,#e7fbe9,#b6e8bd)}.rf-e-pierre{background:radial-gradient(circle at 30% 30%,#9ca3af,#4b5563 70%);color:#f3f4f6;border-color:#1f2937}
.rf-d-brill:after,.rf-d-holo:after,.rf-d-poly:after{content:"";position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen;background-size:250% 250%;animation:rfSheen 3s linear infinite}
.rf-d-brill:after{background-image:linear-gradient(115deg,transparent 30%,rgba(120,180,255,.55) 45%,rgba(255,255,255,.7) 50%,rgba(120,180,255,.55) 55%,transparent 70%)}
.rf-d-holo:after{background-image:linear-gradient(115deg,rgba(255,0,128,.35),rgba(0,255,255,.35),rgba(255,255,0,.35),rgba(255,0,128,.35))}
.rf-d-poly{animation:rfPoly 4s linear infinite}.rf-d-poly:after{background-image:linear-gradient(60deg,rgba(255,80,80,.3),rgba(80,255,120,.3),rgba(80,120,255,.3),rgba(255,80,80,.3))}
@keyframes rfSheen{from{background-position:0% 0%}to{background-position:250% 250%}}@keyframes rfPoly{to{filter:hue-rotate(360deg)}}
.rf-card.rf-dim{filter:brightness(.45) saturate(.5)}
.rf-card.rf-boing{animation:rfCard .3s ease-out}@keyframes rfCard{0%{transform:none}35%{transform:translateY(-10px) scale(1.14) rotate(-3deg)}100%{transform:none}}
.rf-hand .rf-card.rf-boing{animation:none;box-shadow:0 0 0 3px #fde68a,0 0 18px #fde68a}
.rf-hand .rf-card.rf-deal{animation:rfDeal .34s ease-out backwards}@keyframes rfDeal{from{transform:translate(120px,40px) rotate(25deg);opacity:0}}
.rf-hand .rf-card.rf-out{transition:transform .28s ease-in,opacity .28s;transform:translateY(140px) rotate(20deg)!important;opacity:0}
.rf-table .rf-card{animation:rfUp .28s ease-out backwards}@keyframes rfUp{from{transform:translateY(130px) scale(.9);opacity:.3}}
.rf-table .rf-card.rf-on{margin-top:-14px}
.rf-btns{display:flex;gap:7px}.rf-btn{flex:1;min-height:50px;border-radius:13px;border:1px solid #3a3442;background:#1c1822;color:#f4f1ea;font-weight:900;font-size:15px;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 8px;font-family:inherit}
.rf-btn.rf-pri{background:linear-gradient(180deg,#2563eb,#1e40af);border-color:#1d4ed8}.rf-btn.rf-red{background:linear-gradient(180deg,#e11d48,#9f1239);border-color:#be123c}.rf-btn.rf-gld{background:linear-gradient(180deg,#ca8a04,#854d0e);border-color:#a16207}
.rf-btn:disabled{opacity:.38}.rf-btn small{font-weight:700;opacity:.85}
.rf-sort{flex:0 0 auto;min-width:0;padding:0 10px;font-size:12px;flex-direction:column;gap:0;line-height:1.1}
.rf-why{text-align:center;color:#fca5a5;font-size:12px;min-height:16px;font-weight:700}
.rf-float{position:fixed;z-index:9600;pointer-events:none;font-weight:900;font-size:21px;text-shadow:0 2px 4px #000,0 0 2px #000;animation:rfFl .75s ease-out forwards;white-space:nowrap}
.rf-float.rf-fch{color:#7cb7ff}.rf-float.rf-fmu{color:#ff8080}.rf-float.rf-fxm{color:#fff;background:#dc2626;padding:1px 7px;border-radius:8px;font-size:24px}.rf-float.rf-fgo{color:#fde047}.rf-float.rf-fdm{color:#fff;font-size:38px}.rf-float.rf-fx{color:#d1d5db;font-size:15px}
@keyframes rfFl{0%{transform:translate(-50%,0) scale(.5);opacity:0}20%{opacity:1;transform:translate(-50%,-14px) scale(1.15)}100%{transform:translate(-50%,-50px) scale(1);opacity:0}}
.rf.rf-shake{animation:rfShake .4s}@keyframes rfShake{0%,100%{transform:none}20%{transform:translate(-7px,3px)}40%{transform:translate(6px,-4px)}60%{transform:translate(-4px,2px)}80%{transform:translate(3px,-1px)}}
.rf.rf-flash:after{content:"";position:absolute;inset:0;background:#fff;opacity:0;animation:rfFlash .35s;pointer-events:none}@keyframes rfFlash{20%{opacity:.3}}
.rf-card2{background:rgba(20,17,26,.9);border:1px solid #352d3d;border-radius:14px;padding:11px}
.rf-card2 h3{margin:0 0 8px;font-size:13px;color:#fde68a;letter-spacing:.4px;text-transform:uppercase}
.rf-title{text-align:center;padding:6px 0}.rf-title b{display:block;font-size:30px;text-shadow:0 0 20px rgba(225,29,72,.6)}.rf-title small{color:#b9b3a6}
.rf-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.rf-stats div{background:rgba(20,17,26,.88);border:1px solid #352d3d;border-radius:13px;padding:9px 4px;text-align:center}.rf-stats b{display:block;font-size:21px}.rf-stats small{color:#b9b3a6;font-size:11px}
.rf-shop{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.rf-it{background:#16131b;border:2px solid var(--rc,#3a3442);border-radius:13px;padding:9px;display:flex;flex-direction:column;gap:6px;align-items:center;text-align:center;color:#f4f1ea;font-family:inherit}
.rf-it .rf-rune,.rf-it .rf-pk{width:62px;height:62px;flex:none;max-width:none}.rf-it b{font-size:13.5px;line-height:1.2}.rf-it em{font-style:normal;font-size:11px;font-weight:800;color:var(--rc)}
.rf-it .rf-price{display:flex;align-items:center;gap:4px;color:#facc15;font-weight:900}.rf-it.rf-sold{opacity:.3}
.rf-pk{border-radius:12px;display:grid;place-items:center;color:#fff;background:linear-gradient(160deg,var(--pa),var(--pb));box-shadow:inset 0 0 0 2px rgba(255,255,255,.25);width:62px;height:62px;flex:none}
.rf-pay{display:flex;flex-direction:column;gap:6px;font-weight:700}.rf-pay div{display:flex;justify-content:space-between;border-bottom:1px dashed #3a3442;padding-bottom:5px}.rf-pay span:last-child{color:#facc15}
.rf-pop{position:fixed;inset:0;z-index:9700;background:rgba(0,0,0,.62);display:flex;align-items:flex-end;justify-content:center}
.rf-sheet{width:100%;max-width:560px;background:#16131b;border:1px solid #352d3d;border-radius:20px 20px 0 0;padding:16px 16px calc(env(safe-area-inset-bottom) + 16px);display:flex;flex-direction:column;gap:10px;max-height:88vh;overflow-y:auto}
.rf-sheet h2{margin:0;font-size:19px}.rf-sheet p{margin:0;color:#d6cfc1;line-height:1.45;font-size:14px}.rf-row{display:flex;align-items:center;gap:11px}.rf-row>div{flex:1;min-width:0}
.rf-tbl{width:100%;border-collapse:collapse;font-size:13.5px}.rf-tbl td{padding:6px 4px;border-bottom:1px solid #2a2430}.rf-tbl td:nth-child(2){text-align:center;color:#b9b3a6}.rf-tbl .rf-c{color:#7cb7ff;font-weight:900;text-align:right}.rf-tbl .rf-m{color:#ff8080;font-weight:900}
.rf-deck{display:flex;flex-direction:column;gap:6px}.rf-deck>div{display:flex;flex-wrap:wrap;gap:3px}.rf-deck .rf-card{--cw:36px}.rf-deck .rf-card.rf-gone{opacity:.25}
.rf-grid{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.rf-grid .rf-card{--cw:58px}.rf-grid .rf-card.rf-sel{box-shadow:0 0 0 3px #fde68a;transform:translateY(-6px)}
.rf-opts{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.rf-opts .rf-it{width:150px}.rf-opts .rf-card{--cw:66px}
.rf-pagehd{display:flex;align-items:center;gap:8px;justify-content:space-between}
@media (max-height:740px){.rf-foe img{width:54px;height:54px}.rf-ch,.rf-mu{font-size:22px}.rf-btn{min-height:44px}.rf-table{min-height:80px}.rf-wrap{gap:5px}}
@media (prefers-reduced-motion:reduce){.rf *,.rf{animation-duration:.01s!important;transition-duration:.01s!important}}`;
    document.head.appendChild(s);
  }

  /* ---------- Cartes ---------- */
  function cardHtml(c, {cls = '', style = '', act = 'card', small, k} = {}) {
    if (!c) return '';
    const stone = c.en === 'pierre', rk = stone ? '' : RF.rankTxt(c.r, en()), face = !stone && c.r >= 11 && c.r <= 13;
    const kl = ['rf-card', c.en ? 'rf-e-' + c.en : '', c.ed ? 'rf-d-' + c.ed : '', cls].filter(Boolean).join(' ');
    const corner = stone ? '' : `<span class="rf-cr">${rk}${i(c.s, small ? 8 : 11)}</span><span class="rf-cr rf-cr2">${rk}${i(c.s, small ? 8 : 11)}</span>`;
    const mid = stone ? i('gem', small ? 14 : 26) : face ? `<span class="rf-fl">${rk}</span>` : i(c.s, small ? 14 : 28);
    const badge = c.en === 'bonus' ? ['+30', '#2563eb'] : c.en === 'mult' ? ['+4', '#dc2626'] : c.en === 'verre' ? ['×2', '#0e7490'] : c.en === 'acier' ? ['×1,5', '#475569'] : c.en === 'or' ? ['+3', '#a16207'] : c.en === 'chance' ? ['?', '#15803d'] : c.en === 'pierre' ? ['+50', '#111827'] : null;
    const lab = stone ? t('Pierre', 'Stone') : `${rk} ${nm(RF.SUITS[c.s].n)}${c.en ? ', ' + nm(RF.ENH[c.en].n) : ''}${c.ed ? ', ' + nm(RF.EDI[c.ed].n) : ''}`;
    return `<button class="${kl}" data-rf="${act}" data-cid="${c.id}"${k != null ? ` data-k="${k}"` : ''} style="--sc:${stone ? '#f3f4f6' : SC[c.s]};${style}" aria-label="${esc(lab)}">${corner}<span class="rf-cc">${mid}</span>${badge && !small ? `<span class="rf-badge" style="background:${badge[1]}">${badge[0].replace(',', t(',', '.'))}</span>` : ''}${c.sc ? `<span class="rf-seal" style="background:${c.sc === 'rouge' ? '#dc2626' : '#eab308'}"></span>` : ''}</button>`;
  }
  const card = id => RF.cardOf(run, id);
  /* Main en éventail : position, rotation et creux calculés selon le nombre de cartes */
  function handHtml() {
    const f = run.fight, n = f.hand.length, W = Math.min(el ? el.clientWidth - 46 : 344, 520), cw = Math.min(84, Math.max(54, Math.floor(W / 5.1)));
    const step = n > 1 ? Math.min(cw + 4, (W - cw) / (n - 1)) : 0, x0 = (W - (step * (n - 1) + cw)) / 2, mid = (n - 1) / 2;
    return `<div class="rf-hand" style="--cw:${cw}px">${f.hand.map((id, k) => {
      const d = k - mid, sel = f.sel.includes(id), di = dealt.indexOf(id);
      return cardHtml(card(id), {cls: (sel ? 'rf-sel ' : '') + (di >= 0 ? 'rf-deal' : ''), style: `--cw:${cw}px;--x:${(x0 + k * step).toFixed(1)}px;--r:${(d * 1.5).toFixed(1)}deg;--y:${(d * d * 1.3).toFixed(1)}px;z-index:${k + 1};animation-delay:${Math.max(0, di) * 60}ms`});
    }).join('')}</div>`;
  }

  /* ---------- Morceaux d'écran ---------- */
  const lives = () => `<span class="rf-lives" aria-label="${t('Vies', 'Lives')} ${run.lives}/${run.livesMax}">${Array.from({length: run.livesMax}, (x, k) => `<span class="${k < run.lives ? '' : 'rf-lx'}">${i('heart', 15)}</span>`).join('')}</span>`;
  const top = (title, sub) => `<div class="rf-top"><button class="rf-ib" data-rf="close" aria-label="${t('Quitter', 'Leave')}">${i('x', 18)}</button><b>${title}${sub ? `<small>${sub}</small>` : ''}</b>${run ? lives() + `<span class="rf-gold">${i('coins', 15)}${run.gold}</span>` : ''}<button class="rf-ib" data-rf="help" aria-label="${t('Comment jouer', 'How to play')}">${i('help', 18)}</button></div>`;
  function runeTile(id, k, off, tag = 'rinfo') {
    const R0 = RF.RUNES[id], col = RF.RAR[R0.r].col, v = RF.cnt(run, id);
    return `<button class="rf-rune${off ? ' rf-off' : ''}" data-rf="${tag}" data-k="${k}" style="--rc:${col}" aria-label="${esc(nm(R0.n))}">${runeArt(id)}${v ? `<span class="rf-rv">${v}</span>` : ''}</button>`;
  }
  function runesRow() {
    const n = RF.slots(run), f = run.fight, off = f && !f.over && f.mod === 'voleur' ? run.runes.length - 1 : -1, L = [];
    for (let k = 0; k < n; k++) L.push(run.runes[k] ? runeTile(run.runes[k], k, k === off) : `<span class="rf-rune rf-slot"></span>`);
    const C = []; for (let k = 0; k < RF.consSlots(run); k++) { const id = run.cons[k]; C.push(id ? `<button class="rf-con${RF.CONS[id].kind === 'grim' ? ' rf-g' : ''}" data-rf="cinfo" data-k="${k}" aria-label="${esc(nm(RF.CONS[id].n))}">${i(RF.CONS[id].kind === 'grim' ? 'book' : 'scroll', 20)}</button>` : `<span class="rf-con rf-slot"></span>`); }
    return `<div class="rf-bar1"><div class="rf-runes">${L.join('')}</div><div class="rf-cons">${C.join('')}</div></div>`;
  }
  const modBox = mod => mod ? `<div class="rf-mod"><b>${esc(nm(RF.MODS[mod].n))}</b> · ${esc(nm(RF.MODS[mod].d))}</div>` : '';

  function fightHtml() {
    const f = run.fight, foe = f.foe, A = anim;
    let hn = '', ch = '', mu = '';
    if (A) { hn = A.hn || ''; ch = fmt(A.ch); mu = fmtM(A.mu); }
    else if (f.sel.length) { const ev = RF.evalHand(RF.selCards(run, f), RF.flags(run, f)), hv = RF.handVal(run, ev.type), half = f.mod === 'fer'; hn = `${esc(nm(RF.HANDS[ev.type].n))}<small>${t('niv.', 'lvl')} ${hv.lv}</small>`; ch = fmt(half ? Math.ceil(hv.ch / 2) : hv.ch); mu = fmtM(half ? Math.max(1, Math.ceil(hv.mu / 2)) : hv.mu); }
    const can = RF.canPlay(run, f), why = !A && f.sel.length && !can.ok ? (can.why === 'psyche' ? t('La Psyché : joue 5 cartes.', 'The Psyche: play 5 cards.') : can.why === 'oeil' ? t('L’Œil : cette main a déjà été jouée.', 'The Eye: this hand was already played.') : can.why === 'bouche' ? t('La Bouche : rejoue la même sorte de main.', 'The Mouth: play the same hand type again.') : '') : '';
    const table = A && A.played ? A.played.map(id => cardHtml(card(id) || A.gone[id], {act: 'x', cls: (A.sc.includes(id) ? 'rf-on' : 'rf-dim'), style: '--cw:64px'})).join('') : `<div class="rf-hint">${f.n === 0 ? t('Touche jusqu’à 5 cartes pour former une main : paire, suite, couleur…', 'Tap up to 5 cards to make a hand: pair, straight, flush…') : t('Choisis ta prochaine main.', 'Pick your next hand.')}</div>`;
    return `${top(where(), esc(foeName(foe.id)))}
      ${runesRow()}
      <div class="rf-foe" id="rf-foe"><img src="${foeArt(foe.id)}" alt="" onerror="this.style.visibility='hidden'"><div class="rf-fi"><b>${esc(foeName(foe.id))}</b>
        <div class="rf-fhp">${i('heart', 15)}<div class="rf-bar"><i id="rf-fbar" style="width:${foe.hp / foe.max * 100}%"></i></div><span id="rf-fhpn">${fmt(foe.hp)}</span></div></div></div>
      ${modBox(f.mod)}
      <div class="rf-score" id="rf-score"><div class="rf-hn" id="rf-hn">${hn || '&nbsp;'}</div><div class="rf-ch" id="rf-ch">${ch || '0'}</div><div class="rf-x">×</div><div class="rf-mu" id="rf-mu">${mu || '0'}</div><div class="rf-tot" id="rf-tot">&nbsp;</div></div>
      <div class="rf-info"><span class="rf-h">${i('sword', 13)} ${t('Frappes', 'Strikes')} ${f.hands}</span><span class="rf-d">${i('trash', 13)} ${t('Défausses', 'Discards')} ${f.discards}</span><button data-rf="deck">${i('layers', 13)} ${f.pile.length}/${run.deck.length}</button><button data-rf="hands">${i('list', 13)} ${t('Mains', 'Hands')}</button></div>
      <div class="rf-table" id="rf-table">${table}</div>
      <div class="rf-why">${why}</div>
      ${handHtml()}
      <div class="rf-btns"><button class="rf-btn rf-sort" data-rf="sort">${t('Trier', 'Sort')}<small>${f.sort === 's' ? t('élément', 'suit') : t('valeur', 'rank')}</small></button><button class="rf-btn rf-red" data-rf="disc" ${f.sel.length && f.discards > 0 && !A ? '' : 'disabled'}>${t('Défausser', 'Discard')}</button><button class="rf-btn rf-pri" data-rf="play" ${can.ok && !A ? '' : 'disabled'}>${t('Jouer', 'Play')}</button></div>`;
  }

  function winHtml() {
    const p = run.last || {}, line = (a, b) => b ? `<div><span>${a}</span><span>+${b}</span></div>` : '';
    const tot = (p.base || 0) + (p.left || 0) + (p.interest || 0) + (p.extra || 0);
    return `${top(t('Ennemi vaincu', 'Enemy slain'), where())}
      <div class="rf-title"><b>${run.kind === 2 ? t('Boss abattu', 'Boss down') : t('Victoire', 'Victory')}</b><small>${t('Plus gros coup', 'Biggest hit')} : ${fmt(run.best)}</small></div>
      <div class="rf-card2"><h3>${t('Or gagné', 'Gold earned')} · +${tot}</h3><div class="rf-pay">${line(KIND(run.kind), p.base)}${line(t(`Frappes restantes (${p.left})`, `Strikes left (${p.left})`), p.left)}${line(t('Intérêts (1 par 5 Or, 5 au plus)', 'Interest (1 per 5 Gold, 5 max)'), p.interest)}${line(t('Runes, cartes et classe', 'Runes, cards and class'), p.extra)}</div></div>
      <div style="flex:1"></div>
      <div class="rf-btns"><button class="rf-btn rf-gld" data-rf="toshop">${t('À la boutique', 'To the shop')} ${i('right', 18)}</button></div>`;
  }
  function failHtml() {
    const f = run.fight;
    return `${top(t('Il a survécu', 'It survived'), where())}
      <div class="rf-title"><b>${t('−1 Vie', '−1 Life')}</b><small>${esc(foeName(f.foe.id))} ${t(`garde ${fmt(f.foe.hp)} de vie et te frappe.`, `keeps ${fmt(f.foe.hp)} health and strikes you.`)}</small></div>
      <div class="rf-card2"><p style="margin:0;color:#d6cfc1;line-height:1.45">${t(`Il te reste ${run.lives} Vie${run.lives > 1 ? 's' : ''}. Pas d’Or pour ce combat. Monte tes mains avec des Grimoires et cherche des Runes qui multiplient.`, `You have ${run.lives} ${run.lives > 1 ? 'Lives' : 'Life'} left. No Gold for this fight. Level up your hands with Grimoires and look for Runes that multiply.`)}</p></div>
      <div style="flex:1"></div>
      <div class="rf-btns"><button class="rf-btn rf-gld" data-rf="toshop">${t('À la boutique', 'To the shop')} ${i('right', 18)}</button></div>`;
  }

  const PKC = {pr: ['#7c3aed', '#3b0764', 'gem'], pg: ['#0e7490', '#083344', 'book'], pp: ['#6d28d9', '#2e1065', 'scroll'], pc: ['#b45309', '#431407', 'layers']};
  const consTile = id => { const g = RF.CONS[id].kind === 'grim'; return `<span class="rf-pk" style="--pa:${g ? '#0e7490' : '#6d28d9'};--pb:${g ? '#083344' : '#2e1065'}">${i(g ? 'book' : 'scroll', 28)}</span>`; };
  function shopHtml() {
    const s = run.shop, nk = run.kind, B = run.boss;
    const items = s.items.map((o, k) => {
      if (o.t === 'rune') { const R0 = RF.RUNES[o.id], col = RF.RAR[R0.r].col; return `<button class="rf-it${o.sold ? ' rf-sold' : ''}" style="--rc:${col}" data-rf="sitem" data-k="${k}" ${o.sold ? 'disabled' : ''}><span class="rf-rune" style="--rc:${col}">${runeArt(o.id)}</span><b>${esc(nm(R0.n))}</b><em>${esc(nm(RF.RAR[R0.r].n))}</em><span class="rf-price">${i('coins', 14)}${o.p}</span></button>`; }
      const C = RF.CONS[o.id]; return `<button class="rf-it${o.sold ? ' rf-sold' : ''}" style="--rc:${C.kind === 'grim' ? '#22d3ee' : '#a78bfa'}" data-rf="sitem" data-k="${k}" ${o.sold ? 'disabled' : ''}>${consTile(o.id)}<b>${esc(nm(C.n))}</b><em>${C.kind === 'grim' ? t('Grimoire', 'Grimoire') : t('Parchemin', 'Scroll')}</em><span class="rf-price">${i('coins', 14)}${o.p}</span></button>`;
    }).join('');
    const packs = s.packs.map((o, k) => { const P = RF.PACKS[o.k], c = PKC[o.k]; return `<button class="rf-it${o.sold ? ' rf-sold' : ''}" style="--rc:${c[0]}" data-rf="spack" data-k="${k}" ${o.sold ? 'disabled' : ''}><span class="rf-pk" style="--pa:${c[0]};--pb:${c[1]}">${i(c[2], 28)}</span><b>${esc(nm(P.n))}</b><em>${esc(nm(P.d))}</em><span class="rf-price">${i('coins', 14)}${o.p}</span></button>`; }).join('');
    const nextTxt = nk === 2 ? `${t('Prochain : le Boss', 'Next: the Boss')} ${esc(foeName(B.foe))} · ${t('vie', 'health')} ${fmt(RF.hpOf(run.ante, 2) * (B.mod === 'mur' ? 2 : B.mod === 'aiguille' ? .5 : 1))}` : `${t('Prochain', 'Next')} : ${KIND(nk).toLowerCase()} · ${t('vie', 'health')} ${fmt(RF.hpOf(run.ante, nk))}`;
    return `${top(t('Boutique', 'Shop'), where())}
      ${runesRow()}
      <div class="rf-scroll" style="flex:1;display:flex;flex-direction:column;gap:8px;min-height:0">
        <div class="rf-card2"><div class="rf-pagehd"><h3 style="margin:0">${t('À vendre', 'For sale')}</h3><button class="rf-btn" style="flex:0 0 auto;min-height:34px;font-size:13px" data-rf="hands">${i('list', 14)} ${t('Mains', 'Hands')}</button></div><div class="rf-shop" style="margin-top:8px">${items}</div></div>
        <div class="rf-card2"><h3>${t('Paquets', 'Packs')}</h3><div class="rf-shop">${packs}</div></div>
        <div class="rf-card2"><h3>${nextTxt}</h3>${nk === 2 ? modBox(B.mod) : `<p style="margin:0;color:#b9b3a6;font-size:13px">${t('Boss de cette Profondeur', 'This Depth’s Boss')} : ${esc(foeName(B.foe))}, ${esc(nm(RF.MODS[B.mod].n))} (${esc(nm(RF.MODS[B.mod].d))})</p>`}</div>
      </div>
      <div class="rf-btns"><button class="rf-btn" data-rf="srr" ${run.gold < s.cost ? 'disabled' : ''}>${i('roll', 17)} ${t('Relancer', 'Reroll')} · ${s.cost}</button><button class="rf-btn rf-red" data-rf="go">${t('Combattre', 'Fight')} ${i('right', 18)}</button></div>`;
  }

  function packHtml() {
    const P = run.pack, D = RF.PACKS[P.k];
    let opts = '';
    if (P.k === 'pr') opts = P.opts.map((id, k) => { const R0 = RF.RUNES[id], col = RF.RAR[R0.r].col; return `<button class="rf-it" style="--rc:${col}" data-rf="popt" data-k="${k}"><span class="rf-rune" style="--rc:${col}">${runeArt(id)}</span><b>${esc(nm(R0.n))}</b><em>${esc(nm(RF.RAR[R0.r].n))}</em><small style="color:#cfc8ba;font-size:12px;line-height:1.35">${esc(t(...R0.d(run)))}</small></button>`; }).join('');
    else if (P.k === 'pc') opts = P.opts.map((c, k) => `<div class="rf-it" style="--rc:#f59e0b;width:110px">${cardHtml(c, {act: 'popt', k, style: '--cw:66px'})}<small style="color:#cfc8ba;font-size:11.5px;line-height:1.3">${esc(cardDesc(c))}</small></div>`).join('');
    else opts = P.opts.map((id, k) => { const C = RF.CONS[id]; return `<button class="rf-it" style="--rc:${C.kind === 'grim' ? '#22d3ee' : '#a78bfa'}" data-rf="popt" data-k="${k}">${consTile(id)}<b>${esc(nm(C.n))}</b><small style="color:#cfc8ba;font-size:12px;line-height:1.35">${esc(t(...C.d(run)))}</small></button>`; }).join('');
    const grid = P.hand ? `<div class="rf-card2"><h3>${t('Choisis d’abord les cartes à changer', 'First pick the cards to change')} (${P.sel.length})</h3><div class="rf-grid">${P.hand.map(id => cardHtml(card(id), {act: 'pcard', cls: P.sel.includes(id) ? 'rf-sel' : ''})).join('')}</div></div>` : '';
    return `${top(nm(D.n), nm(D.d))}
      <div class="rf-scroll" style="flex:1;display:flex;flex-direction:column;gap:8px;min-height:0">
        <div class="rf-opts">${opts}</div>${grid}
      </div>
      <div class="rf-btns"><button class="rf-btn" data-rf="pskip">${t('Passer', 'Skip')}</button></div>`;
  }
  function cardDesc(c) {
    const L = [c.en === 'pierre' ? nm(RF.ENH.pierre.n) : `${RF.rankTxt(c.r, en())} ${t('de', 'of')} ${nm(RF.SUITS[c.s].n)}`];
    if (c.en) L.push((c.en === 'pierre' ? '' : nm(RF.ENH[c.en].n) + ' : ') + nm(RF.ENH[c.en].d));
    if (c.ed) L.push(nm(RF.EDI[c.ed].n) + ' : ' + nm(RF.EDI[c.ed].d)); if (c.sc) L.push(nm(RF.SEAL[c.sc].n) + ' : ' + nm(RF.SEAL[c.sc].d));
    return L.join(' · ');
  }

  function hallHtml() {
    const b = best(), k = stored(), C = RF.CLASSES[cls()];
    return `${top(t('Le Puits des Runes', 'The Rune Well'), t('Mode test', 'Test mode'))}
      <div class="rf-scroll" style="flex:1;display:flex;flex-direction:column;gap:8px;min-height:0">
      <div class="rf-title"><b>${t('Le Puits des Runes', 'The Rune Well')}</b><small>${t('8 Profondeurs, 3 combats chacune, puis l’infini', '8 Depths, 3 fights each, then endless')}</small></div>
      <div class="rf-grid" style="pointer-events:none">${[{id: -1, r: 14, s: 'f'}, {id: -2, r: 13, s: 'g', en: 'or'}, {id: -3, r: 12, s: 'e', ed: 'holo'}, {id: -4, r: 11, s: 'o', en: 'verre'}, {id: -5, r: 10, s: 'f', sc: 'rouge'}].map(c => cardHtml(c, {act: 'x', style: '--cw:54px'})).join('')}</div>
      <div class="rf-stats"><div><b>${b.ante || '–'}</b><small>${t('Profondeur record', 'Best depth')}</small></div><div><b>${b.dmg ? fmt(b.dmg) : '–'}</b><small>${t('plus gros coup', 'biggest hit')}</small></div><div><b>${b.wins}</b><small>${t('runs gagnées', 'runs won')}</small></div></div>
      <div class="rf-card2"><h3>${t('Ta classe', 'Your class')}</h3><p style="margin:0"><b>${esc(nm(C.n))}</b> · ${esc(nm(C.d))}</p></div>
      <div class="rf-card2"><h3>${t('Le principe', 'The idea')}</h3><p style="margin:0;color:#d6cfc1;line-height:1.5;font-size:14px">${t('Tu as 8 cartes de Runes en main. Joue des mains de poker : paire, suite, couleur, full… Chaque main fait des <b style="color:#7cb7ff">points</b> × un <b style="color:#ff8080">multi</b>, et chaque carte qui compte ajoute ses points. Tes Runes s’ajoutent et se multiplient : trouve le combo qui explose. Tu as 4 Frappes pour abattre l’ennemi.', 'You hold 8 Rune cards. Play poker hands: pair, straight, flush, full house… Each hand scores <b style="color:#7cb7ff">chips</b> × <b style="color:#ff8080">mult</b>, and every scoring card adds its chips. Your Runes add and multiply: find the combo that explodes. You have 4 Strikes to bring the enemy down.')}</p></div>
      <p class="rf-why" style="color:#a39d90">${t('Mode test : sans Clé et sans récompense.', 'Test mode: no Key, no rewards.')}</p>
      </div>
      <div class="rf-btns">${k ? `<button class="rf-btn" data-rf="new">${t('Nouvelle run', 'New run')}</button><button class="rf-btn rf-red" data-rf="resume">${t('Reprendre', 'Resume')} · ${t('Prof.', 'Depth')} ${k.ante}</button>` : `<button class="rf-btn rf-red" data-rf="new">${t('Commencer', 'Start')}</button>`}</div>`;
  }
  function endHtml() {
    const w = run.over === 'win';
    return `${top(w ? t('Victoire', 'Victory') : t('Fin de la run', 'Run over'), where())}
      <div class="rf-title"><b>${w ? t('Le Puits est vaincu', 'The Well is conquered') : t('Tu es tombé', 'You fell')}</b><small>${w ? t('Les 8 Profondeurs sont à toi.', 'All 8 Depths are yours.') : t(`Profondeur ${run.ante}, ${KIND(run.kind).toLowerCase()}.`, `Depth ${run.ante}, ${KIND(run.kind).toLowerCase()}.`)}</small></div>
      <div class="rf-stats"><div><b>${fmt(run.best)}</b><small>${t('plus gros coup', 'biggest hit')}</small></div><div><b>${run.kills}</b><small>${t('ennemis vaincus', 'enemies slain')}</small></div><div><b>${run.hands}</b><small>${t('mains jouées', 'hands played')}</small></div></div>
      ${run.runes.length ? `<div class="rf-card2"><h3>${t('Tes Runes', 'Your Runes')}</h3>${runesRow()}</div>` : ''}
      <div style="flex:1"></div>
      <div class="rf-btns">${w ? `<button class="rf-btn" data-rf="hall">${t('Terminer', 'Finish')}</button><button class="rf-btn rf-red" data-rf="endless">${t('Mode infini', 'Endless')}</button>` : `<button class="rf-btn" data-rf="hall">${t('Quitter', 'Leave')}</button><button class="rf-btn rf-red" data-rf="new">${t('Rejouer', 'Play again')}</button>`}</div>`;
  }

  /* Fenêtres du bas */
  function popHtml() {
    if (!pop) return '';
    const sheet = (body, cta = '') => `<div class="rf-pop" data-rf="popx"><div class="rf-sheet" data-rf="stay">${body}${cta}<button class="rf-btn" data-rf="popx">${t('Fermer', 'Close')}</button></div></div>`;
    const rar = R0 => `<em style="color:${RF.RAR[R0.r].col};font-style:normal;font-weight:800;font-size:12px">${esc(nm(RF.RAR[R0.r].n))}</em>`;
    if (pop.t === 'rune') { const id = run.runes[pop.k]; if (!id) return ''; const R0 = RF.RUNES[id];
      return sheet(`<div class="rf-row"><span class="rf-rune" style="--rc:${RF.RAR[R0.r].col};width:64px;max-width:64px;flex:none">${runeArt(id)}</span><div><h2>${esc(nm(R0.n))}</h2>${rar(R0)}</div></div><p>${esc(t(...R0.d(run)))}</p><p style="color:#a39d90;font-size:12.5px">${t('Les Runes jouent de gauche à droite : mets celles qui multiplient (×) à droite.', 'Runes trigger left to right: put the ones that multiply (×) on the right.')}</p>`,
        `<div class="rf-btns"><button class="rf-btn" data-rf="mv" data-d="-1" ${pop.k > 0 && !busy ? '' : 'disabled'}>${i('left', 18)}</button><button class="rf-btn" data-rf="mv" data-d="1" ${pop.k < run.runes.length - 1 && !busy ? '' : 'disabled'}>${i('right', 18)}</button><button class="rf-btn rf-gld" data-rf="sell" ${busy ? 'disabled' : ''}>${t('Vendre', 'Sell')} +${RF.sellPrice(id)}</button></div>`); }
    if (pop.t === 'cons') { const id = run.cons[pop.k]; if (!id) return ''; const C = RF.CONS[id], f = run.fight, inF = screen === 'fight' && f && !f.over, need = C.kind === 'parch' ? C.sel : [0, 0], n = inF ? f.sel.length : 0, ok = need[1] === 0 || (inF && n >= need[0] && n <= need[1]);
      const hint = need[1] > 0 ? (inF ? t(`Cartes choisies dans ta main : ${n}.`, `Cards selected in your hand: ${n}.`) : t('À utiliser pendant un combat, sur des cartes choisies dans ta main.', 'Use it during a fight, on cards selected in your hand.')) : '';
      return sheet(`<div class="rf-row">${consTile(id)}<div><h2>${esc(nm(C.n))}</h2></div></div><p>${esc(t(...C.d(run)))}</p>${hint ? `<p style="color:#fde68a;font-size:13px">${hint}</p>` : ''}`,
        `<div class="rf-btns"><button class="rf-btn rf-gld" data-rf="csell">${t('Vendre', 'Sell')} +1</button><button class="rf-btn rf-pri" data-rf="cuse" ${ok && !busy ? '' : 'disabled'}>${t('Utiliser', 'Use')}</button></div>`); }
    if (pop.t === 'sitem') { const o = run.shop.items[pop.k]; const isR = o.t === 'rune', D = isR ? RF.RUNES[o.id] : RF.CONS[o.id];
      return sheet(`<div class="rf-row">${isR ? `<span class="rf-rune" style="--rc:${RF.RAR[D.r].col};width:64px;max-width:64px;flex:none">${runeArt(o.id)}</span>` : consTile(o.id)}<div><h2>${esc(nm(D.n))}</h2>${isR ? rar(D) : ''}</div></div><p>${esc(t(...D.d(run)))}</p>`,
        `<button class="rf-btn rf-gld" data-rf="buy" ${run.gold >= o.p && !o.sold ? '' : 'disabled'}>${t('Acheter', 'Buy')} · ${i('coins', 15)} ${o.p}</button>`); }
    if (pop.t === 'spack') { const o = run.shop.packs[pop.k], P = RF.PACKS[o.k], c = PKC[o.k];
      return sheet(`<div class="rf-row"><span class="rf-pk" style="--pa:${c[0]};--pb:${c[1]}">${i(c[2], 28)}</span><div><h2>${esc(nm(P.n))}</h2></div></div><p>${esc(nm(P.d))}</p>`, `<button class="rf-btn rf-gld" data-rf="open" ${run.gold >= o.p && !o.sold ? '' : 'disabled'}>${t('Ouvrir', 'Open')} · ${i('coins', 15)} ${o.p}</button>`); }
    if (pop.t === 'hands') return sheet(`<h2>${t('Tes mains', 'Your hands')}</h2><table class="rf-tbl">${RF.HK.slice().reverse().map(k => { const v = RF.handVal(run, k); return `<tr><td><b>${esc(nm(RF.HANDS[k].n))}</b></td><td>${t('niv.', 'lvl')} ${v.lv}</td><td class="rf-c">${v.ch}</td><td class="rf-m">× ${v.mu}</td><td style="text-align:right;color:#a39d90">${run.hl[k].n}×</td></tr>`; }).join('')}</table><p style="color:#a39d90;font-size:12.5px">${t('Les Grimoires montent une main d’un niveau. Dernière colonne : combien de fois tu l’as jouée.', 'Grimoires level up a hand. Last column: how many times you played it.')}</p>`);
    if (pop.t === 'deck') { const f = run.fight && !run.fight.over ? run.fight : null, pile = f ? f.pile : null, gone = c => pile && !pile.includes(c.id) ? 'rf-gone' : '';
      return sheet(`<h2>${t('Ton paquet', 'Your deck')} · ${run.deck.length}</h2>${pile ? `<p style="font-size:13px">${t(`${pile.length} cartes à piocher ; les cartes pâles sont déjà sorties.`, `${pile.length} cards left to draw; faded cards are already out.`)}</p>` : ''}<div class="rf-deck">${RF.SK.map(s => `<div>${run.deck.filter(c => c.s === s && c.en !== 'pierre').sort((a, b) => b.r - a.r).map(c => cardHtml(c, {act: 'x', small: 1, cls: gone(c)})).join('')}</div>`).join('')}<div>${run.deck.filter(c => c.en === 'pierre').map(c => cardHtml(c, {act: 'x', small: 1, cls: gone(c)})).join('')}</div></div>`); }
    if (pop.t === 'help') return sheet(`<h2>${t('Comment jouer', 'How to play')}</h2>
      <p>${t('<b>Un combat.</b> Tu as 8 cartes en main. Touche de 1 à 5 cartes, puis « Jouer » (une Frappe) ou « Défausser » (pour en piocher d’autres). 4 Frappes et 3 Défausses par combat.', '<b>A fight.</b> You hold 8 cards. Tap 1 to 5 cards, then “Play” (a Strike) or “Discard” (to draw new ones). 4 Strikes and 3 Discards per fight.')}</p>
      <p>${t('<b>Les mains.</b> Carte haute, Paire, Double paire, Brelan, Suite (5 valeurs qui se suivent), Couleur (5 du même élément), Full, Carré, Quinte flush. Plus la main est rare, plus ses points et son multi sont gros. Seules les cartes qui forment la main comptent.', '<b>Hands.</b> High card, Pair, Two pair, Three of a kind, Straight (5 ranks in a row), Flush (5 of one element), Full house, Four of a kind, Straight flush. Rarer hands have bigger chips and mult. Only the cards that make the hand score.')}</p>
      <p>${t('<b>Le calcul.</b> Points de la main + points de chaque carte qui compte (As 11, figures 10), puis les Runes de gauche à droite. Dégâts = points × multi.', '<b>Scoring.</b> Hand chips + each scoring card’s chips (Ace 11, faces 10), then Runes left to right. Damage = chips × mult.')}</p>
      <p>${t('<b>Si l’ennemi survit</b> à tes 4 Frappes, tu perds une Vie. Plus de Vies : fin de la run.', '<b>If the enemy survives</b> your 4 Strikes, you lose a Life. No Lives left: the run ends.')}</p>
      <p>${t('<b>La boutique.</b> Runes (5 places), Grimoires (montent une main), Parchemins (changent tes cartes : Verre, Acier, Or…), et Paquets. Garder de l’Or rapporte des intérêts. Chaque Boss change une règle : il est annoncé d’avance.', '<b>The shop.</b> Runes (5 slots), Grimoires (level up a hand), Scrolls (change your cards: Glass, Steel, Gold…), and Packs. Saving Gold earns interest. Each Boss changes a rule: it is shown in advance.')}</p>
      <p style="color:#a39d90;font-size:12.5px">${t('Pendant le calcul, touche l’écran pour accélérer.', 'During scoring, tap the screen to speed up.')}</p>`);
    return '';
  }

  function draw() {
    if (!el) return;
    const b = run && run.fight ? run.fight.biome : run ? RF.biome(run.ante).k : 'catacombes';
    el.style.backgroundImage = `url(${DIR}${BG[b] || BG.catacombes}.webp)`;
    if (screen !== 'fight') el.querySelectorAll('.rf-float').forEach(x => x.remove());
    const body = !run ? hallHtml() : screen === 'fight' && run.fight ? fightHtml() : screen === 'win' ? winHtml() : screen === 'fail' ? failHtml() : screen === 'pack' && run.pack ? packHtml() : screen === 'shop' && run.shop ? shopHtml() : screen === 'end' ? endHtml() : hallHtml();
    const fl = [...el.querySelectorAll('.rf-float')];
    el.innerHTML = `<div class="rf-wrap">${body}</div>${popHtml()}`;
    fl.forEach(x => el.appendChild(x));
    dealt = [];
  }

  /* ---------- Animation du calcul ---------- */
  function float(target, txt, k) {
    if (!el || !target) return; const r = target.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'rf-float ' + k; d.textContent = txt; d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top - 2) + 'px';
    el.appendChild(d); setTimeout(() => d.remove(), 800);
  }
  const q = s => el && el.querySelector(s);
  const kick = (x, c) => { if (!x) return; x.classList.remove(c); void x.offsetWidth; x.classList.add(c); };
  const setNum = (s, v) => { const x = q(s); if (x) { x.textContent = v; kick(x, 'rf-bump'); setTimeout(() => x && x.classList.remove('rf-bump'), 110); } };
  async function playTurn() {
    if (busy || !run || !run.fight || !RF.canPlay(run, run.fight).ok) return; const me = el;
    try { await turn(me); } catch (e) { try { console.error(e); } catch (x) {} }
    if (el === me && busy) { busy = false; anim = null; if (run) draw(); }
  }
  async function turn(me) {
    const f = run.fight; busy = true; speed = 1;
    const ids = f.hand.filter(id => f.sel.includes(id)), gone = {}; ids.forEach(id => { gone[id] = {...card(id)}; });
    const hand0 = f.hand.slice(), res = RF.play(run, f); if (!res) { busy = false; draw(); return; }
    store();
    /* les cartes montent sur la table, la main reste sans elles le temps du calcul */
    anim = {played: ids, sc: res.scoring, gone, hn: '', ch: 0, mu: 0, k: 0};
    const after = f.hand.slice(); f.hand = hand0.filter(id => !ids.includes(id)); draw(); f.hand = after;
    sfx('toss'); await wait(380);
    for (const e of res.ev) {
      if (el !== me) return;
      if (e.t === 'hand') { anim.hn = `${esc(nm(RF.HANDS[e.type].n))}<small>${t('niv.', 'lvl')} ${e.lv}</small>`; const hn = q('#rf-hn'); if (hn) hn.innerHTML = anim.hn; anim.ch = e.ch; anim.mu = e.mu; setNum('#rf-ch', fmt(e.ch)); setNum('#rf-mu', fmtM(e.mu)); sfx('land', 0, 1); await wait(420); continue; }
      const d = e.d || {}; let tgt = null;
      if (e.t === 'rune') tgt = q(`.rf-runes [data-k="${e.at}"]`);
      else if (e.t === 'held') tgt = q(`.rf-hand [data-cid="${e.id}"]`);
      else tgt = q(`.rf-table [data-cid="${e.id}"]`);
      if (e.t === 'dead') { if (tgt) { kick(tgt, 'rf-jig'); float(tgt, t('Neutralisée', 'Debuffed'), 'rf-fx'); } sfx('drop'); await wait(260); continue; }
      if (tgt) kick(tgt, e.t === 'rune' ? 'rf-jig' : 'rf-boing');
      if (e.t === 'rune' && e.id != null) { const c2 = q(`.rf-table [data-cid="${e.id}"]`) || q(`.rf-hand [data-cid="${e.id}"]`); if (c2) kick(c2, 'rf-boing'); }
      if (d.ch) { float(tgt, '+' + fmt(d.ch), 'rf-fch'); setNum('#rf-ch', fmt(e.ch)); }
      if (d.mu) { float(tgt, '+' + fmtM(d.mu) + ' ' + t('multi', 'mult'), 'rf-fmu'); setNum('#rf-mu', fmtM(e.mu)); }
      if (d.xm && d.xm !== 1) { float(tgt, '×' + fmtM(d.xm), 'rf-fxm'); setNum('#rf-mu', fmtM(e.mu)); if (!reduce()) kick(el, 'rf-shake'); }
      if (d.go) float(tgt, '+' + d.go + ' ' + t('Or', 'Gold'), 'rf-fgo');
      anim.ch = e.ch; anim.mu = e.mu; const step = ++anim.k;
      if (d.xm && d.xm !== 1) sfx('mult', step + 4); else if (d.mu) sfx('mult', step); else if (d.go) sfx('gold'); else sfx('pop', step);
      await wait(Math.max(110, 340 - step * 14));
    }
    if (el !== me) return;
    /* le total monte, l'écran tremble selon la taille du coup */
    const dmg = res.dmg, foe = f.foe, hp0 = foe.hp + dmg, kill = foe.hp <= 0, tot = q('#rf-tot'), sc = q('#rf-score');
    if (tot) { tot.classList.add('rf-big'); const N = 14; for (let s = 1; s <= N; s++) { tot.innerHTML = `<b>${fmt(dmg * s / N)}</b>`; if (sc && dmg * s / N >= hp0) sc.classList.add('rf-blaze'); await wait(32); } }
    const big = kill || dmg >= hp0 * .5; sfx(kill ? 'crit' : big ? 'slam' : 'impact', .9, anim.k);
    if (big && !reduce()) { el.classList.remove('rf-shake', 'rf-flash'); void el.offsetWidth; el.classList.add('rf-shake', 'rf-flash'); }
    const fe = q('#rf-foe'); if (fe) { kick(fe, 'rf-hit'); float(fe.querySelector('img'), '−' + fmt(dmg), 'rf-fdm'); }
    const bar = q('#rf-fbar'), num = q('#rf-fhpn'); if (bar) bar.style.width = (foe.hp / foe.max * 100) + '%';
    if (num) { const N = 10; for (let s = 1; s <= N; s++) { num.textContent = fmt(hp0 - (hp0 - foe.hp) * s / N); await wait(30); } }
    await wait(650);
    if (el !== me) return;
    busy = false; anim = null;
    if (res.win) { if (run.over === 'win') { saveBest(run, true); store(); screen = 'end'; sfx('win'); music('victory'); draw(); return; } screen = 'win'; sfx('win'); music('calm'); store(); draw(); return; }
    if (res.fail) { if (run.over) { saveBest(run, run.over === 'win'); store(); screen = 'end'; sfx(run.over === 'win' ? 'win' : 'lose'); music(run.over === 'win' ? 'victory' : 'calm'); draw(); return; } saveBest(run, false); screen = 'fail'; sfx('hurt'); kick(el, 'rf-shake'); store(); draw(); return; }
    dealt = f.hand.filter(id => !hand0.includes(id)); sfx('toss'); draw();
    if (res.hooked && res.hooked.length) say(t('Le Crochet a défaussé 2 cartes.', 'The Hook discarded 2 cards.'));
  }
  async function doDiscard() {
    const f = run.fight; if (busy || !f.sel.length || f.discards <= 0) return; busy = true;
    f.sel.forEach(id => { const x = q(`.rf-hand [data-cid="${id}"]`); if (x) x.classList.add('rf-out'); }); sfx('drop'); await wait(260);
    if (!el || run.fight !== f) { busy = false; return; }
    const before = f.hand.slice(); RF.discard(run, f); dealt = f.hand.filter(id => !before.includes(id)); busy = false; store(); sfx('toss'); draw();
  }

  function moodFight() { music(run && run.fight ? (run.kind === 2 ? 'boss' : run.kind === 1 ? 'elite' : 'fight') : 'calm'); }
  function goFight() { RF.leaveShop(run); screen = 'fight'; dealt = run.fight.hand.slice(); store(); moodFight(); sfx('toss'); draw(); }
  function newRun() { run = RF.newRun({cls: cls(), free: true}); try { const b = best(); b.runs++; localStorage.setItem(BEST, JSON.stringify(b)); } catch (e) {} RF.startFight(run); screen = 'fight'; pop = null; dealt = run.fight.hand.slice(); store(); moodFight(); sfx('toss'); draw(); }
  const say = m => { try { toast(m); } catch (e) {} };

  function onClick(ev) {
    if (busy && anim && !ev.target.closest('[data-rf="close"]')) { speed = 3; return; }
    const b = ev.target.closest('[data-rf]'); if (!b || !el) return; const a = b.dataset.rf, k = +b.dataset.k;
    if (a === 'stay' || a === 'x') return;
    if (a === 'popx') { pop = null; draw(); return; }
    if (a === 'close') { close(); return; }
    if (a === 'help') { pop = {t: 'help'}; draw(); return; }
    if (a === 'new') { newRun(); return; }
    if (a === 'resume') { run = stored(); if (!run) { draw(); return; } const f = run.fight; screen = run.pack ? 'pack' : run.shop ? 'shop' : f && !f.over ? 'fight' : f && f.over === 'win' ? 'win' : f && f.over === 'fail' ? 'fail' : 'shop'; if (screen === 'shop' && !run.shop) run.shop = RF.newShop(run); if (screen === 'fight') dealt = f.hand.slice(); moodFight(); draw(); return; }
    if (a === 'hall') { if (run && run.over) { try { localStorage.removeItem(KEY); } catch (e) {} } run = null; screen = 'hall'; music('calm'); draw(); return; }
    if (!run) return;
    if (a === 'hands') { pop = {t: 'hands'}; draw(); return; }
    if (a === 'deck') { pop = {t: 'deck'}; draw(); return; }
    if (a === 'rinfo') { pop = {t: 'rune', k}; draw(); return; }
    if (a === 'cinfo') { pop = {t: 'cons', k}; draw(); return; }
    if (busy) return;
    if (a === 'mv' && pop) { RF.move(run, pop.k, +b.dataset.d); pop.k += +b.dataset.d; sfx('tick'); store(); draw(); return; }
    if (a === 'sell' && pop) { RF.sell(run, pop.k); pop = null; sfx('gold'); store(); draw(); return; }
    if (a === 'csell' && pop) { RF.sellCons(run, pop.k); pop = null; sfx('gold'); store(); draw(); return; }
    if (a === 'cuse' && pop) { const id = run.cons[pop.k], r = RF.consUse(run, pop.k); if (r === 'ok') { pop = null; sfx(RF.CONS[id].kind === 'grim' ? 'mult' : 'buy', 6); say(nm(RF.CONS[id].n)); } else if (r === 'full') say(t('Plus de place.', 'No room left.')); else say(t('Choisis le bon nombre de cartes dans ta main.', 'Select the right number of cards in your hand.')); store(); draw(); return; }
    if (screen === 'fight') {
      const f = run.fight;
      if (a === 'card') { const id = +b.dataset.cid; if (f.hand.includes(id) && RF.toggle(run, f, id)) sfx('tick'); draw(); return; }
      if (a === 'sort') { RF.sortHand(run, f, f.sort === 's' ? 'r' : 's'); sfx('tick'); store(); draw(); return; }
      if (a === 'play') { playTurn(); return; }
      if (a === 'disc') { doDiscard(); return; }
    }
    if (a === 'toshop') { RF.next(run); screen = 'shop'; music('calm'); store(); draw(); return; }
    if (screen === 'shop') {
      if (a === 'sitem') { pop = {t: 'sitem', k}; draw(); return; }
      if (a === 'spack') { pop = {t: 'spack', k}; draw(); return; }
      if (a === 'buy' && pop) { const r = RF.buy(run, pop.k); if (r === 'ok') { sfx('buy'); pop = null; } else if (r === 'full') say(t('Tes places de Runes sont pleines : vends-en une d’abord.', 'Your Rune slots are full: sell one first.')); else if (r === 'cfull') say(t('Tes places de consommables sont pleines.', 'Your consumable slots are full.')); store(); draw(); return; }
      if (a === 'open' && pop) { if (RF.openPack(run, pop.k) === 'ok') { pop = null; screen = 'pack'; sfx('buy'); } store(); draw(); return; }
      if (a === 'srr') { if (RF.reroll(run)) sfx('reroll'); store(); draw(); return; }
      if (a === 'go') { goFight(); return; }
    }
    if (screen === 'pack' && run.pack) {
      const P = run.pack;
      if (a === 'pcard') { const id = +b.dataset.cid, j = P.sel.indexOf(id); if (j >= 0) P.sel.splice(j, 1); else if (P.sel.length < 3) P.sel.push(id); sfx('tick'); draw(); return; }
      if (a === 'popt') { const r = RF.packPick(run, k); if (r === 'ok') { sfx(P.k === 'pg' ? 'mult' : 'buy', 6); screen = 'shop'; } else if (r === 'full') say(t('Plus de place pour une Rune : vends-en une ou passe.', 'No room for a Rune: sell one or skip.')); else if (r === 'sel') { const C = RF.CONS[P.opts[k]], s0 = C.sel[0], s1 = C.sel[1]; say(t(`Choisis ${s0 === s1 ? s0 : s0 + ' à ' + s1} carte${s1 > 1 ? 's' : ''} en bas d’abord.`, `Pick ${s0 === s1 ? s0 : s0 + ' to ' + s1} card${s1 > 1 ? 's' : ''} below first.`)); } store(); draw(); return; }
      if (a === 'pskip') { RF.skipPack(run); screen = 'shop'; store(); draw(); return; }
    }
    if (a === 'endless') { RF.goEndless(run); screen = 'shop'; store(); draw(); return; }
  }

  function open() {
    if (el) return; css();
    el = document.createElement('div'); el.className = 'rf'; el.id = 'rf'; el.addEventListener('click', onClick);
    try { document.documentElement.classList.add('dnj-on'); } catch (e) {}
    el._onclose = () => { try { store(); } catch (e) {} el = null; run = null; pop = null; busy = false; anim = null; screen = 'hall'; try { document.documentElement.classList.remove('dnj-on'); } catch (e) {} try { RogueMusic.stop(); } catch (e) {} try { render(); } catch (e) {} };
    document.body.appendChild(el); try { modals.push(el); } catch (e) {}
    screen = 'hall'; run = null; pop = null; music('calm'); draw();
  }
  function close() { if (!el) return; try { if (modals[modals.length - 1] === el) { closeModal(); return; } const k = modals.indexOf(el); if (k >= 0) modals.splice(k, 1); } catch (e) {} const f = el._onclose; el.remove(); f(); }
  window.addEventListener('resize', () => { if (el && screen === 'fight' && !busy) draw(); });
  /* Pour les tests */
  return {open, close, _state: () => ({screen, run, busy, pop}), _set: (r, sc) => { run = r; screen = sc || (r && r.shop ? 'shop' : 'fight'); draw(); }, _draw: () => draw()};
})();
