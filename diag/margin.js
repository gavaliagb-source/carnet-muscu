const fs = require('fs');
const {initializeTestEnvironment} = require('@firebase/rules-unit-testing');
const {doc, setDoc} = require('firebase/firestore');
(async () => {
  const base = fs.readFileSync(process.argv[2], 'utf8');
  const {prior, next} = JSON.parse(fs.readFileSync('diag/payload.json', 'utf8'));
  const e10 = '[' + Array(10).fill('true').join(', ') + '].hasOnly([true])';
  const path = 'guilds/G1/raidWeeks/2026-12-02';
  const res = {};
  for (const K of [0, 50, 100, 130, 160, 190, 220, 250, 280, 310, 340, 370, 400, 450, 500, 600, 700, 800, 900]) {
    const pad = K ? '[' + Array(K / 10).fill('e10()').join(', ') + '].hasOnly([true])' : 'true';
    let r = base.replace("    match /{path=**} { allow read, write: if false; }", "    function e10() { return " + e10 + "; }\n    match /pad/{id} { allow write: if " + pad + "; }\n    match /{path=**} { allow read, write: if false; }");
    r = r.replace("&& raidWeek(week, gid + '/' + week);", "&& raidWeek(week, gid + '/' + week) && " + pad + ";");
    const env = await initializeTestEnvironment({projectId: 'demo-m' + K + (process.argv[2].includes('old') ? 'o' : 'n'), firestore: {host: '127.0.0.1', port: 8080, rules: r}});
    await env.withSecurityRulesDisabled(async ctx => {
      const a = ctx.firestore();
      await setDoc(doc(a, 'guilds', 'G1'), {owner: 'X', name: 'Test'});
      await setDoc(doc(a, 'guilds', 'G1', 'm', 'U1'), {n: 'G'});
      await setDoc(doc(a, path), prior);
    });
    const db = env.authenticatedContext('U1').firestore();
    const t = async p => { try { await p; return 'ok'; } catch (e) { return 'NON'; } };
    res[K] = [await t(setDoc(doc(db, 'pad/a'), {x: 1})), await t(setDoc(doc(db, path), {state: next, lastActor: 'U1'}))];
    console.log('MARGE', process.argv[2], 'K=' + K, 'pad seul:', res[K][0], '| raid + pad:', res[K][1]);
    await env.cleanup();
  }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
