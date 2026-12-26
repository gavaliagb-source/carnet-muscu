/* sw.js : notification d'un ami. Le nom vient de ma liste, jamais du message ; toujours quelque chose à l'écran (sinon l'iPhone coupe tout) */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
test('sw.js : notifications d’amis', async () => {
  const on = {}, shown = [], posted = [], opened = []; let mem = {n: {ami1: 'Ana'}, l: 'fr'}, wins = [];
  const self = {addEventListener: (t, f) => { (on[t] = on[t] || []).push(f); }, registration: {showNotification: async (t, o) => { shown.push([t, o]); }}, clients: {matchAll: async () => wins, openWindow: async u => { opened.push(u); }}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../sw.js'), 'utf8'), {self, caches: {open: async () => ({match: async k => k === './__amis.json' && mem ? {json: async () => mem} : undefined})}, location: {origin: 'https://x'}, URL, console, setTimeout, clearTimeout, fetch: async () => { throw new Error('non'); }, Response});
  const push = async d => { let w; on.push[0]({data: {json: () => { if (d === null) throw new Error('vide'); return JSON.parse(JSON.stringify(d)); }}, waitUntil: p => { w = p; }}); await w; return shown.pop(); };
  assert.equal((await push({y: 'sh', f: 'ami1', k: 's'}))[0], 'Ana te partage des étirements'); assert.equal((await push({y: 'go', f: 'ami1', name: 'Pirate'}))[0], 'Ana commence sa séance');
  assert.equal((await push({y: 'req', f: 'inconnu', name: 'Pirate'}))[0], 'Un joueur veut être ton ami'); assert.equal((await push({y: 'cheer', f: 'constructor'}))[0], 'Un ami t’encourage');
  for (const d of [{y: 'constructor', f: '__proto__'}, {}, null]) assert.equal((await push(d))[0], 'Tu as une nouvelle notification');
  mem = {n: {}, l: 'en'}; assert.equal((await push({y: 'sh', f: 'ami1', k: 'zz'}))[0], 'A friend shared a routine with you'); mem = null; assert.equal((await push({y: 'ch', f: 'a'}))[0], 'Un ami te lance un défi');
  const tap = async () => { let w; on.notificationclick[0]({notification: {tag: 'carnet-ami-sh-ami1', close() {}}, waitUntil: p => { w = p; }}); await w; };
  await tap(); assert.deepEqual(opened, ['./?go=friends']); wins = [{focus: async () => {}, postMessage: m => posted.push(m.type)}]; await tap(); assert.deepEqual(posted, ['open-friends']);
});
