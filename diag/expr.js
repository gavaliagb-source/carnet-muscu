const fs = require('fs');
const {initializeTestEnvironment} = require('@firebase/rules-unit-testing');
const {doc, setDoc} = require('firebase/firestore');
(async () => {
  const env = await initializeTestEnvironment({projectId: 'demo-expr', firestore: {host: '127.0.0.1', port: 8080, rules: fs.readFileSync('diag/rules-expr.rules', 'utf8')}});
  const db = env.authenticatedContext('U1').firestore();
  try { await setDoc(doc(db, 'exprtest/a'), {x: 1}); console.log('EXPR ACCEPTE (pas de plafond dans l emulateur)'); }
  catch (e) { console.log('EXPR REFUSE', e.message.slice(0, 400)); }
  try { await setDoc(doc(db, 'exprsmall/a'), {x: 1}); console.log('SMALL ACCEPTE'); } catch (e) { console.log('SMALL REFUSE', e.message.slice(0, 300)); }
  for (const c of ['exprtiny', 'exprone']) { try { await setDoc(doc(db, c + '/a'), {x: 1}); console.log(c, 'ACCEPTE'); } catch (e) { console.log(c, 'REFUSE', e.message.slice(0, 300)); } }
  await env.cleanup(); process.exit(0);
})();
