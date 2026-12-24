/* Fausse montre pour les tests : même calcul que Cmds.kt (branche android, native/wear). Changer l'un = changer l'autre.
   base = dernier état reçu du téléphone ; list = ordres pas encore confirmés ; vue() = base + ordres rejoués, ce que la montre affiche. */
const clone = x => JSON.parse(JSON.stringify(x));
const qEx = (X, c) => { const i = X.findIndex(x => x.k === c.ek); return i >= 0 ? i : X.findIndex(x => x.n === c.nm); };
class Montre {
  constructor(save) { const o = save ? JSON.parse(save) : {}; this.base = o.base || null; this.list = o.list || []; this.last = o.last || 0; }
  garde() { return JSON.stringify({base: this.base, list: this.list, last: this.last}); } /* appli montre fermée puis rouverte */
  recu(j) { this.base = JSON.parse(j); const b = this.base; this.list = b.on !== 1 ? [] : this.list.filter(c => c.id === b.id && c.n > (b.wq || 0)); }
  vue() {
    if (!this.base || !this.list.length) return this.base;
    const v = clone(this.base);
    for (const c of this.list) {
      if (c.a === 'finish' || c.a === 'cancel') { v.ended = 1; continue; }
      const e = v.ex[qEx(v.ex, c)]; if (!e) continue;
      if (c.a === 'swap') { e.n = c.nn; continue; }
      if (c.a === 'add-set') { const l = e.s.at(-1); e.s.push({w: l ? l.w : '', r: l ? l.r : 10, t: l && l.t === 'F' ? 'F' : '', p: '', d: 0, k: c.nk}); continue; }
      const i = e.s.findIndex(y => y.k === c.sk), x = e.s[i]; if (!x) continue;
      if (c.a === 'del-set') { if (e.s.length > 1) e.s.splice(i, 1); } else if (c.a === 'type') x.t = c.v;
      else if (c.a === 'done' && x.d !== 1) { if (c.w != null) x.w = c.w; if (c.r != null) x.r = c.r; if (c.hf) x.h = 1; else { x.d = 1; delete x.h; } }
    }
    return v;
  }
  ordre(a, e, s, o = {}) {
    const v = this.vue(), c = {a, id: v.id, n: Math.max(this.last + 1, (this.base.wq || 0) + 1, Date.now()), t: Date.now(), ...o}; this.last = c.n;
    if (e != null) { const x = v.ex[e]; c.ek = x.k; c.nm = x.n; if (s != null) { c.sk = x.s[s].k; if (x.s[s].t === 'W') c.ty = 'W'; } if (a === 'add-set') c.nk = 'm' + (c.n % 46656).toString(36); }
    this.list.push(c); return c;
  }
  message() { return this.list.length ? {a: 'q', q: clone(this.list.slice(0, 60))} : null; }
}
module.exports = {Montre};
