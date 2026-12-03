const {initializeTestEnvironment} = require('@firebase/rules-unit-testing');
const {doc, setDoc} = require('firebase/firestore');
(async () => {
  const e10 = '[' + Array(10).fill('true').join(', ') + '].hasOnly([true])';
  const X = '[e10(), e10(), e10(), e10(), e10()].hasOnly([true])';
  const cases = {
    base: 'true',
    x1: X,
    x4: [X, X, X, X].join(' && '),
    let1: 'l1()',
    let4: 'l4()',
    arg4: 'g(' + X + ')',
    diff1: 'request.resource.data.diff({}).affectedKeys().hasAny(["zz"]) == false',
    letdiff4: 'd4()',
    get1: 'request.resource.data.get("a", 0) == 1',
    field1: 'request.resource.data.a == 1',
    in13: 'request.resource.data.a in [1,2,3,4,5,6,7,8,9,10,11,12,13]',
    str1: 's(request.resource.data.b, 3)'
  };
  let n = 0;
  for (const [name, expr] of Object.entries(cases)) {
    let last = -1;
    for (let K = 300; K <= 720; K += 10) {
      const pad = '[' + Array(Math.floor(K / 10)).fill('e10()').join(', ') + '].hasOnly([true])';
      const r = `rules_version = '2';
service cloud.firestore { match /databases/{database}/documents {
  function e10() { return ${e10}; }
  function l1() { let c = ${X}; return c; }
  function l4() { let c = ${X}; return c && c && c && c; }
  function g(a) { return a && a && a && a; }
  function d4() { let c = request.resource.data.diff({}).affectedKeys(); return !c.hasAny(["z1"]) && !c.hasAny(["z2"]) && !c.hasAny(["z3"]) && !c.hasAny(["z4"]); }
  function s(x, n) { return x is string && x.size() <= n; }
  match /t/{id} { allow write: if ${expr} && ${pad}; }
}}`;
      const env = await initializeTestEnvironment({projectId: 'demo-c' + (n++), firestore: {host: '127.0.0.1', port: 8080, rules: r}});
      const db = env.authenticatedContext('U1').firestore();
      let ok = true; try { await setDoc(doc(db, 't/a'), {a: 1, b: 'abc'}); } catch (e) { ok = false; }
      await env.cleanup();
      if (!ok) break;
      last = K;
    }
    console.log('MODELE', name, last);
  }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
