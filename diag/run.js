const fs = require('fs');
const {initializeTestEnvironment} = require('@firebase/rules-unit-testing');
const {doc, setDoc} = require('firebase/firestore');
(async () => {
  const rules = fs.readFileSync(process.env.DIAG_RULES || 'firestore.rules', 'utf8');
  const {prior, next} = JSON.parse(fs.readFileSync('diag/payload.json', 'utf8'));
  const env = await initializeTestEnvironment({projectId: 'demo-diag', firestore: {host: '127.0.0.1', port: 8080, rules}});
  const path = 'guilds/G1/raidWeeks/2026-12-02';
  await env.withSecurityRulesDisabled(async ctx => {
    const a = ctx.firestore();
    await setDoc(doc(a, 'guilds', 'G1'), {owner: 'X', name: 'Test'});
    await setDoc(doc(a, 'guilds', 'G1', 'm', 'U1'), {n: 'G'});
    await setDoc(doc(a, path), prior);
  });
  const db = env.authenticatedContext('U1').firestore();
  const tryW = async (label, data) => {
    try { await setDoc(doc(db, path), data); console.log('ACCEPTE', label); }
    catch (e) { console.log('REFUSE', label, '\n', e.message); }
    await env.withSecurityRulesDisabled(async ctx => setDoc(doc(ctx.firestore(), path), prior));
  };
  await tryW('reel', {state: next, lastActor: 'U1'});
  const n2 = structuredClone(next); n2.players.U1.preparations = undefined; delete n2.players.U1.preparations;
  await tryW('sans preparations', {state: n2, lastActor: 'U1'});
  const n3 = structuredClone(next); n3.comboLog = prior.state.comboLog.concat([next.comboLog[1]]);
  await tryW('comboLog identique', {state: n3, lastActor: 'U1'});
  for (const k of ['in', 'member', 'core', 'tactics', 'player', 'fam', 'all', 'zzz']) {
    try { await setDoc(doc(db, 'raidProbe/U1/p/' + k), {state: next, gid: 'G1', week: '2026-12-02'}); console.log('SONDE ok', k); }
    catch (e) { console.log('SONDE REFUS', k, e.message.slice(0, 300)); }
  }
  const bad = structuredClone(next); bad.hp = 99999;
  for (const k of ['core', 'tactics', 'all']) {
    try { await setDoc(doc(db, 'raidProbe/U1/p/' + k), {state: bad, gid: 'G1', week: '2026-12-02'}); console.log('SONDE-hp ok', k); }
    catch (e) { console.log('SONDE-hp REFUS', k); }
  }
  try { await setDoc(doc(env.authenticatedContext('U2').firestore(), 'raidProbe/U1/p/in'), {state: next, gid: 'G1', week: '2026-12-02'}); console.log('SONDE autre ok (MAUVAIS)'); } catch (e) { console.log('SONDE autre REFUS (bien)'); }
  await env.cleanup();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
