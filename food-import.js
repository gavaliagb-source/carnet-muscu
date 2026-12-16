'use strict';
/* Runelift : lecture des journaux alimentaires exportés par d'autres applis (12.148.0). Règles pures, sans écran ni état : testées par tests/food-import.test.js.
   Entrée : des fichiers {name, buf (ArrayBuffer)} ; CSV, TSV, texte, JSON, XLSX, ZIP ou GZIP, reconnus à leur contenu et non à leur extension (.ktp, .bak…).
   Sortie de FoodImport.read : {src, foods, weights, water, amb, files, err}
     foods   = [{d, m (0 à 3, ou null = à deviner avec l'heure), n, b, q, u, g (grammes du total), k, p, c, f, fi, su, na, sat, lvl (0 aliment, 1 repas, 2 journée)}]
     weights = [{d, v, u ('kg' | 'lb' | '')}], water = [{d, ml}]
   Les colonnes sont reconnues par leur nom (fr, en, de, es) : une appli inconnue qui exporte un tableau correct fonctionne aussi. */
const FoodImport = (() => {
  const nrm = s => String(s == null ? '' : s).replace(/^﻿/, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/ß/g, 'ss').replace(/[_\-./]+/g, ' ').replace(/\s+/g, ' ').trim();
  const MAX = 80e6;
  class ImpErr extends Error { constructor(code, d) { super(code); this.code = code; this.d = d; } }

  /* ---------- Nombres et dates ---------- */
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    let s = String(v == null ? '' : v).replace(/[\s  ']/g, ''); const m = /^[^\d\-+]*([\-+]?[\d.,]+)/.exec(s); if (!m) return null; s = m[1];
    const c = s.lastIndexOf(','), p = s.lastIndexOf('.');
    if (c >= 0 && p >= 0) s = c > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (c >= 0) s = /^[\-+]?[1-9]\d{0,2}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
    else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
    const x = parseFloat(s); return isFinite(x) ? x : null;
  }
  const MON = {jan: 1, janv: 1, ene: 1, feb: 2, fev: 2, fevr: 2, mar: 3, mars: 3, marz: 3, maer: 3, apr: 4, avr: 4, avril: 4, abr: 4, may: 5, mai: 5, jun: 6, juin: 6, jul: 7, juil: 7, aug: 8, aout: 8, ago: 8, sep: 9, sept: 9, oct: 10, okt: 10, nov: 11, dec: 12, dez: 12, dic: 12};
  const monOf = w => { w = nrm(w).replace(/[^a-z]/g, ''); if (/^juil|^jul/.test(w)) return 7; return MON[w] || MON[w.slice(0, 4)] || MON[w.slice(0, 3)] || 0; };
  const iso = (y, m, d) => { y = +y; m = +m; d = +d; if (y < 100) y += 2000; if (!(y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= new Date(y, m, 0).getDate())) return ''; return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
  const loc = ms => { const x = new Date(ms); return isNaN(x) ? null : {d: iso(x.getFullYear(), x.getMonth() + 1, x.getDate()), h: x.getHours()}; };
  /* → {d, h} ; {a, b, y, h} = jour et mois à départager ; null */
  function date(v) {
    if (v == null || v === '') return null;
    if (v && typeof v === 'object') { if (v.seconds != null || v._seconds != null) return loc((v.seconds != null ? v.seconds : v._seconds) * 1000); if (v.year && v.month && v.day) return {d: iso(v.year, v.month, v.day), h: null}; return null; }
    if (typeof v === 'number' || /^\d{5}(\.\d+)?$|^\d{10}$|^\d{13}$|^\d{8}$/.test(String(v).trim())) {
      const x = +v; if (x > 9e11 && x < 5e12) return loc(x); if (x > 9e8 && x < 5e9) return loc(x * 1000);
      if (x > 20000100 && x < 21001231) return {d: iso(Math.floor(x / 1e4), Math.floor(x / 100) % 100, x % 100), h: null};
      if (x > 36000 && x < 80000) { const t = new Date(Math.round((x - 25569) * 864e5)); return {d: iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()), h: x % 1 ? t.getUTCHours() : null}; }
      return null;
    }
    const s = String(v).trim(); let m, h = null; const t = /(\d{1,2})[:h](\d{2})(?::\d{2}(?:\.\d+)?)?\s*([ap]\.?m\.?)?/i.exec(s); if (t) { h = +t[1]; if (t[3]) h = h % 12 + (/p/i.test(t[3]) ? 12 : 0); if (h > 23) h = null; }
    if (/^\d{4}-\d\d-\d\dT.*(Z|[+-]\d\d:?\d\d)$/.test(s)) { const x = loc(Date.parse(s)); if (x && /T00:00:00(\.0+)?(Z|[+-]00:?00)$/.test(s)) return {d: s.slice(0, 10), h: null}; return x; }
    if ((m = /^(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})/.exec(s))) { const d = iso(m[1], m[2], m[3]); return d ? {d, h} : null; }
    if ((m = /^(?:[^\d,]+,?\s+)?(\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{2})(?!\d)/.exec(s))) { if (m[2] === '.') { const d = iso(m[4], m[3], m[1]); return d ? {d, h} : null; } return {a: +m[1], b: +m[3], y: +m[4], h}; }
    if ((m = /(\d{1,2})(?:er|st|nd|rd|th|\.)?\s+(?:de\s+)?([a-zéûäçñ.]{3,12})\s+(?:de\s+)?(\d{4})/i.exec(s)) && monOf(m[2])) { const d = iso(m[3], monOf(m[2]), m[1]); return d ? {d, h} : null; }
    if ((m = /([a-zéûä]{3,12})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/i.exec(s)) && monOf(m[1])) { const d = iso(m[3], monOf(m[1]), m[2]); return d ? {d, h} : null; }
    return null;
  }
  /* Jour/mois ou mois/jour : toute la colonne décide ; si rien ne tranche, amb = true et l'utilisateur choisit */
  function orderOf(list) { let a = 0, b = 0, n = 0; list.forEach(x => { if (x && x.y != null) { n++; if (x.a > 12) a++; if (x.b > 12) b++; } }); return !n ? '' : a && !b ? 'dmy' : b && !a ? 'mdy' : '?'; }
  const fixD = (x, o) => !x ? '' : x.d != null ? x.d : o === 'mdy' ? iso(x.y, x.a, x.b) : iso(x.y, x.b, x.a);

  /* ---------- Conteneurs ---------- */
  function text(buf) {
    const u = new Uint8Array(buf); if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(u); if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder('utf-16be').decode(u);
    const s = new TextDecoder('utf-8').decode(u); return (s.match(/�/g) || []).length > 0 ? new TextDecoder('windows-1252').decode(u) : s;
  }
  async function inflate(u8, fmt) {
    const rd = new Blob([u8]).stream().pipeThrough(new DecompressionStream(fmt)).getReader(), out = []; let n = 0;
    for (;;) { const {done, value} = await rd.read(); if (done) break; n += value.length; if (n > MAX) { rd.cancel(); throw new ImpErr('big'); } out.push(value); }
    const r = new Uint8Array(n); let o = 0; out.forEach(x => { r.set(x, o); o += x.length; }); return r;
  }
  async function unzip(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf); let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new ImpErr('zip');
    const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true), tot = 0; const out = []; if (n > 3000) throw new ImpErr('big');
    for (let i = 0; i < n && p + 46 <= buf.byteLength && v.getUint32(p, true) === 0x02014b50; i++) {
      const fl = v.getUint16(p + 8, true), me = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), us = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + xl + cl; if (/\/$/.test(name) || /(^|\/)(__MACOSX|\.)/.test(name) || /\.(jpe?g|png|webp|gif|heic|mp4|mov|ttf|pdf)$/i.test(name)) continue; if (fl & 1) throw new ImpErr('enc');
      tot += us; if (tot > MAX) throw new ImpErr('big');
      out.push({name, get: async () => { const s = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), d = u.subarray(s, s + cs); if (me === 0) return d.slice(); if (me === 8) return inflate(d, 'deflate-raw'); throw new ImpErr('zip'); }});
    }
    return out;
  }
  const xml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(x?)([0-9a-f]+);/gi, (_, h, c) => { try { return String.fromCodePoint(parseInt(c, h ? 16 : 10)); } catch (e) { return ''; } }).replace(/&amp;/g, '&');
  const tx = s => [...s.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map(m => xml(m[1])).join('');
  async function xlsx(Z) {
    const rd = async f => text((await f.get()).buffer), by = re => Z.find(f => re.test(f.name)), ss = by(/sharedStrings\.xml$/i), S = ss ? [...(await rd(ss)).matchAll(/<(?:\w+:)?si>([\s\S]*?)<\/(?:\w+:)?si>/g)].map(m => tx(m[1])) : [];
    const wb = by(/xl\/workbook\.xml$/i), names = wb ? [...(await rd(wb)).matchAll(/<(?:\w+:)?sheet\s[^>]*?name="([^"]*)"/g)].map(m => xml(m[1])) : [], out = [];
    const sh = Z.filter(f => /xl\/worksheets\/[^/]+\.xml$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name, 'en', {numeric: true}));
    for (let i = 0; i < sh.length; i++) {
      const s = await rd(sh[i]), rows = [];
      for (const r of s.matchAll(/<(?:\w+:)?row[^>]*>([\s\S]*?)<\/(?:\w+:)?row>/g)) { const row = []; let at = -1;
        for (const c of r[1].matchAll(/<(?:\w+:)?c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) { const a = c[1] || '', ref = /\sr="([A-Z]+)/.exec(a), ty = (/\st="(\w+)"/.exec(a) || [])[1], col = ref ? [...ref[1]].reduce((x, ch) => x * 26 + ch.charCodeAt(0) - 64, 0) - 1 : at + 1; at = col; if (col > 400) continue;
          const b = c[2] || '', vv = (/<(?:\w+:)?v[^>]*>([\s\S]*?)<\/(?:\w+:)?v>/.exec(b) || [])[1]; let val = ty === 'inlineStr' ? tx(b) : vv == null ? '' : ty === 's' ? S[+vv] || '' : xml(vv);
          while (row.length < col) row.push(''); row[col] = val; }
        rows.push(row); }
      out.push({name: names[i] || sh[i].name, rows});
    }
    return out;
  }
  function csv(s) {
    s = s.replace(/^﻿/, ''); const pre = /^sep=(.)\r?\n/i.exec(s); let sep = pre && pre[1]; if (pre) s = s.slice(pre[0].length);
    if (!sep) { const L = s.split(/\r?\n/).filter(x => x.trim()).slice(0, 25), cnt = c => L.map(l => l.replace(/"[^"]*"/g, '').split(c).length - 1), sc = c => { const a = cnt(c).filter(x => x > 0); if (!a.length) return 0; const f = {}; a.forEach(x => { f[x] = (f[x] || 0) + 1; }); return Math.max(...Object.entries(f).map(([k, n]) => n * Math.min(+k, 12))); }; sep = [',', ';', '\t', '|'].map(c => [c, sc(c)]).sort((a, b) => b[1] - a[1])[0]; if (!sep[1]) return []; sep = sep[0]; }
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < s.length; i++) { const ch = s[i];
      if (q) { if (ch === '"') { if (s[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"' && !cur.trim()) { q = true; }
      else if (ch === sep) { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; row.push(cur); cur = ''; rows.push(row); row = []; }
      else cur += ch; }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(r => r.some(x => String(x).trim()));
  }

  /* ---------- Colonnes ---------- */
  const COL = [
    ['net', /net carb|glucides nets/], ['burn', /burned|brule|exercise cal|expenditure|depense|tdee|target|goal|objectif|budget|remaining|restant/],
    ['date', /^(date|day|jour|datum|tag|fecha|dia|dates?( \w+)? ?(time|heure)?|date ?time|start time|create time|logged? (at|on|date)|eaten (at|on)|consumed (at|on)|entry date|meal date|diary date|timestamp|datum tag.*|date key|day key|created at|log date|jour .*)$/], ['time', /^(time|heure|hour|uhrzeit|hora|time of day|logged time|meal time)$/],
    ['meal', /^(meal|repas|group|groupe|meal ?(type|name|slot|category|group|id)?|type de repas|mahlzeit|comida|daytime|day ?part|eating occasion|diary group|type|category meal|slot|section)$/],
    ['brand', /^(brand|marque|brand name|marke|marca|manufacturer|producer|brands?|brand owner)$/],
    ['name', /^(name|nom|food|aliment|food name|nom de l aliment|food item|item|item name|description|bezeichnung|lebensmittel|produkt|product|product name|produit|title|titre|alimento|nombre|entry|food description|custom name|label)$/],
    ['grams', /^(serving weight|weight|poids|gram weight|grams|grammes|gramm|amount g|quantity g|weight g|mass|amount in grams|serving size g|total weight|gewicht|serving grams|portion g|menge g)$/],
    ['qty', /^(quantity|quantite|qty|amount|montant|servings?|serving qty|serving quantity|number of servings|menge|cantidad|portions?|count|multiplier|amount consumed|serving count|servings consumed)$/],
    ['unit', /^(units?|unite|serving|serving size|serving unit|portion|portion size|einheit|unidad|serving description|serving name|measure|amount unit|quantity unit|serving type|unit name)$/],
    ['deleted', /^(deleted|is deleted|supprime)$/], ['sat', /saturated|satures?\b|^sat( fat)?$|gesattigt|satfat/], ['xfat', /poly|mono|trans|unsat|insatur|omega/],
    ['su', /^(added )?sugars?$|^sucres?$|zucker|azucar|total sugars?/], ['xsu', /added|ajoute|alcohol|polyol/], ['fi', /fib(er|re)|ballaststoff|fibra/],
    ['kj', /\bkj\b|kilojoule|brennwert kj/], ['k', /^(k?cals?( kcal)?|calories?|energy|energie|kilocalories?|brennwert|kalorien|calorias?|energia|energy kcal|calories kcal|total calories|calorie|energy value|apport calorique)$/],
    ['p', /^(protein(e|s|es|as?)?|prot|eiweiss|total protein|protein content)$/], ['c', /^(carbs?|carbohydrates?|total carb(s|ohydrates?)?|glucides?|kohlenhydrate|kh|carbohidratos|hidratos( de carbono)?|carbohydrate content|gluc)$/], ['f', /^(fats?|total fat|lipides?|fett|grasas?|graisses?|matieres grasses|fat content|lip|total lipids?)$/],
    ['na', /^(sodium|sod|natrium|sodio)$/], ['salt', /^(salt|sel|salz)$/], ['chol', /chol/], ['pot', /^potass|^kalium/], ['calc', /^calcium|^kalzium/], ['iron', /^iron$|^fer$|^eisen$/],
    ['drink', /^(water( intake| drunk| consumed| ml)?|eau|wasser|agua|hydration|fluid)$/], ['metric', /^(metric|metrique|measurement|biometric|mesure)$/], ['bw', /^(body ?weight|scale weight|weigh in|weight in|poids corporel|body mass|trend weight raw|korpergewicht)$/]
  ];
  const UN = /[([]\s*(kg|lbs?|kcal|cal|kj|mg|µg|mcg|ug|g|ml|l|fl\.? ?oz|oz|iu|ui)\s*[)\]]|(?:^|\s|_)(kcal|kj|kg|lbs?|mg|ml|g|grams?|grammes?)\s*$/i;
  function head(cells) {
    const H = {}, U = {}; let sc = 0;
    cells.forEach((raw, i) => { const r = String(raw == null ? '' : raw), um = UN.exec(r.replace(/_/g, ' ')), un = um ? (um[1] || um[2]).toLowerCase() : '', n = nrm(r.replace(/[([][^)\]]*[)\]]/g, ' ')), n2 = nrm(r.replace(/[()[\]]/g, ' ')); if (!n || n.length > 45) return;
      const n3 = nrm(n.replace(/ (g|mg|kcal|grams?|grammes?|gram|ml|kg|lbs?)$/, '')); let hit = null;
      for (const [k, re] of COL) { if (re.test(n) || re.test(n2) && k !== 'kj' || re.test(n3) || k === 'kj' && (un === 'kj' || re.test(n2))) { hit = k; break; } }
      if (!hit || /^(net|burn|xfat|xsu)$/.test(hit)) return;
      if (hit === 'k' && un === 'kj') hit = 'kj'; if (hit === 'drink' && un === 'g') return; /* Cronometer : eau contenue dans l'aliment, pas bue */
      if (hit === 'grams' && /^(kg|lbs?)$/.test(un)) hit = 'bw';
      if (H[hit] == null) { H[hit] = i; U[hit] = un; sc++; } });
    return {H, U, sc};
  }
  /* Repas : « petit déjeuner » dans le fichier = français de France (déjeuner = midi, dîner = soir) ; sinon Québec */
  function mealer(vals) {
    const V = vals.map(nrm), fr = V.some(x => /petit dej/.test(x));
    return v => { const x = nrm(v); if (!x) return null; if (/^\d{6}$/.test(x)) return {100001: 0, 100002: 1, 100003: 2, 100004: 3, 100005: 3, 100006: 3}[x] ?? null;
      if (/snack|collation|gouter|encas|merienda|zwischen|other|autre/.test(x)) return 3;
      if (/petit dej|breakfast|fruhst|desayuno|morning|matin|brunch/.test(x)) return 0; if (/souper|supper|abend|cena|evening|soir/.test(x)) return 2;
      if (/lunch|mittag|almuerzo|midi|afternoon|noon/.test(x)) return 1; if (/dinner/.test(x)) return 2; if (/\bdejeuner/.test(x)) return fr ? 1 : 0; if (/\bdiner/.test(x)) return fr ? 2 : 1; return null; };
  }
  const byHour = h => h == null ? 3 : h < 4 ? 3 : h < 10.5 ? 0 : h < 14.5 ? 1 : h < 17 ? 3 : h < 21.5 ? 2 : 3;
  const toG = (q, u) => { const x = nrm(u); return !(q > 0) ? null : /^(g|gr|gram|grams|gramme|grammes|gramm|ml|milliliter|millilitre|milliliters|millilitres)$/.test(x) ? q : /^(kg|kilogram|l|litre|liter)s?$/.test(x) ? q * 1000 : /^(oz|ounce|ounces|onces?)$/.test(x) ? q * 28.3495 : /^(fl oz|fluid ounces?)$/.test(x) ? q * 29.5735 : /^(lb|lbs|pounds?)$/.test(x) ? q * 453.592 : null; };
  const mg = (v, u) => v == null ? null : u === 'g' ? v * 1000 : v;

  /* ---------- Un tableau → lignes ---------- */
  function table(name, rows, R) {
    let best = null; for (let i = 0; i < Math.min(rows.length, 20); i++) { const h = head(rows[i]); if (!best || h.sc > best.sc) best = {...h, i}; } if (!best) return;
    const {H, U, i: at} = best, has = k => H[k] != null, body = rows.slice(at + 1), g = (r, k) => has(k) ? r[H[k]] : null;
    const nut = has('k') || has('kj') || has('p') && has('c') && has('f');
    if (nut && !has('name') && has('date') && H.date === 0 && body.some(r => /^\s+\S/.test(String(r[0] || '')))) { outline(body, H, U, R); return; }
    if (!has('date')) { if (nut && rows.slice(0, 400).filter(r => { const x = date(r[0]); return x && (x.d || x.y); }).length > 1) outline(rows.slice(at + 1), {...H, date: 0}, U, R); return; }
    const D = body.map(r => date(g(r, 'date'))), ord = orderOf(D); if (ord === '?') R.amb = true; const o = ord === 'dmy' || ord === 'mdy' ? ord : R.order;
    const ds = D.map(x => fixD(x, o)), hr = body.map((r, i) => { if (has('time')) { const t = date('2020-01-01 ' + g(r, 'time')); if (t && t.h != null) return t.h; } return D[i] ? D[i].h : null; });
    if (has('metric')) { body.forEach((r, i) => { const v = num(g(r, 'qty')), u = nrm(g(r, 'unit')); if (ds[i] && v > 0 && /^(body )?(weight|poids)$/.test(nrm(g(r, 'metric')))) R.weights.push({d: ds[i], v, u: /lb|pound/.test(u) ? 'lb' : /kg|kilo/.test(u) ? 'kg' : ''}); }); return; }
    if (!nut) {
      if (rows[at].some(x => /exerci|\breps?\b|\bsets?\b|serie|workout/.test(nrm(x)))) return; /* export de musculation : « Weight » est une charge, pas une pesée */
      const wk = has('bw') ? 'bw' : has('grams') && !has('name') ? 'grams' : null, un = nrm(U[wk] || '');
      if (wk) body.forEach((r, i) => { const v = num(g(r, wk)); if (ds[i] && v > 0) R.weights.push({d: ds[i], v, u: /lb/.test(un) ? 'lb' : /kg/.test(un) ? 'kg' : /lb|pound/.test(nrm(g(r, 'unit'))) ? 'lb' : /kg/.test(nrm(g(r, 'unit'))) ? 'kg' : ''}); });
      const wa = has('drink') ? 'drink' : /water|eau|wasser|hydrat/i.test(name) && has('qty') ? 'qty' : null; if (wa) body.forEach((r, i) => addWater(R, ds[i], num(g(r, wa)), U[wa] || g(r, 'unit')));
      return;
    }
    const meal = mealer(has('meal') ? [...new Set(body.map(r => g(r, 'meal')))] : []);
    body.forEach((r, i) => {
      const d = ds[i]; if (!d) return; if (has('deleted') && /^(1|true|yes|oui|vrai)$/i.test(String(g(r, 'deleted')).trim())) return;
      if (has('drink')) addWater(R, d, num(g(r, 'drink')), U.drink || 'ml');
      const ml = String(g(r, 'meal') || ''), nm = String(g(r, 'name') || '').trim(); if (/exercise|exercice|workout|cardio|sport/i.test(ml) || /^(total|totals|totaux|daily total)$/i.test(nm || ml)) return;
      let k = num(g(r, 'k')); if (k == null && has('kj')) { k = num(g(r, 'kj')); if (k != null) k /= 4.184; }
      const v = x => { const y = num(g(r, x)); return y != null && y >= 0 ? y : null; }, p = v('p'), c = v('c'), f = v('f'); if (k == null) k = (p || 0) * 4 + (c || 0) * 4 + (f || 0) * 9; if (!(k >= 0) || !(k > 0 || p > 0 || c > 0 || f > 0 || nm)) return;
      let q = num(g(r, 'qty')), u = String(g(r, 'unit') || '').trim(); const qs = String(g(r, 'qty') || '').trim(); if (!u && /[a-z]/i.test(qs)) u = qs.replace(/^[\s\d.,/]+/, '').trim();
      if (!has('qty') && u) { const m = /^([\d.,]+)\s*(.*)$/.exec(u); if (m && num(m[1]) > 0) { q = num(m[1]); u = m[2]; } }
      const gr = has('grams') ? num(g(r, 'grams')) : null, sn = k2 => { const y = v(k2); return y == null ? null : mg(y, U[k2]); };
      R.foods.push({d, m: has('meal') ? meal(ml) ?? byHour(hr[i]) : byHour(hr[i]), n: nm, b: String(g(r, 'brand') || '').trim(), q: q > 0 ? q : 1, u, g: gr > 0 ? gr : toG(q, u), k, p: p || 0, c: c || 0, f: f || 0, fi: v('fi'), su: v('su'), sat: v('sat'), na: has('na') ? sn('na') : has('salt') && v('salt') != null ? v('salt') * 400 : null, lvl: has('name') && nm ? 0 : has('meal') && ml ? 1 : 2, ml});
    });
  }
  function addWater(R, d, v, u) { if (!d || !(v > 0)) return; const x = nrm(u || ''); const ml = /^(l|litre|liter|litres|liters)$/.test(x) ? v * 1000 : /oz|ounce/.test(x) ? v * 29.5735 : /glass|verre|cup|tasse/.test(x) ? v * 250 : /ml|milli/.test(x) ? v : v <= 12 ? v * 1000 : v; R.water.push({d, ml}); }
  /* Rapport en plan (FatSecret) : ligne de date, puis repas, puis aliments, puis portions, tous dans la 1re colonne */
  function outline(rows, H, U, R) {
    const D = rows.map(r => date(String(r[0] || '').trim())), ord = orderOf(D); if (ord === '?') R.amb = true; const o = ord === 'dmy' || ord === 'mdy' ? ord : R.order;
    const lab = rows.map(r => String(r[0] || '')), meal = mealer(lab), isM = s => nrm(s).length < 26 && meal(s) != null && /^(petit dejeuner|dejeuner|diner|souper|collations?|en ?cas|gouter|breakfast|lunch|dinner|supper|snacks?( other)?|other|fruhstuck|mittagessen|abendessen|desayuno|almuerzo|cena|meriendas?|snacks autres?|autres?)$/.test(nrm(s)); let d = '', m = null, last = null;
    rows.forEach((r, i) => { const s = lab[i].trim(); if (!s) return; const dd = fixD(D[i], o); if (dd) { d = dd; m = null; last = null; return; } if (!d) return; if (isM(s)) { m = meal(s); last = null; return; }
      const v = k => H[k] == null ? null : num(r[H[k]]); let k = v('k'); if (k == null && v('kj') != null) k = v('kj') / 4.184;
      if (k == null) { if (last && !last.u) { const q = /^([\d.,/]+)\s*(.*)$/.exec(s), n = q && (/^(\d+)\/(\d+)$/.test(q[1]) ? RegExp.$1 / RegExp.$2 : num(q[1])); if (n > 0) { last.q = n; last.u = q[2]; last.g = toG(n, q[2]); } else last.u = s; } return; }
      if (/^total/i.test(s)) return;
      last = {d, m: m == null ? 3 : m, n: s, b: '', q: 1, u: '', g: null, k, p: v('p') || 0, c: v('c') || 0, f: v('f') || 0, fi: v('fi'), su: v('su'), sat: v('sat'), na: v('na') == null ? null : mg(v('na'), U.na), lvl: 0, ml: ''}; R.foods.push(last); });
  }

  /* ---------- JSON : toutes les listes d'objets, la date et le repas se transmettent du parent aux enfants ---------- */
  const isO = x => x && typeof x === 'object' && !Array.isArray(x);
  function flat(o, pre, out, dep) { Object.keys(o).forEach(k => { const v = o[k]; if (isO(v) && dep < 3 && v.seconds == null) { if (!(k in out)) flat(v, k, out, dep + 1); } else if (!Array.isArray(v) && !(k in out)) out[k] = v; }); return out; }
  const DK = /^\d{4}-?\d\d-?\d\d$|^\d\d?[-/.]\d\d?[-/.]\d{4}$/;
  function json(v, R, ctx = {}, name = '', dep = 0) {
    if (dep > 9) return;
    if (Array.isArray(v)) {
      const O = v.filter(isO); if (!O.length) return; const F = O.slice(0, 40000).map(o => flat(o, '', {}, 0)), keys = []; F.slice(0, 300).forEach(f => Object.keys(f).forEach(k => { if (!keys.includes(k)) keys.push(k); }));
      const h = head(keys), kid = o => Object.entries(o).filter(([, x]) => Array.isArray(x) && x.some(isO) || isO(x) && Object.keys(x).some(k => DK.test(k)));
      const per100 = keys.some(k => /100/.test(k)), rows = [keys.concat(['date', 'meal'].filter(k => h.H[k] == null && ctx[k] != null))], extra = ['date', 'meal'].filter(k => h.H[k] == null && ctx[k] != null);
      const nutKid = O.some(o => kid(o).some(([, x]) => Array.isArray(x) && x.filter(isO).slice(0, 5).some(y => { const hh = head(Object.keys(flat(y, '', {}, 0))); return hh.H.k != null || hh.H.kj != null; })));
      if (!nutKid) { F.forEach(f => rows.push(keys.map(k => f[k]).concat(extra.map(k => ctx[k])))); const n0 = R.foods.length; table(name, rows, R); if (per100) R.per100 = (R.per100 || 0) + R.foods.length - n0; }
      O.forEach((o, i) => { const f = F[i], hd = h.H.date != null ? f[keys[h.H.date]] : null, hm0 = h.H.meal != null ? f[keys[h.H.meal]] : null, hm = hm0 != null && hm0 !== '' ? hm0 : nutKid && h.H.name != null ? f[keys[h.H.name]] : null, c2 = {date: hd != null && hd !== '' ? hd : ctx.date, meal: hm != null && hm !== '' ? hm : ctx.meal}; kid(o).forEach(([k, x]) => json(x, R, c2, k, dep + 1)); });
      return;
    }
    if (!isO(v)) return; const sd = Object.entries(v).find(([k, x]) => /^(date|day|jour)$/i.test(k) && x && !Array.isArray(x));
    const c1 = sd ? {...ctx, date: sd[1]} : ctx, mk = mealer(Object.keys(v));
    Object.entries(v).forEach(([k, x]) => { if (!x || typeof x !== 'object') { if (DK.test(k) && typeof x === 'number' && /weight|poids/i.test(name)) R.weights.push({d: fixD(date(k), R.order), v: x, u: ''}); else if (DK.test(k) && typeof x === 'number' && /water|eau/i.test(name)) addWater(R, fixD(date(k), R.order), x, 'ml'); return; }
      const c = {...c1}; if (DK.test(k)) c.date = k; else if (mk(k) != null && nrm(k).length < 20) c.meal = k;
      if (typeof x === 'string') { try { json(JSON.parse(x), R, c, k, dep + 1); } catch (e) {} return; } json(x, R, c, DK.test(k) ? name : k, dep + 1); });
  }

  /* ---------- Entrée ---------- */
  const SRC = [['Cronometer', n => /servings|dailysummary|biometrics/i.test(n), t => /food name,amount,energy \(kcal\)/i.test(t)], ['MyFitnessPal', n => /nutrition-summary|measurement-summary|exercise-summary|myfitnesspal/i.test(n)], ['Lose It!', n => /loseit|lose-it|weeklysummary|daily-?calorie/i.test(n), t => /^.{0,3}date,name,icon/i.test(t)], ['MacroFactor', n => /macrofactor/i.test(n)], ['FatSecret', n => /fatsecret|foodDiary/i.test(n), t => /cals ?\( ?kcal\)/i.test(t)], ['Samsung Health', n => /shealth|samsung/i.test(n)], ['KiloTrack', n => /\.ktp$|kilotrack/i.test(n)], ['Lifesum', n => /lifesum/i.test(n)], ['FDDB', n => /fddb/i.test(n)], ['Runelift', n => /runelift-journal/i.test(n)], ['Yazio', n => /yazio|consumed|product_lookup/i.test(n)], ['Waistline', n => /waistline/i.test(n)], ['OpenNutriTracker', n => /opennutritracker|user_intake/i.test(n)]];
  async function one(f, R, dep) {
    const u = new Uint8Array(f.buf), sig = [...u.subarray(0, 4)].map(x => x.toString(16).padStart(2, '0')).join(''); if (!u.length) return; R.files.push(f.name);
    const byN = SRC.find(s => s[1](f.name)); if (byN && !R.src) R.src = byN[0];
    if (sig === '504b0304') { if (dep > 2) return; const Z = await unzip(f.buf); if (Z.some(x => /xl\/worksheets\//i.test(x.name))) { (await xlsx(Z)).forEach(s => table(s.name, s.rows, R)); return; } for (const z of Z) { const b = await z.get(); await one({name: z.name, buf: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)}, R, dep + 1); } return; }
    if (sig.startsWith('1f8b')) { const b = await inflate(u, 'gzip'); await one({name: f.name.replace(/\.gz$/i, ''), buf: b.buffer}, R, dep + 1); return; }
    if (new TextDecoder('latin1').decode(u.subarray(0, 15)) === 'SQLite format 3') { R.bad.push('sqlite'); return; }
    if (sig === 'd0cf11e0') { R.bad.push('xls'); return; }
    const utf16 = u[0] === 0xff && u[1] === 0xfe || u[0] === 0xfe && u[1] === 0xff; if (!utf16 && u.subarray(0, 4000).some(x => x === 0)) { R.bad.push('bin'); return; }
    let s = text(f.buf), t = s.trim();
    if (/^[A-Za-z0-9+/=\s]{200,}$/.test(t.slice(0, 5000)) && !/\n.*[,;]/.test(t.slice(0, 5000)) && dep < 3) { try { const b = Uint8Array.from(atob(t.replace(/\s/g, '')), c => c.charCodeAt(0)); await one({name: f.name, buf: b.buffer}, R, dep + 1); return; } catch (e) { R.bad.push('bin'); return; } }
    if (/^[[{]/.test(t)) { let j = null; try { j = JSON.parse(t); } catch (e) { const L = t.split(/\r?\n/).filter(x => x.trim()), A = []; for (const l of L) { try { A.push(JSON.parse(l)); } catch (e2) { break; } } if (A.length === L.length) j = A; } if (j) { json(j, R, {}, f.name); return; } }
    const byT = SRC.find(x => x[2] && x[2](t.slice(0, 3000))); if (byT) R.src = byT[0];
    const rows = csv(s); if (rows.length > 1) table(f.name, rows, R); else R.bad.push('text');
  }
  async function read(files, opt = {}) {
    const R = {src: '', foods: [], weights: [], water: [], amb: false, files: [], bad: [], order: opt.order || 'dmy', per100: 0};
    for (const f of files) await one(f, R, 0);
    /* le plus précis gagne, jour par jour : aliments, sinon repas, sinon total de la journée ; doublons exacts entre deux fichiers retirés */
    const lv = {}; R.foods.forEach(x => { lv[x.d] = Math.min(lv[x.d] ?? 9, x.lvl); }); R.foods = R.foods.filter(x => x.d && x.lvl === lv[x.d]);
    const W = {}; R.weights.forEach(w => { if (w.d) W[w.d] = w; }); R.weights = Object.values(W).filter(w => w.u === 'kg' ? w.v > 20 && w.v < 350 : w.v > 40 && w.v < 800 || !w.u && w.v > 25);
    const A = {}; R.water.forEach(w => { if (w.d) A[w.d] = (A[w.d] || 0) + w.ml; }); R.water = Object.entries(A).map(([d, ml]) => ({d, ml: Math.round(ml)})).filter(w => w.ml >= 20 && w.ml < 15000);
    return R;
  }
  /* Une ligne importée → une entrée du journal (per = pour 100 g, ou pour 1 portion si le poids est inconnu : ug = 100) */
  function entry(x, lab) {
    const r2 = v => Math.round(v * 100) / 100, gU = /^(g|gr|grams?|grammes?|gramm|ml|millilit(er|re)s?)$/i.test(x.u || ''); let q, ul, ug, base;
    if (x.g > 0 && gU) { q = x.g; ul = /^m/i.test(x.u) ? 'ml' : 'g'; ug = 1; base = x.g; } else { q = x.q > 0 ? x.q : 1; ul = (x.u || '').slice(0, 30) || lab.portion; ug = x.g > 0 ? r2(x.g / q) || 100 : 100; base = q * ug; }
    const s = 100 / base, per = {k: r2(x.k * s), p: r2(x.p * s), c: r2(x.c * s), f: r2(x.f * s)}; ['fi', 'su', 'sat'].forEach(k => { if (x[k] != null) per[k] = r2(x[k] * s); }); if (x.na != null) per.na = Math.round(x.na * s);
    return {m: x.m == null ? 3 : x.m, n: (x.n || (x.lvl === 2 ? lab.day : x.ml || lab.meal)).slice(0, 70), b: x.b.slice(0, 30), per, q: r2(q), ul, ug, man: x.g > 0 ? 0 : 1, lvl: x.lvl};
  }
  return {read, entry, num, date, csv, table, unzip, xlsx, nrm, ImpErr};
})();
if (typeof module !== 'undefined') module.exports = FoodImport;
