/* ===================== Sons du jeu (attaques, boss) : synthétisés, aucun fichier =====================
   Réglage : S.settings.sfx (activé par défaut), volume = celui des bips. */
let sfxM = null;
const sfxOn = () => S.settings.sfx !== false;
function ac() { ensureAudio(); if (!actx) throw new Error('audio'); if (!sfxM) { sfxM = actx.createGain(); sfxM.connect(actx.destination); } sfxM.gain.value = Math.min(1.2, Math.max(0, (S.settings.beepVol ?? 70) / 100)) * 0.9 * (S.settings.audioMute ? 0 : Math.max(0, Math.min(1, (S.settings.sfxVol ?? 100) / 100))); return actx; }
function noise(dur) { const c = ac(), b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; return s; }
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
function osc(type, f0, f1, t, dur, peak, a = 0.005) { const c = ac(), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, a, peak, dur); o.connect(g); g.connect(sfxM); o.start(t); o.stop(t + a + dur + 0.05); return o; }
function vib(type, f0, f1, t, dur, peak, rate, depth) { const c = ac(), o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur); l.frequency.value = rate; lg.gain.value = depth; l.connect(lg); lg.connect(o.frequency); env(g, t, .05, peak, dur); o.connect(g); g.connect(sfxM); o.start(t); l.start(t); o.stop(t + dur + .1); l.stop(t + dur + .1); }
function hit(t, k) { // impact « dans la chair » : coup sourd saturé, pas de métal
  const c = ac(), s = noise(.2), f = c.createBiquadFilter(), g = c.createGain(), ws = c.createWaveShaper(), cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 6); } ws.curve = cv;
  f.type = 'lowpass'; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(250, t + .12); env(g, t, .002, k, .14); s.connect(f); f.connect(ws); ws.connect(g); g.connect(sfxM); s.start(t); s.stop(t + .2);
}
function nz(t, dur, type, f0, f1, q, peak, a = 0.004) { const c = ac(), s = noise(dur + 0.1), f = c.createBiquadFilter(), g = c.createGain(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, a, peak, dur); s.connect(f); f.connect(g); g.connect(sfxM); s.start(t); s.stop(t + a + dur + 0.1); }
const FX = {
  slash(t) { nz(t, .08, 'bandpass', 2000, 6500, 1.5, .5, .02); const h = t + .08; osc('sine', 280, 95, h, .14, .9); hit(h, .6); },
  heavy(t) { nz(t, .38, 'bandpass', 150, 900, 1, .6, .3); osc('sawtooth', 50, 90, t, .38, .12, .3); const h = t + .4; osc('sine', 85, 24, h, 1.1, 1); hit(h, 1); hit(h + .015, .9); nz(h, 1.1, 'lowpass', 500, 40, .7, 1, .002); osc('triangle', 55, 28, h, .9, .7); for (let i = 0; i < 6; i++) nz(h + .1 + Math.random() * .5, .05, 'bandpass', 900 + Math.random() * 1500, 0, 3, .25); },
  fire(t) { nz(t, .55, 'lowpass', 400, 3500, 1, .7, .08); for (let i = 0; i < 9; i++) nz(t + .05 + Math.random() * .45, .03, 'highpass', 2500, 0, 1, .35); osc('sine', 120, 70, t + .1, .3, .35); },
  arrow(t) { osc('sine', 2600, 900, t, .22, .55, .01); osc('sine', 2610, 905, t, .22, .3, .01); nz(t, .22, 'bandpass', 2500, 900, 2, .7, .02); const h = t + .22; osc('sine', 230, 55, h, .25, 1); hit(h, .8); nz(h, .1, 'bandpass', 1300, 600, 2, .9, .002); },
  rain(t) { for (let i = 0; i < 7; i++) { const s = t + i * .075 + Math.random() * .03; osc('sine', 2600 - i * 130, 900, s, .17, .38, .01); nz(s, .15, 'bandpass', 2400, 900, 2, .4, .02); const h = s + .17; osc('sine', 210, 60, h, .16, .75); nz(h, .07, 'bandpass', 1300, 600, 2, .6, .002); } },
  holy(t) { [880, 1320, 1760, 2640].forEach((f, i) => osc('triangle', f, 0, t + i * .02, 1.2 - i * .15, .25 - i * .04, .01)); nz(t, .6, 'highpass', 6000, 0, .5, .08, .05); osc('sine', 110, 55, t, .3, .45); },
  heal(t) { [523, 659, 784, 1046].forEach((f, i) => osc('sine', f, 0, t + i * .09, .6, .28, .02)); nz(t, .8, 'highpass', 7000, 0, .5, .05, .2); },
  shadow(t) { nz(t, .35, 'bandpass', 300, 2500, 2, .6, .25); osc('sawtooth', 70, 55, t, .5, .18, .2); osc('sine', 1800, 400, t + .3, .12, .25); },
  nature(t) { [0, .08, .17].forEach(o => { osc('triangle', 420 - o * 300, 180, t + o, .08, .5); nz(t + o, .06, 'bandpass', 1500, 0, 4, .3); }); nz(t, .5, 'bandpass', 4000, 1800, .8, .12, .1); },
  roar(t) { const c = ac(), o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain(), ws = c.createWaveShaper(), curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 4); } ws.curve = curve; o.type = 'sawtooth'; o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(140, t + .2); o.frequency.linearRampToValueAtTime(80, t + .8); lfo.frequency.value = 18; lg.gain.value = 12; lfo.connect(lg); lg.connect(o.frequency); env(g, t, .06, .35, .8); o.connect(ws); ws.connect(g); g.connect(sfxM); o.start(t); lfo.start(t); o.stop(t + 1); lfo.stop(t + 1); nz(t, .7, 'bandpass', 500, 300, 1, .25, .06); },
  zen(t) { [[110, 1], [220, .5], [331, .3], [442, .18], [587, .1]].forEach(([f, k]) => osc('sine', f, f * .995, t, 3.2 * k + .8, .45 * k, .01)); },
  block(t) { nz(t, .07, 'bandpass', 1500, 4000, 1.5, .35, .02); const h = t + .07; osc('sine', 320, 240, h, .1, .7); nz(h, .09, 'lowpass', 1200, 300, 1, .7, .002); nz(h + .03, .25, 'bandpass', 3000, 600, 2, .45, .01); osc('triangle', 520, 140, h + .05, .35, .45, .01); },
  crit(t) { FX.slash(t); osc('square', 1568, 0, t + .08, .25, .12, .005); osc('triangle', 2093, 0, t + .14, .35, .15, .005); osc('sine', 90, 35, t + .05, .4, .7); },
  shield(t) { nz(t, .06, 'bandpass', 1200, 3000, 1.5, .4, .02); const h = t + .06; osc('sine', 160, 70, h, .22, 1); hit(h, .8); nz(h, .12, 'bandpass', 600, 300, 1.5, .7, .002); osc('triangle', 240, 200, h, .18, .35); },
  spear(t) { nz(t, .1, 'highpass', 1500, 6000, 1, .45, .06); const h = t + .12; osc('sine', 330, 110, h, .12, .9); nz(h, .05, 'bandpass', 2500, 0, 3, .7, .001); hit(h, .5); },
  charge(t) { for (let i = 0; i < 5; i++) { const s = t + i * .11; osc('sine', 110, 60, s, .07, .55); nz(s, .04, 'lowpass', 600, 0, 1, .4); } FX.heavy(t + .5); },
  hammer(t) { FX.heavy(t); [988, 1480, 1976].forEach((f, i) => osc('triangle', f, 0, t + .42 + i * .03, 1, .2, .01)); },
  combo(t) { [0, .12, .24].forEach((o, i) => { osc('sine', 260 + i * 30, 90, t + o, .12, .85); hit(t + o, .55 + i * .15); nz(t + o, .15, 'lowpass', 600, 2800, 1, .35, .02); }); },
  dagger(t) { nz(t, .05, 'highpass', 4000, 9000, 1, .5, .01); const h = t + .05; nz(h, .04, 'bandpass', 3500, 0, 4, .8, .001); osc('sine', 420, 160, h, .08, .6); nz(h + .03, .3, 'bandpass', 600, 200, 2, .3, .05); },
  orb(t) { osc('sine', 300, 1400, t, .25, .3, .02); osc('square', 600, 2800, t, .25, .06, .02); const h = t + .25; osc('sine', 1400, 200, h, .3, .5); [1046, 1568].forEach(f => osc('triangle', f, 0, h, .7, .18)); hit(h, .4); },
  bless(t) { [392, 494, 587, 784, 988, 1175].forEach((f, i) => osc('triangle', f, 0, t + i * .06, .9, .22, .003)); },
  thorns(t) { for (let i = 0; i < 5; i++) { const s = t + i * .05; nz(s, .05, 'bandpass', 1800 + i * 300, 0, 5, .55, .001); osc('triangle', 500 - i * 40, 200, s, .06, .35); } nz(t, .4, 'bandpass', 3500, 1500, 1, .2, .05); },
  trap(t) { osc('triangle', 900, 1500, t, .12, .25, .01); const h = t + .14; nz(h, .03, 'bandpass', 3000, 0, 5, 1, .001); osc('sine', 180, 60, h, .2, .9); nz(h + .02, .3, 'bandpass', 900, 700, 6, .35, .002); },
  phalanx(t) { [0, .1, .2].forEach(o => { osc('sine', 150, 80, t + o, .15, .8); nz(t + o, .08, 'bandpass', 700, 0, 2, .5, .002); }); osc('sawtooth', 110, 165, t + .3, .5, .12, .1); },
  enrage(t) { const c = ac(), o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(160, t + .5); o.frequency.linearRampToValueAtTime(60, t + 1.2); env(g, t, .1, .3, 1.1); o.connect(g); g.connect(sfxM); o.start(t); o.stop(t + 1.3); nz(t, 1.2, 'bandpass', 300, 900, 1.5, .4, .15); osc('sine', 55, 40, t, 1.2, .7, .1); },
  ice(t) { for (let i = 0; i < 8; i++) { const s = t + Math.random() * .5; osc('sine', 2500 + Math.random() * 2500, 0, s, .25, .12, .002); } nz(t, .6, 'highpass', 5000, 0, 1, .25, .2); nz(t + .1, .08, 'bandpass', 2000, 0, 6, .5, .001); },
  energy(t) { [659, 880, 1175].forEach((f, i) => osc('triangle', f, 0, t + i * .07, .4, .25, .005)); osc('sine', 1760, 0, t + .21, .5, .12); },
  victory(t) { [[523, 0, .18], [659, .18, .18], [784, .36, .18], [1046, .54, .7]].forEach(([f, o, d]) => { osc('square', f, 0, t + o, d, .09, .01); osc('triangle', f, 0, t + o, d + .1, .22, .01); }); osc('sine', 130, 65, t + .54, .8, .5); },
  b_fort(t) { nz(t, 1.2, 'lowpass', 300, 80, .8, 1, .1); for (let i = 0; i < 10; i++) nz(t + Math.random() * 1, .08, 'bandpass', 400 + Math.random() * 600, 0, 4, .35); osc('sine', 45, 30, t, 1.2, .8, .1); },
  b_colo(t) { [65, 98, 131, 196].forEach((f, i) => osc('triangle', f, f * .9, t, 1.6 - i * .2, .3 - i * .05, .05)); vib('sawtooth', 70, 55, t, 1.2, .12, 5, 4); },
  b_worm(t) { nz(t, .5, 'lowpass', 200, 900, 1, .9, .3); nz(t + .4, .7, 'bandpass', 4000, 2500, 1.5, .5, .05); osc('sine', 60, 35, t, 1.1, .7, .2); },
  b_spid(t) { for (let i = 0; i < 14; i++) nz(t + i * .045, .02, 'bandpass', 3000 + (i % 3) * 800, 0, 8, .5, .001); nz(t + .65, .6, 'highpass', 3500, 0, 1, .55, .05); },
  b_ice(t) { vib('sawtooth', 60, 45, t, 1.1, .2, 6, 3); osc('sine', 50, 35, t, 1.1, .7, .1); FX.ice(t + .7); },
  b_levi(t) { nz(t, 1.4, 'lowpass', 500, 150, .7, .8, .3); vib('sawtooth', 90, 60, t + .1, 1, .2, 9, 8); nz(t + .9, .9, 'lowpass', 4000, 80, .5, 1, .001); osc('sine', 40, 25, t + .9, .9, .8); },
  m_golem(t) { [0, .45].forEach(o => { osc('sine', 90, 40, t + o, .35, 1); hit(t + o, .8); [520, 780, 1170].forEach(f => osc('triangle', f, f * .97, t + o + .02, .25, .07)); }); },
  m_lich(t) { vib('sine', 700, 350, t, 1.4, .3, 6, 25); vib('sine', 1050, 520, t + .05, 1.3, .12, 5, 30); nz(t, 1.3, 'bandpass', 2500, 1200, 2, .15, .3); },
  m_mino(t) { nz(t, .35, 'bandpass', 800, 400, 1.5, .7, .05); vib('sawtooth', 120, 85, t + .35, .9, .22, 7, 5); osc('sine', 60, 45, t + .35, .9, .5); },
  m_hydra(t) { [0, .25, .5].forEach((o, i) => nz(t + o, .3, 'highpass', 3000 + i * 600, 0, 1.2, .55, .02)); },
  m_titan(t) { nz(t, 1.4, 'lowpass', 400, 60, .7, 1, .05); for (let i = 0; i < 14; i++) { const s = t + Math.random() * 1.2; osc('sine', 120 + Math.random() * 80, 50, s, .12, .4); } },
  m_wyv(t) { vib('sawtooth', 1400, 900, t, .5, .2, 25, 120); osc('square', 1800, 1100, t, .45, .05); FX.fire(t + .35); },
  m_kraken(t) { for (let i = 0; i < 10; i++) osc('sine', 300 + Math.random() * 500, 900, t + Math.random() * .6, .08, .18, .01); vib('sawtooth', 55, 45, t + .3, 1.3, .2, 3, 4); osc('sine', 45, 35, t + .3, 1.3, .6, .2); },
  m_storm(t) { nz(t, .05, 'highpass', 2000, 0, 1, 1, .001); nz(t + .02, 1.6, 'lowpass', 3000, 60, .5, 1, .01); osc('sine', 50, 28, t + .02, 1.4, .9); },
  m_behe(t) { [0, .3, .6].forEach(o => { osc('sine', 70, 30, t + o, .3, 1); nz(t + o, .2, 'lowpass', 500, 0, 1, .7, .002); }); vib('sawtooth', 100, 70, t + .9, .8, .25, 6, 6); },
  m_witch(t) { [0, .14, .28, .42, .56].forEach((o, i) => vib('triangle', 900 - i * 60, 700 - i * 60, t + o, .12, .3, 30, 60)); },
  m_phoe(t) { vib('sine', 2200, 1500, t, .6, .3, 12, 150); osc('triangle', 3300, 2200, t, .5, .12); FX.fire(t + .2); },
  m_drag(t) { const c = ac(), o = c.createOscillator(), g = c.createGain(), ws = c.createWaveShaper(), cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 5); } ws.curve = cv; o.type = 'sawtooth'; o.frequency.setValueAtTime(80, t); o.frequency.linearRampToValueAtTime(150, t + .4); o.frequency.linearRampToValueAtTime(55, t + 1.4); env(g, t, .1, .35, 1.3); o.connect(ws); ws.connect(g); g.connect(sfxM); o.start(t); o.stop(t + 1.5); nz(t, 1.3, 'bandpass', 400, 200, 1, .5, .1); [1568, 2093, 2637].forEach((f, i) => osc('triangle', f, 0, t + .9 + i * .08, .8, .1, .005)); },
  kill(t) { osc('sine', 120, 30, t, 1.2, 1); nz(t, 1, 'lowpass', 3000, 150, .7, .7, .01); [523, 659, 784, 1046, 1318].forEach((f, i) => osc('triangle', f, 0, t + .5 + i * .1, .7, .22, .01)); }
};
const MB_SND = ['m_golem', 'm_lich', 'm_mino', 'm_hydra', 'm_titan', 'm_wyv', 'm_kraken', 'm_storm', 'm_behe', 'm_witch', 'm_phoe', 'm_drag'];
function sfx(k, delay = 0) { if (!sfxOn() || !FX[k]) return; try { const c = ac(); FX[k](c.currentTime + .02 + delay); } catch (e) {} }

