const fs = require('fs');
const {initializeTestEnvironment} = require('@firebase/rules-unit-testing');
const {doc, setDoc} = require('firebase/firestore');
(async () => {
  const base = fs.readFileSync('firestore.rules', 'utf8');
  const {prior, next} = JSON.parse(fs.readFileSync('diag/payload.json', 'utf8'));
  const e10 = '[' + Array(10).fill('true').join(', ') + '].hasOnly([true])';
  const path = 'guilds/G1/raidWeeks/2026-12-02';
  const rep = (s, a, b) => { if (!s.includes(a)) throw Error('absent: ' + a); return s.replace(a, b); };
  const variants = {
    complet: s => s,
    sansFamiliars: s => rep(s, "(next.rulesVersion == 'v10_2_beta' && raidFamiliars(next, prior, id))", "true"),
    sansTactics: s => rep(s, "        raidTactics(state, priorRaid),", "        true,"),
    sansJoueur: s => rep(s, "? p.tacticalUses == oldUses && raidFamiliarPlayer(p, prev)", "? p.tacticalUses == oldUses"),
    sansCombo: s => rep(s, "        raidComboLog(state.comboLog, prior == null ? [] : prior.comboLog),", "        true,"),
    sansMembre: s => rep(s, "allow create, update: if isGuildMember(gid) && d().keys()", "allow create, update: if d().keys()")
  };
  let n = 0;
  for (const [name, fn] of Object.entries(variants)) {
    let last = -1;
    for (let K = 0; K <= 700; K += 25) {
      const pad = K ? '[' + Array(Math.floor(K / 10)).fill('e10()').concat(Array(K % 10).fill('true')).join(', ') + '].hasOnly([true])' : 'true';
      let r = fn(base).replace("    match /{path=**} { allow read, write: if false; }", "    function e10() { return " + e10 + "; }\n    match /{path=**} { allow read, write: if false; }");
      r = r.replace(/(allow create, update: if (isGuildMember\(gid\) && )?d\(\)\.keys\(\)\.hasOnly\(\['state', 'lastActor'\]\)[^;]*);/, "$1 && " + pad + ";");
      const env = await initializeTestEnvironment({projectId: 'demo-v' + (n++), firestore: {host: '127.0.0.1', port: 8080, rules: r}});
      await env.withSecurityRulesDisabled(async ctx => {
        const a = ctx.firestore();
        await setDoc(doc(a, 'guilds', 'G1'), {owner: 'X', name: 'Test'});
        await setDoc(doc(a, 'guilds', 'G1', 'm', 'U1'), {n: 'G'});
        await setDoc(doc(a, path), prior);
      });
      const db = env.authenticatedContext('U1').firestore();
      let ok = true; try { await setDoc(doc(db, path), {state: next, lastActor: 'U1'}); } catch (e) { ok = false; }
      await env.cleanup();
      if (!ok) break;
      last = K;
    }
    console.log('MARGE', name, 'dernier pad accepte =', last);
  }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
