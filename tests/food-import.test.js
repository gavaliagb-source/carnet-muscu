const test = require('node:test'), assert = require('node:assert/strict'), zlib = require('node:zlib');
const F = require('../food-import.js');
const buf = s => { const b = Buffer.isBuffer(s) ? s : Buffer.from(s, 'utf8'); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const rd = (files, o) => F.read(Object.entries(files).map(([name, s]) => ({name, buf: buf(s)})), o);
/* petit ZIP (compressé) pour les essais */
function zip(files) { const L = [], C = []; let off = 0; Object.entries(files).forEach(([n, s]) => { const d = Buffer.from(s), z = zlib.deflateRawSync(d), nb = Buffer.from(n), h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(nb.length, 26); L.push(h, nb, z);
  const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(nb.length, 28); c.writeUInt32LE(off, 42); C.push(c, nb); off += 30 + nb.length + z.length; });
  const cd = Buffer.concat(C), e = Buffer.alloc(22), n = Object.keys(files).length; e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(n, 8); e.writeUInt16LE(n, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16); return Buffer.concat([...L, cd, e]); }
const lab = {portion: '1 portion', meal: 'Repas', day: 'Journée'}, tot = (R, d) => Math.round(R.foods.filter(x => !d || x.d === d).reduce((a, x) => { const e = F.entry(x, lab); return a + e.per.k * e.q * e.ug / 100; }, 0));

test('nombres et dates', () => {
  assert.deepEqual(['1,234.5', '1 234,5', '12 g', '3,5', '1,200', '0,125', '', 'n/a', '-5'].map(F.num), [1234.5, 1234.5, 12, 3.5, 1200, .125, null, null, -5]);
  const d = v => { const x = F.date(v); return x && x.d; };
  assert.deepEqual(['2026-12-15', '2026/1/5', '15.12.2026', '20261215', 'Tuesday, December 15, 2026', '15 décembre 2026', 'mardi 1er août 2026', 'Dec 5, 2026', 46371, '2026-12-15T08:30:00'].map(d), ['2026-12-15', '2026-01-05', '2026-12-15', '2026-12-15', '2026-12-15', '2026-12-15', '2026-08-01', '2026-12-05', '2026-12-15', '2026-12-15']);
  assert.equal(F.date('2026-12-15 8:30 PM').h, 20); assert.equal(d('bonjour'), null); assert.equal(d('2026-02-31'), null);
});
test('Cronometer : portions en grammes, eau des aliments ignorée, poids, total du jour ignoré', async () => {
  const R = await rd({'servings.csv': 'Day,Time,Group,Food Name,Amount,Energy (kcal),Water (g),Net Carbs (g),Carbs (g),Fiber (g),Sugars (g),Fat (g),Saturated (g),Protein (g),Sodium (mg),Category\n2026-12-01,,Breakfast,"Oats, rolled","40.00 g",152.0,4,22,27,4,0.4,2.6,0.5,5.3,2,Cereals\n2026-12-01,,Uncategorized,Banana,"1.00 medium",105,88,24,27,3.1,14.4,0.4,0.1,1.3,1,Fruits\n',
    'dailysummary.csv': 'Date,Energy (kcal),Carbs (g),Fat (g),Protein (g),Completed\n2026-12-01,257,54,3,6.6,true\n', 'biometrics.csv': 'Day,Time,Group,Metric,Unit,Amount\n2026-12-01,,Biometrics,Weight,lbs,180.5\n2026-12-01,,Biometrics,Heart Rate,bpm,60\n'});
  assert.equal(R.src, 'Cronometer'); assert.equal(R.foods.length, 2); assert.equal(R.water.length, 0); assert.deepEqual(R.weights, [{d: '2026-12-01', v: 180.5, u: 'lb'}]);
  const e = F.entry(R.foods[0], lab); assert.deepEqual([e.m, e.n, e.q, e.ul, e.ug, e.man, e.per.k, e.per.c, e.per.sat], [0, 'Oats, rolled', 40, 'g', 1, 0, 380, 67.5, 1.25]);
  const b = F.entry(R.foods[1], lab); assert.deepEqual([b.ul, b.per.k, b.man, b.m], ['medium', 105, 1, 3]); assert.equal(tot(R), 257);
});
test('MyFitnessPal : ZIP, un total par repas, poids, dates américaines', async () => {
  const R = await rd({'File-Export-2026.zip': zip({'Nutrition-Summary-2026-11-01-to-2026-12-14.csv': 'Date,Meal,Time,Calories,Fat (g),Saturated Fat,Polyunsaturated Fat,Cholesterol,Sodium (mg),Potassium,Carbohydrates (g),Fiber,Sugar,Protein (g),Note\n2026-12-14,Breakfast,,400,10,2,1,0,300,0,50,5,9,25,\n2026-12-14,Dinner,,700.5,20,5,1,0,900,0,80,7,9,45,\n',
    'Measurement-Summary-2026.csv': 'Date,Weight\n2026-12-14,181.2\n', 'Exercise-Summary.csv': 'Date,Exercise,Type,Exercise Calories,Exercise Minutes\n2026-12-14,Run,Cardio,300,30\n'})});
  assert.equal(R.src, 'MyFitnessPal'); assert.deepEqual(R.foods.map(x => [x.d, x.m, x.k, x.p, x.fi, x.sat, x.lvl]), [['2026-12-14', 0, 400, 25, 5, 2, 1], ['2026-12-14', 2, 700.5, 45, 7, 5, 1]]); assert.equal(R.weights[0].v, 181.2);
  assert.equal(F.entry(R.foods[0], lab).n, 'Breakfast');
  const fr = await rd({'a.csv': 'Date;Repas;Aliment;Calories\n2026-12-14;Petit déjeuner;Pain;100\n2026-12-14;Déjeuner;Riz;200\n2026-12-14;Dîner;Soupe;300\n'}); assert.deepEqual(fr.foods.map(x => x.m), [0, 1, 2], 'français de France');
  const qc = await rd({'a.csv': 'Date;Repas;Aliment;Calories\n2026-12-14;Déjeuner;Pain;100\n2026-12-14;Dîner;Riz;200\n2026-12-14;Souper;Soupe;300\n'}); assert.deepEqual(qc.foods.map(x => x.m), [0, 1, 2], 'français du Québec');
});
test('Lose It! : lignes supprimées et exercices ignorés, mois en premier', async () => {
  const R = await rd({'WeeklySummary.csv': 'Date,Name,Icon,Type,Quantity,Units,Calories,Deleted,Fat (g),Protein (g),Carbohydrates (g),Saturated Fat (g),Sugars (g),Fiber (g),Cholesterol (mg),Sodium (mg)\n12/14/2026,"Chicken, Breast",Chicken,Lunch,6,Ounces,280,0,6,53,0,2,0,0,140,126\n12/14/2026,Cola,Soda,Snacks,1,Can,140,1,0,0,39,n/a,39,0,0,45\n12/14/2026,Running,Run,Exercise,30,Minutes,-300,0,,,,,,,,\n'});
  assert.equal(R.src, 'Lose It!'); assert.equal(R.foods.length, 1); assert.equal(R.foods[0].d, '2026-12-14'); const e = F.entry(R.foods[0], lab); assert.ok(Math.abs(e.ug - 28.35) < .01 && e.q === 6 && e.man === 0); assert.equal(tot(R), 280); assert.equal(R.amb, false);
});
test('dates ambiguës : signalées, l’ordre choisi est respecté', async () => {
  const f = {'x.csv': 'Date,Food,Calories\n05/06/2026,Egg,70\n'}; const a = await rd(f), b = await rd(f, {order: 'mdy'}); assert.deepEqual([a.amb, a.foods[0].d, b.foods[0].d], [true, '2026-06-05', '2026-05-06']);
});
test('FatSecret : rapport en plan (date, repas, aliment, portion)', async () => {
  const R = await rd({'FoodDiary.csv': 'FatSecret Food Diary Report\n\nDate,Cals( kcal),Fat( g),Sat( g),Carbs( g),Fiber( g),Sugar( g),Prot( g),Sod( mg),Chol( mg)\n"Monday, December 14, 2026",519,15,4,60,6,9,38,500,0\n Breakfast,74,5,1.5,0.4,0,0.4,6.3,70,212\n  Egg,74,5,1.5,0.4,0,0.4,6.3,70,212\n   1 large\n Dinner,445,10,2.5,59.6,6,8.6,31.7,430,0\n  Chicken Breast,195,4,1.2,0,0,0,29.5,400,0\n   100 g\n  Rice,250,6,1.3,59.6,6,8.6,2.2,30,0\n'});
  assert.equal(R.src, 'FatSecret'); assert.deepEqual(R.foods.map(x => [x.d, x.m, x.n, x.q, x.u, x.k]), [['2026-12-14', 0, 'Egg', 1, 'large', 74], ['2026-12-14', 2, 'Chicken Breast', 100, 'g', 195], ['2026-12-14', 2, 'Rice', 1, '', 250]]); assert.equal(tot(R), 519);
});
test('MacroFactor : classeur XLSX, heure → repas, poids en kg', async () => {
  const ss = ['Date', 'Time', 'Food Name', 'Serving Size', 'Serving Qty', 'Serving Weight (g)', 'Calories (kcal)', 'Fat (g)', 'Carbs (g)', 'Protein (g)', 'Skyr &amp; miel', 'cup', 'Weight (kg)'], s = i => `t="s"><v>${i}</v></c>`, hd = L => L.map((i, k) => `<c r="${'ABCDEFGHIJ'[k]}1" ${s(i)}`).join('');
  const R = await rd({'MacroFactor-20261215.xlsx': zip({'xl/workbook.xml': '<workbook><sheets><sheet name="Food Log" sheetId="1" r:id="rId1"/><sheet name="Scale Weight" sheetId="2" r:id="rId2"/></sheets></workbook>', 'xl/sharedStrings.xml': `<sst>${ss.map(x => `<si><t>${x}</t></si>`).join('')}</sst>`,
    'xl/worksheets/sheet1.xml': `<worksheet><sheetData><row r="1">${hd([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])}</row><row r="2"><c r="A2"><v>46370</v></c><c r="B2" t="inlineStr"><is><t>19:05</t></is></c><c r="C2" ${s(10)}<c r="D2" ${s(11)}<c r="E2"><v>1.5</v></c><c r="F2"><v>300</v></c><c r="G2"><v>190</v></c><c r="H2"/><c r="I2"><v>12</v></c><c r="J2"><v>33</v></c></row></sheetData></worksheet>`,
    'xl/worksheets/sheet2.xml': `<worksheet><sheetData><row r="1">${hd([0, 12])}</row><row r="2"><c r="A2"><v>46370</v></c><c r="B2"><v>81.4</v></c></row></sheetData></worksheet>`})});
  assert.equal(R.src, 'MacroFactor'); const x = R.foods[0]; assert.deepEqual([x.d, x.m, x.n, x.q, x.u, x.g, x.k, x.f, x.p], ['2026-12-14', 2, 'Skyr & miel', 1.5, 'cup', 300, 190, 0, 33]); assert.deepEqual(R.weights, [{d: '2026-12-14', v: 81.4, u: 'kg'}]);
});
test('kJ, virgules, Windows-1252, eau et notre propre export', async () => {
  const R = await rd({'fddb.csv': Buffer.from('datum_tag_monat_jahr_stunde_minute;bezeichnung;fett_g;kh_g;protein_g;brennwert_kj\n14.12.2026 07:30;100 g Müsli;7,5;60,2;10;1500\n', 'latin1')}); assert.deepEqual([R.foods[0].n, R.foods[0].m, Math.round(R.foods[0].k), R.foods[0].c], ['100 g Müsli', 0, 359, 60.2]);
  const M = await rd({'runelift-journal-2026-12-15.csv': '﻿Date;Repas;Aliment;Marque;Quantité;Unité;kcal;Protéines (g);Glucides (g);Lipides (g);Fibres (g);Sucres (g);Sodium (mg);Eau (ml);Note\r\n2026-12-14;Dîner;Riz blanc cuit;;1,5;1 tasse;308;6,4;66,4;0,7;;;;1250;\r\n2026-12-14;Collations;Yogourt;Iögo;175;g;103;17,5;6,3;0,7;;;;;\r\n'});
  assert.equal(M.src, 'Runelift'); assert.deepEqual(M.water, [{d: '2026-12-14', ml: 1250}]); assert.deepEqual(M.foods.map(x => [x.m, x.b, x.q, x.g]), [[1, '', 1.5, null], [3, 'Iögo', 175, 175]]); assert.equal(tot(M), 411);
});
test('JSON imbriqué (extension inconnue), poids et eau par jour, GZIP et base64', async () => {
  const J = {version: 3, diary: [{date: '2026-12-13', meals: [{type: 'breakfast', foods: [{name: 'Egg', quantity: 2, unit: 'egg', nutrition: {calories: 140, protein: 12, carbs: 1, fat: 10}}]}, {name: 'Lunch', items: [{foodName: 'Rice', amount: 150, unit: 'g', calories: 195, protein: 4, carbohydrates: 42, fat: 0.5}]}]}], weightEntries: [{date: '2026-12-13', weight: 82.1}], water: [{date: '2026-12-13', amount: 500}, {date: '2026-12-13', amount: 750}]};
  const s = JSON.stringify(J); for (const b of [s, zlib.gzipSync(s), zip({'data.json': s}), Buffer.from(zlib.gzipSync(s.repeat(1))).toString('base64')]) {
    const R = await rd({'backup.ktp': b}); assert.equal(R.src, 'KiloTrack'); assert.deepEqual(R.foods.map(x => [x.d, x.m, x.n, x.k, x.p]), [['2026-12-13', 0, 'Egg', 140, 12], ['2026-12-13', 1, 'Rice', 195, 4]]); assert.equal(R.weights[0].v, 82.1); assert.equal(R.water[0].ml, 1250); }
  const K = await rd({'x.json': JSON.stringify({'2026-12-12': {lunch: [{name: 'Soup', calories: 90}]}, '2026-12-13': {dinner: [{name: 'Fish', calories: 200}]}})}); assert.deepEqual(K.foods.map(x => [x.d, x.m, x.n]), [['2026-12-12', 1, 'Soup'], ['2026-12-13', 2, 'Fish']]);
});
test('fichiers illisibles : dits clairement, jamais d’aliments inventés', async () => {
  assert.deepEqual((await rd({'a.ktp': Buffer.concat([Buffer.from('SQLite format 3\0'), Buffer.alloc(200)])})).bad, ['sqlite']); assert.deepEqual((await rd({'a.ktp': Buffer.from([1, 0, 9, 200, 0, 4, 7, 0])})).bad, ['bin']);
  const R = await rd({'seances.csv': 'Date,Exercise,Weight,Reps\n2026-12-14,Bench,185,5\n', 'b.txt': 'bonjour'}); assert.equal(R.foods.length, 0); assert.equal(R.weights.length, 0, 'une charge de musculation n’est pas une pesée');
  const z = zip({'a.csv': 'x'}); z.writeUInt16LE(1, z.indexOf(Buffer.from([0x50, 0x4b, 1, 2])) + 8); await assert.rejects(rd({'a.zip': z}), e => e.code === 'enc');
});
