'use strict';
/* Runelift : Gemini (clé personnellennelle, IA partagée), import par captures, Coach IA.
   Sorti de index.html en 12.127.0 (audit du 15 déc.) : chargé avant le grand script ; rien ici ne doit appeler index.html au chargement,
   seulement dans des fonctions (T, S, render… existent quand elles sont appelées). */
/* ===================== 12.114.0 : Gemini directement dans l'appli (clé personnellennellennelle gratuite) =====================
   La clé reste sur l'appareil (localStorage « rl-gem »), jamais dans S, la sauvegarde ni le dépôt.
   gemAsk(demande, {imgs, yt, web}) → texte. Le modèle est choisi dans la liste que Google renvoie pour cette clé (Flash-Lite d'abord). */
const GEM_API = 'https://generativelanguage.googleapis.com/v1beta', GEM_KEY_URL = 'https://aistudio.google.com/apikey';
const gemCfg = () => { try { return JSON.parse(localStorage.getItem('rl-gem') || '{}') || {}; } catch (e) { return {}; } };
const gemPut = o => { try { localStorage.setItem('rl-gem', JSON.stringify(o)); } catch (e) {} };
const gemKeyHas = () => !!gemCfg().k, gemHas = () => gemKeyHas() || gemShLeft() > 0;
function gemErr(code, msg) { const e = new Error(msg || code); e.code = code; return e; }
async function gemModels(key) {
  const r = await fetch(`${GEM_API}/models?pageSize=200`, {headers: {'x-goog-api-key': key}});
  if (r.status === 400 || r.status === 401 || r.status === 403) throw gemErr('badkey'); if (!r.ok) throw gemErr('net', 'HTTP ' + r.status);
  const L = ((await r.json()).models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name || '').replace(/^models\//, ''))
    .filter(n => /^gemini-/.test(n) && /flash|pro/.test(n) && !/image|tts|audio|live|embed|native|robot|computer|deep|think/.test(n));
  const ver = n => { const m = n.match(/gemini-(\d+(?:\.\d+)?)/); return m ? +m[1] : 0; }, sc = n => (/flash-lite/.test(n) ? 1000 : 0) + ver(n) * 10 - (/preview|exp/.test(n) ? 5 : 0) - (/latest/.test(n) ? 1 : 0);
  const lite = L.filter(n => /flash-lite/.test(n)).sort((a, b) => sc(b) - sc(a)), full = L.filter(n => /flash/.test(n) && !/flash-lite/.test(n)).sort((a, b) => sc(b) - sc(a)), pro = L.filter(n => /pro/.test(n) && !/flash/.test(n)).sort((a, b) => sc(b) - sc(a));
  const out = [...lite.slice(0, 2), ...full.slice(0, 1), ...pro.slice(0, 1)]; /* 12.179.0 : un modèle Pro en dernier, choisi seulement pour le Bilan complet (o.pro) */ if (!out.length) throw gemErr('nomodel'); return out;
}
/* ===================== 12.121.0 : IA partagée de Runelift (sans clé personnellennellennelle) =====================
   Firebase AI Logic (Gemini Developer API, plan Spark) protégé par App Check (Fraud Defense, clé de site publique GEM_SH_SITE).
   Le SDK modulaire (firebase-app, app-check, ai) est chargé seulement à la première demande, dans une appli Firebase à part (« rl-ai »),
   donc aucune vérification reCAPTCHA tant que personne n'utilise l'IA (palier gratuit : 10 000 par mois ; jeton gardé 7 jours).
   Ordre (choix du propriétaire) : clé personnellennellennelle d'abord, sinon l'IA partagée, GEM_SH_MAX demandes par jour et par appareil (localStorage « rl-gemsh »). */
const GEM_SH_SITE = '6LfY90cuAAAAAJebLpHN7MpB1Mf_4B4PFheofrFr', GEM_SH_V = '13.5.1', GEM_SH_MAX = 5; /* 12.174.0 : 5 par jour (choix du propriétaire), la limite du projet est partagée par tous */
/* 12.132.0 : liste de secours plus large (alias « -latest » de Google en dernier recours) ; un modèle introuvable est mis de côté 7 jours,
   celui qui a marché passe en premier (localStorage « rl-gemshm » : {ok, dead: {modèle: date}}) */
let GEM_IDLE = 20000; /* 12.268.0 : 20 s sans recevoir de réponse = on passe au modèle suivant */
const GEM_SH_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-flash-lite-latest', 'gemini-flash-latest', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'];
const gemShM = () => { try { return JSON.parse(localStorage.getItem('rl-gemshm') || '{}') || {}; } catch (e) { return {}; } };
const gemShMPut = o => { try { localStorage.setItem('rl-gemshm', JSON.stringify(o)); } catch (e) {} };
function gemShList() { const M = gemShM(), dead = M.dead || {}, now = Date.now(), L = GEM_SH_MODELS.filter(m => !(dead[m] > now - 7 * 864e5)); const out = M.ok && L.includes(M.ok) ? [M.ok, ...L.filter(m => m !== M.ok)] : L; return out.length ? out : GEM_SH_MODELS.slice(); }
/* Compteur du jour : sur l'appareil, et recopié dans S.aiq (sauvegarde du compte) pour qu'effacer les données de l'appli ne le remette pas à zéro */
const gemShSt = () => { const d = dkey(new Date()); let o = {d, n: 0}; try { const x = JSON.parse(localStorage.getItem('rl-gemsh') || '{}') || {}; if (x.d === d) o = x; } catch (e) {} try { const a = typeof S === 'object' && S && S.aiq; if (a && a.d === d && (+a.n || 0) > (o.n || 0)) o = {...o, n: +a.n}; } catch (e) {} return o; };
const gemShPut = o => { try { localStorage.setItem('rl-gemsh', JSON.stringify(o)); } catch (e) {} try { if (typeof S === 'object' && S) { const a = S.aiq; if (!a || a.d !== o.d || (+a.n || 0) < (o.n || 0)) { S.aiq = {d: o.d, n: o.n || 0}; save(); } } } catch (e) {} };
const gemShLeft = () => { const o = gemShSt(); return o.full ? 0 : Math.max(0, GEM_SH_MAX - (o.n || 0)); };
let gemShP = null, gemLast = null; /* gemLast (12.121.3) : dernière demande, pour savoir si la recherche web a vraiment servi {t, via, model, web: demandé, used: sources trouvées, why} */
/* Sources vraiment utilisées : recherche Google (groundingMetadata) ou page lue (urlContextMetadata) */
const gemUsed = c => { try { c = c || {}; const g = c.groundingMetadata || c.grounding_metadata, u = c.urlContextMetadata || c.url_context_metadata; return (g ? (g.groundingChunks || []).length || (g.webSearchQueries || []).length : 0) + (u ? (u.urlMetadata || u.url_metadata || []).filter(x => /SUCCESS/i.test(x.urlRetrievalStatus || x.url_retrieval_status || '')).length : 0); } catch (e) { return 0; } };
/* 12.135.0 : réponses au fur et à mesure (o.onText), outils de l'appli que Gemini peut appeler (o.tools + o.fns) et format strict (o.schema).
   Une réponse = {parts, cand, text} ; les parties sont gardées telles quelles (signatures de pensée de Gemini 3) pour renvoyer un appel d'outil. */
const gemTxt = parts => (parts || []).filter(p => p && typeof p.text === 'string' && !p.thought).map(p => p.text).join('').trim();
/* Schéma écrit en minuscules ({type: 'object', …}) ; l'API REST le veut en majuscules (OpenAPI) */
const gemSch = (x, up) => { if (!x || typeof x !== 'object') return x; if (Array.isArray(x)) return x.map(y => gemSch(y, up)); const o = {}; for (const k of Object.keys(x)) o[k] = k === 'type' && typeof x[k] === 'string' ? (up ? x[k].toUpperCase() : x[k].toLowerCase()) : k === 'properties' ? Object.fromEntries(Object.entries(x[k]).map(([n, v]) => [n, gemSch(v, up)])) : k === 'items' ? gemSch(x[k], up) : x[k]; return o; };
/* Rassemble les morceaux d'une réponse en flux en une seule liste de parties */
function gemJoin(acc, parts) { (parts || []).forEach(p => { const last = acc[acc.length - 1]; if (typeof p.text === 'string' && last && typeof last.text === 'string' && !p.functionCall && !!last.thought === !!p.thought) { last.text += p.text; if (p.thoughtSignature) last.thoughtSignature = p.thoughtSignature; } else acc.push({...p}); }); return acc; }
async function gemSse(r, onText, onChunk) {
  const parts = []; let cand = {}, buf = '';
  const eat = chunk => { buf += chunk; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!l.startsWith('data:')) continue; let j; try { j = JSON.parse(l.slice(5)); } catch (e) { continue; } const c = (j.candidates || [])[0] || {}; cand = {...cand, ...c}; gemJoin(parts, (c.content || {}).parts); try { onText(gemTxt(parts)); } catch (e) {} } };
  if (r.body && r.body.getReader) { const rd = r.body.getReader(), dec = new TextDecoder(); for (;;) { const {done, value} = await rd.read(); if (done) break; if (onChunk) onChunk(); eat(dec.decode(value, {stream: true})); } eat('\n'); }
  else eat((await r.text()) + '\n');
  if (gemLast && gemLast.used >= 0) gemLast.used = gemUsed(cand); if (gemLast) gemLast.fin = cand.finishReason || ''; /* 12.186.0 : réponse coupée ? */
  return {parts, cand, text: gemTxt(parts)};
}
/* Boucle d'outils : Gemini demande une donnée, l'appli la cherche (o.fns[nom]), puis Gemini répond avec ; 4 tours au plus */
async function gemLoop(gen, contents, o) {
  let cts = contents, r = null;
  for (let round = 0; round < 3; round++) {
    r = await gen(cts, round < 2); /* 12.268.0 : 2 tours d'outils au plus (lenteur signalée), puis réponse sans outil */
    const calls = (r.parts || []).filter(p => p && p.functionCall);
    if (!calls.length || !o.fns) return r;
    try { if (o.onTool) o.onTool(calls.map(p => p.functionCall.name)); } catch (e) {}
    const res = await Promise.all(calls.map(async p => { const fc = p.functionCall, f = o.fns[fc.name]; let out; try { out = f ? await f(fc.args || {}) : {erreur: 'outil inconnu'}; } catch (e) { out = {erreur: String((e && e.message) || e).slice(0, 200)}; } return {functionResponse: {name: fc.name, response: {result: out}}}; }));
    cts = [...cts, {role: 'model', parts: r.parts}, {role: 'user', parts: res}];
  }
  return r;
}
function gemShInit() {
  if (gemShP) return gemShP;
  gemShP = (async () => { const b = `https://www.gstatic.com/firebasejs/${GEM_SH_V}/`, [A, C, I] = await Promise.all([import(b + 'firebase-app.js'), import(b + 'firebase-app-check.js'), import(b + 'firebase-ai.js')]);
    const app = A.initializeApp(FB_CFG, 'rl-ai'); C.initializeAppCheck(app, {provider: new C.ReCaptchaEnterpriseProvider(GEM_SH_SITE), isTokenAutoRefreshEnabled: false});
    const ai = I.getAI(app, {backend: new I.GoogleAIBackend()});
    return {gen: async (model, cfg, contents, onText) => { const m = I.getGenerativeModel(ai, {model, ...cfg}, {timeout: GEM_IDLE * 2}); let resp;
      if (onText) { const r = await m.generateContentStream({contents}); let acc = ''; for await (const ch of r.stream) { try { acc += ch.text(); onText(acc.trim()); } catch (e) {} } resp = await r.response; }
      else resp = (await m.generateContent({contents})).response;
      const cand = (resp.candidates || [])[0] || {}; if (gemLast) { gemLast.used = gemUsed(cand); gemLast.fin = cand.finishReason || ''; } const parts = (cand.content || {}).parts || []; return {parts, cand, text: gemTxt(parts)}; }}; })();
  gemShP.catch(() => { gemShP = null; });
  return gemShP;
}
/* Outils web essayés : la page du lien (url_context) quand il y a un lien, puis la recherche Google */
const gemWebSets = (o, rest) => [...(o.url ? [rest ? {url_context: {}} : {urlContext: {}}] : []), rest ? {google_search: {}} : {googleSearch: {}}];
/* 12.162.0 : o.best = Flash complet avant Flash-Lite (regarder des images finement) ; si sa limite est atteinte, Lite prend la suite */
/* 12.184.0 : réglage de la réflexion de Gemini. Sans réglage, Flash réfléchit longtemps (jusqu'à une minute).
   o.think = 'low' pour les analyses (Bilan complet, Améliorer, technique), sinon le minimum. Refusé par un modèle (400) : réessayé sans. */
const gemThink = (model, o) => { const lo = o.think === 'low', m = String(model); if (/gemini-(1|2\.0)/.test(m)) return null; if (/gemini-2\.5/.test(m)) return {thinkingBudget: /pro/.test(m) ? (lo ? 1024 : 128) : lo ? 1024 : 0}; return {thinkingLevel: lo || /pro/.test(m) ? 'LOW' : 'MINIMAL'}; };
const gemBest = (L, o) => { if (!o.best && !o.pro) return L; const nl = L.filter(m => !/lite/.test(m)), li = L.filter(m => /lite/.test(m)); return o.pro ? [...nl.filter(m => /pro/.test(m)), ...nl.filter(m => !/pro/.test(m)), ...li] : [...nl, ...li]; }; /* 12.179.0 : pro = Bilan complet (clé personnellennelle seulement) */
async function gemShared(prompt, o = {}) {
  if (gemShLeft() <= 0) throw gemErr(gemShSt().full ? 'shfull' : 'shq');
  if ((gemShSt().bz || 0) > Date.now()) throw gemErr('shbusy');
  let S0; try { S0 = await gemShInit(); } catch (e) { throw gemErr('net'); }
  const parts = [...(o.imgs || []).map(u => { const m = String(u).match(/^data:([^;]+);base64,(.+)$/); return m ? {inlineData: {mimeType: m[1], data: m[2]}} : null; }).filter(Boolean), ...(o.yt ? [{fileData: {mimeType: 'video/mp4', fileUri: o.yt}}] : []), {text: prompt}];
  const contents = [...(o.hist || []).map(h => ({role: h.role, parts: [{text: h.text}]})), {role: 'user', parts}];
  const cfg = (model, tool, plain, tl, nt) => ({generationConfig: {temperature: o.temp == null ? .4 : o.temp, ...(!nt && gemThink(model, o) ? {thinkingConfig: gemThink(model, o)} : {}), ...(!plain && o.schema ? {responseMimeType: 'application/json', responseSchema: gemSch(o.schema, false)} : {})}, ...(o.sys ? {systemInstruction: {role: 'system', parts: [{text: o.sys}]}} : {}), ...(tool ? {tools: [tool]} : !plain && tl && o.tools ? {tools: [{functionDeclarations: o.tools.map(f => ({...f, parameters: gemSch(f.parameters, false)}))}]} : {})});
  /* 12.132.0 : un 429 « par minute » (trop de monde en même temps) n'est plus pris pour la limite du jour */
  const kind = e => { if (e && e.code === 'slow') return 'slow'; if (/abort|timed? ?out|timeout|deadline/i.test(String((e && e.message) || e))) return 'slow'; const t = String((e && e.message) || e) + ' ' + JSON.stringify((e && e.customErrorData) || {}); return /429|RESOURCE_EXHAUSTED|quota/i.test(t) ? (/per.?day|PerDay|daily|_day\b/i.test(t) ? 'shfull' : 'shbusy') : /40[13]|PERMISSION|app.?check|recaptcha|unauthenticated/i.test(t) ? 'sherr' : /404|NOT_FOUND|not (found|supported)/i.test(t) ? 'nomodel' : /400|INVALID_ARGUMENT/i.test(t) ? 'bad' : /fetch|network|offline/i.test(t) ? 'net' : 'sherr'; };
  const models = gemBest(gemShList(), o), M = gemShM(), kill = m => { const x = gemShM(); gemShMPut({...x, dead: {...(x.dead || {}), [m]: Date.now()}}); };
  const done = (out, model) => { const st = gemShSt(); gemShPut({...st, n: (st.n || 0) + 1, bz: 0}); if (M.ok !== model && !o.best) gemShMPut({...gemShM(), ok: model}); return out; };
  /* 12.121.5 : la recherche web est essayée sur les deux premiers modèles avant d'y renoncer (le palier gratuit la refuse sur certains) ;
     12.132.0 : avec needWeb, une réponse sans source vraiment lue est refusée (elle serait inventée) */
  if (o.web) { let why = '';
    for (const tool of gemWebSets(o, false)) for (const model of models.slice(0, 2)) { gemLast = {t: Date.now(), via: 'sh', model, web: true, used: 0, why: ''};
      try { let out; try { out = (await S0.gen(model, cfg(model, tool), contents, o.onText)).text; } catch (e) { if (kind(e) !== 'bad') throw e; out = (await S0.gen(model, cfg(model, tool, false, null, 1), contents, o.onText)).text; } if (out && (!o.needWeb || gemLast.used > 0)) return done(out, model); why = why || (out ? 'sans source' : 'vide'); }
      catch (e) { const k = kind(e); why = why || k; if (k === 'nomodel') kill(model); if (k === 'sherr' || k === 'net') throw gemErr(k); } }
    gemLast = {...(gemLast || {}), t: Date.now(), web: true, used: -1, why: why || 'vide'};
    if (o.needWeb) throw gemErr('noweb'); }
  let last = 'sherr', bads = 0, busy = 0, full = 0;
  for (const model of models) {
    let out = null, k = ''; if (!o.web) gemLast = {t: Date.now(), via: 'sh', model, web: false, used: 0, why: ''}; else gemLast.model = model;
    const run = (plain, nt) => gemLoop((cts, tl) => S0.gen(model, cfg(model, null, plain, tl, nt), cts, o.onText), contents, o);
    try { out = (await run(false)).text; } catch (e) { k = kind(e); }
    if (k === 'bad' && gemThink(model, o)) { k = ''; try { out = (await run(false, 1)).text; } catch (e) { k = kind(e); } } /* 12.184.0 : réglage de réflexion refusé */
    /* 12.135.0 : format strict ou outils refusés par ce modèle : on réessaie sans */
    if (k === 'bad' && (o.schema || o.tools)) { k = ''; try { out = (await run(true)).text; } catch (e) { k = kind(e); } }
    if (k) { last = k; if (k === 'nomodel') { kill(model); continue; } if (k === 'slow') continue; if (k === 'shbusy') { busy++; continue; } if (k === 'shfull') { full++; continue; } if (k === 'bad' && ++bads < 2) continue; break; }
    out = String(out || '').trim(); if (out) return done(out, model); last = 'empty';
  }
  if (busy) { gemShPut({...gemShSt(), bz: Date.now() + 60000}); throw gemErr('shbusy'); }
  if (full) { gemShPut({...gemShSt(), full: 1}); throw gemErr('shfull'); }
  throw gemErr(last);
}
async function gemAsk(prompt, o = {}) {
  if (typeof aiGate === 'function' && !(await aiGate())) throw gemErr(aiWhy()); /* IA intégrée : 18 ans et plus (conditions Gemini), ia-age.js */
  if (!navigator.onLine) throw gemErr('net');
  if (!gemKeyHas()) return gemShared(prompt, o);
  try { return await gemOwn(prompt, o); } catch (e) { if (e && (e.code === 'quota' || e.code === 'noweb') && gemShLeft() > 0) { try { return await gemShared(prompt, o); } catch (e2) { throw e2 && e2.code === 'noweb' ? e2 : e; } } throw e; }
}
async function gemOwn(prompt, o = {}) {
  const c = gemCfg(); if (!c.k) throw gemErr('nokey');
  let models = c.m && c.mt > Date.now() - 7 * 864e5 && (c.pv || !o.pro) ? c.m : null; /* 12.179.0 : liste sans Pro (avant pv) relue seulement pour un Bilan complet */
  if (!models) { models = await gemModels(c.k); gemPut({...c, m: models, mt: Date.now(), pv: 1}); }
  models = gemBest(models, o);
  const parts = [...(o.imgs || []).map(u => { const m = String(u).match(/^data:([^;]+);base64,(.+)$/); return m ? {inline_data: {mime_type: m[1], data: m[2]}} : null; }).filter(Boolean), ...(o.yt ? [{file_data: {file_uri: o.yt}}] : []), {text: prompt}];
  const contents = [...(o.hist || []).map(h => ({role: h.role, parts: [{text: h.text}]})), {role: 'user', parts}];
  const body = (cts, tool, plain, tl, model, nt) => { const th = !nt && gemThink(model, o), b = {contents: cts, generationConfig: {temperature: o.temp == null ? .4 : o.temp, ...(th ? {thinkingConfig: th} : {}), ...(!plain && o.schema ? {responseMimeType: 'application/json', responseSchema: gemSch(o.schema, true)} : {})}}; if (o.sys) b.systemInstruction = {parts: [{text: o.sys}]}; if (tool) b.tools = [tool]; else if (!plain && tl && o.tools) b.tools = [{functionDeclarations: o.tools.map(f => ({...f, parameters: gemSch(f.parameters, true)}))}]; return b; };
  /* 12.268.0 (lenteur signalée : rien pendant 2 à 3 min) : 20 s sans rien recevoir = ce modèle est mis de côté pour cette demande, le suivant essaie */
  const gen = async (model, cts, tool, plain, tl) => { const st = !!o.onText; let r; const ac = new AbortController(); let tm = 0; const arm = () => { clearTimeout(tm); tm = setTimeout(() => ac.abort(), GEM_IDLE); }; arm();
    const go = nt => fetch(`${GEM_API}/models/${model}:${st ? 'streamGenerateContent?alt=sse' : 'generateContent'}`, {method: 'POST', signal: ac.signal, headers: {'x-goog-api-key': c.k, 'Content-Type': 'application/json'}, body: JSON.stringify(body(cts, tool, plain, tl, model, nt))});
    try { r = await go(); if (r.status === 400 && gemThink(model, o)) { arm(); r = await go(1); } /* 12.184.0 : réglage de réflexion refusé par ce modèle */ } catch (e) { clearTimeout(tm); if (ac.signal.aborted) throw gemErr('slow'); const er = gemErr('net'); er.hard = 1; throw er; }
    if (!r.ok) { const er = gemErr(r.status === 401 || r.status === 403 ? 'badkey' : r.status === 429 ? 'quota' : r.status === 404 ? 'nomodel' : r.status === 400 ? 'bad' : 'net', 'HTTP ' + r.status); er.st = r.status; throw er; }
    if (st) { try { return await gemSse(r, o.onText, arm); } catch (e) { throw ac.signal.aborted ? gemErr('slow') : e; } finally { clearTimeout(tm); } }
    arm();
    let j; try { j = await r.json(); } catch (e) { throw ac.signal.aborted ? gemErr('slow') : e; } finally { clearTimeout(tm); } const cand = (j.candidates || [])[0] || {}, ps = (cand.content || {}).parts || []; if (gemLast && gemLast.used >= 0) gemLast.used = gemUsed(cand); if (gemLast) gemLast.fin = cand.finishReason || ''; return {parts: ps, cand, text: gemTxt(ps)}; };
  let last = 'net';
  /* 12.121.5 : la recherche web est essayée avant d'y renoncer (le palier gratuit la refuse sur certains : 429) ; 12.132.0 : page du lien d'abord,
     deux premiers modèles seulement, et avec needWeb une réponse sans source vraiment lue est refusée */
  if (o.web) { let why = '';
    for (const tool of gemWebSets(o, true)) for (const model of models.slice(0, 2)) { gemLast = {t: Date.now(), via: 'own', model, web: true, used: 0, why: ''};
      try { const out = (await gen(model, contents, tool)).text; if (out && (!o.needWeb || gemLast.used > 0)) return out; why = why || (out ? 'sans source' : 'vide'); }
      catch (e) { if (e.code === 'badkey' || e.hard) throw e; why = why || String(e.st || e.code); } }
    gemLast = {...(gemLast || {}), t: Date.now(), web: true, used: -1, why};
    if (o.needWeb) throw gemErr('noweb'); }
  for (const model of models) {
    if (!o.web) gemLast = {t: Date.now(), via: 'own', model, web: false, used: 0, why: ''}; else gemLast.model = model;
    const run = plain => gemLoop((cts, tl) => gen(model, cts, null, plain, tl), contents, o);
    let out = '';
    try { out = (await run(false)).text; }
    catch (e) {
      if (e.code === 'badkey' || e.hard) throw e;
      if (e.code === 'bad' && (o.schema || o.tools)) { try { out = (await run(true)).text; } catch (e2) { if (e2.code === 'badkey' || e2.hard) throw e2; last = e2.code; continue; } }
      else { last = e.code; if (e.code === 'nomodel') gemPut({...gemCfg(), m: null}); continue; } }
    if (out) return out; last = 'empty';
  }
  throw gemErr(last);
}
const gemWebNote = () => { const L = gemLast; if (!L) return T(' [Recherche web : aucune demande à l’IA intégrée]', ' [Web search: no built-in AI request]'); if (!L.web || Date.now() - L.t > 900000) return T(' [Recherche web : pas de demande récente]', ' [Web search: no recent request]'); const who = (L.via === 'sh' ? T('IA partagée', 'shared AI') : T('clé personnellennelle', 'own key')) + ', ' + L.model; return L.used > 0 ? T(` [Recherche web : oui, ${L.used} source(s) · ${who}]`, ` [Web search: yes, ${L.used} source(s) · ${who}]`) : L.used < 0 ? T(` [Recherche web : refusée (${L.why}) · ${who}]`, ` [Web search: refused (${L.why}) · ${who}]`) : T(` [Recherche web : non utilisée par l’IA · ${who}]`, ` [Web search: not used by the AI · ${who}]`); };
const gemMsg = e => ({eu: T('Dans ta région (Europe, Royaume-Uni, Suisse), Google ne permet pas encore l’IA intégrée de Runelift. Tu peux demander à Gemini toi-même : Runelift prépare la demande, tu la colles dans Gemini, puis tu colles la réponse ici.', 'In your region (Europe, UK, Switzerland), Google doesn’t allow Runelift’s built-in AI yet. You can ask Gemini yourself: Runelift prepares the request, you paste it into Gemini, then paste the answer back here.'), age: T('L’IA intégrée de Runelift est réservée aux 18 ans et plus (exigence de Google). Tu peux demander à Gemini toi-même : Runelift prépare la demande, tu la colles dans Gemini, puis tu colles la réponse ici.', 'Runelift’s built-in AI is for 18 and older (a Google requirement). You can ask Gemini yourself: Runelift prepares the request, you paste it into Gemini, then paste the answer back here.'), noweb: T('L’IA intégrée n’a pas pu chercher sur le web (recherche refusée par le palier gratuit en ce moment). Sans recherche, elle inventerait les images et les vidéos. Utilise l’application Gemini avec le bouton « Utiliser une autre IA (copier-coller) » juste en dessous : elle, elle cherche vraiment.', 'The built-in AI couldn’t search the web (search refused by the free tier right now). Without search it would make up the pictures and videos. Use the Gemini app with the “Use another AI (copy-paste)” button just below: it really searches.'), shbusy: T('Beaucoup de monde utilise le coach en ce moment. Réessaie dans une minute, ou ajoute ta propre clé Gemini (gratuite) pour ne plus attendre.', 'Lots of people are using the coach right now. Try again in a minute, or add your own free Gemini key so you never wait.'), nolink: T('Le coach n’a pas pu ouvrir ce lien et ne peut donc pas lire la recette. Colle plutôt le texte de la recette, ou fais une capture de la liste des ingrédients.', 'The coach couldn’t open this link, so it can’t read the recipe. Paste the recipe’s text instead, or take a screenshot of the ingredient list.'), reimg: T('La photo de ce message n’est plus là (l’appli a été fermée entre-temps). Joins-la de nouveau, puis renvoie.', 'This message’s photo is gone (the app was closed in between). Attach it again, then send.'), shq: T(`Tu as utilisé tes ${GEM_SH_MAX} demandes gratuites d’aujourd’hui avec l’IA de Runelift. Ajoute ta propre clé Gemini (gratuite) pour continuer, ou reviens demain.`, `You’ve used your ${GEM_SH_MAX} free requests for today with Runelift’s AI. Add your own Gemini key (free) to keep going, or come back tomorrow.`), shfull: T('L’IA partagée de Runelift a atteint sa limite pour aujourd’hui. Ajoute ta propre clé Gemini (gratuite) pour continuer, ou reviens demain.', 'Runelift’s shared AI has reached its limit for today. Add your own Gemini key (free) to keep going, or come back tomorrow.'), sherr: T('L’IA partagée de Runelift ne répond pas pour l’instant. Réessaie dans un moment, ou ajoute ta propre clé Gemini (gratuite).', 'Runelift’s shared AI isn’t answering right now. Try again in a moment, or add your own Gemini key (free).'), nokey: T('Active d’abord le coach (gratuit).', 'Turn on the coach first (free).'), badkey: T('Ta clé Gemini est refusée. Vérifie-la ou crées-en une nouvelle.', 'Your Gemini key was rejected. Check it or create a new one.'), quota: T('Limite gratuite de ta clé Gemini atteinte pour l’instant. Réessaie dans une minute, ou demain si c’est la limite du jour.', 'Your Gemini key’s free limit is reached for now. Try again in a minute, or tomorrow if it’s the daily limit.'), nomodel: T('Aucun modèle Gemini disponible avec cette clé.', 'No Gemini model available with this key.'), bad: T('Le coach n’a pas pu lire cette demande (photo ou vidéo illisible?). Réessaie avec une image plus nette, ou utilise l’autre méthode plus bas.', 'The coach couldn’t read this request (unreadable photo or video?). Try a sharper image, or use the other method below.'), empty: T('Le coach n’a rien répondu. Réessaie ou reformule.', 'The coach didn’t answer. Try again or rephrase.'), net: T('Pas de connexion internet. Vérifie ton réseau, puis réessaie.', 'No internet connection. Check your network, then try again.'), slow: T('L’IA de Google ne répond pas en ce moment (trop lente). Réessaie dans un instant.', 'Google’s AI isn’t answering right now (too slow). Try again in a moment.')})[e && e.code] || T('Le coach a eu un problème. Réessaie.', 'The coach ran into a problem. Try again.');
/* Clé personnelle : création guidée (Google AI Studio), test, puis retour à ce qu'on faisait.
   12.174.0 : bouton « Coller ma clé », test et enregistrement tout seuls dès qu'une clé valide est là, clé copiée détectée au retour d'AI Studio. */
const GEM_KEY_RE = /AIza[0-9A-Za-z_\-]{30,}/;
let gemAfter = null, gemWait = 0, gemBusy = false;
function gemSetup(after) {
  if (typeof aiBlocked === 'function' && aiBlocked()) { toast(gemMsg({code: aiWhy()})); return; }
  gemAfter = after || null; const c = gemCfg();
  modal(`${shHead(T('L’IA dans Runelift', 'AI in Runelift'))}<div class="sbd">
    <p class="small" style="margin:0 0 8px">${c.k ? T('Tu utilises ta propre clé Gemini : pas de limite de Runelift.', 'You’re using your own Gemini key: no Runelift limit.') : gemShLeft() > 0 ? T(`L’IA de Runelift fonctionne déjà sans configuration : il te reste ${gemShLeft()} demande(s) sur ${GEM_SH_MAX} aujourd’hui.`, `Runelift’s AI works without any setup: you have ${gemShLeft()} of ${GEM_SH_MAX} request(s) left today.`) : gemMsg({code: gemShSt().full ? 'shfull' : 'shq'})}</p>
    <p class="small muted" style="margin:0 0 10px">${T('Pour ne plus avoir de limite, ajoute ta propre clé Gemini gratuite : environ 2 minutes, une seule fois, sans carte de crédit. Il faut avoir 18 ans pour en créer une.', 'To have no limit, add your own free Gemini key: about 2 minutes, once, no credit card. You must be 18 to create one.')}</p>
    <div class="aistep"><div class="n">1</div><div class="c"><b>${T('Crée ta clé chez Google', 'Create your key at Google')}</b>
      <ol class="small" style="margin:6px 0 8px;padding-left:18px;line-height:1.45"><li>${T('Connecte-toi avec ton compte Google.', 'Sign in with your Google account.')}</li><li>${T('Accepte les conditions si Google les demande.', 'Accept the terms if Google asks.')}</li><li>${T('Touche « Create API key » (Créer une clé API).', 'Tap “Create API key”.')}</li><li>${T('Touche « Copy » à côté de la clé, puis reviens ici.', 'Tap “Copy” next to the key, then come back here.')}</li></ol>
      <a class="btn block primary" data-act="gem-aistudio" data-ext="1" href="${GEM_KEY_URL}" target="_blank" rel="noopener">${T('Ouvrir Google AI Studio', 'Open Google AI Studio')}</a></div></div>
    <div class="aistep"><div class="n">2</div><div class="c"><b>${T('Colle ta clé', 'Paste your key')}</b>
      <button class="btn block primary" data-act="gem-paste" style="margin-top:6px">${ic('check', 16)} ${T('Coller ma clé', 'Paste my key')}</button>
      <input id="gemk" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${T('ou colle-la ici manuellement (AIza…)', 'or paste it here manually (AIza…)')}" value="${esc(c.k || '')}" style="margin-top:8px"><p id="gemst" class="small muted" style="margin:6px 0 0">${T('Elle est vérifiée et enregistrée automatiquement.', 'It’s checked and saved automatically.')}</p></div></div>
    <p class="small muted">${T('La clé reste sur ce téléphone seulement : refais ces étapes sur chaque appareil. Avec le palier gratuit de Google, ce que tu envoies (texte, photos) peut servir à Google pour améliorer ses produits.', 'The key stays on this phone only: repeat these steps on each device. With Google’s free tier, what you send (text, photos) may be used by Google to improve its products.')}</p>
    ${c.k ? `<button class="btn block ghost" data-act="gem-off" style="color:var(--danger,#e5534b)">${T('Retirer ma clé', 'Remove my key')}</button>` : ''}</div>
    <div class="sft"><button class="btn block" data-act="gem-save">${T('Tester et enregistrer', 'Test and save')}</button></div>`, {fs: true, id: 'gemset'});
}
async function gemSaveKey(k0) {
  if (gemBusy) return; const k = String(k0 || ($('#gemk') || {}).value || '').trim().replace(/\s+/g, ''), st = $('#gemst'); if (k.length < 20) { toast(T('Colle ta clé au complet', 'Paste your whole key')); return; }
  if (st) st.textContent = T('Vérification…', 'Checking…'); gemBusy = true;
  try { const m = await gemModels(k); gemPut({k, m, mt: Date.now(), pv: 1}); gemWait = 0; const cb = gemAfter; gemAfter = null; if ($('#gemset')) closeModal(); toast(T('IA activée, sans limite', 'AI turned on, no limit')); if (cb) cb(); else render(); }
  catch (e) { if (st) st.textContent = gemMsg(e); }
  finally { gemBusy = false; }
}
/* Lire le presse-papiers : seulement sur un toucher du joueur, ou au retour d'AI Studio (15 min au plus) */
async function gemClip() { try { if (!navigator.clipboard || !navigator.clipboard.readText) return null; const t = await navigator.clipboard.readText(); const m = String(t || '').match(GEM_KEY_RE); return m ? m[0] : null; } catch (e) { return null; } }
async function gemPaste() {
  const k = await gemClip(), i = $('#gemk');
  if (!k) { if (i) i.focus(); const st = $('#gemst'); if (st) st.textContent = T('Aucune clé dans le presse-papiers. Copie-la dans AI Studio, ou colle-la manuellement dans le champ.', 'No key in the clipboard. Copy it in AI Studio, or paste it into the field.'); return; }
  if (i) i.value = k; gemSaveKey(k);
}
document.addEventListener('input', e => { if (typeof cur !== 'function') return; /* chargé avant index.html */ const t = e.target; if (!t || t.id !== 'gemk') return; const m = String(t.value || '').match(GEM_KEY_RE); if (m && m[0].length >= 39) gemSaveKey(m[0]); });
document.addEventListener('visibilitychange', () => { if (typeof cur !== 'function' || document.visibilityState !== 'visible' || !gemWait || Date.now() - gemWait > 15 * 60e3 || gemKeyHas()) return;
  setTimeout(async () => { const k = await gemClip(); if (!k || gemKeyHas()) return; gemWait = 0;
    if (await askConfirm(T('Clé Gemini trouvée dans le presse-papiers. L’utiliser dans Runelift?', 'Gemini key found in the clipboard. Use it in Runelift?'), T('Utiliser cette clé', 'Use this key'))) { const i = $('#gemk'); if (i) i.value = k; gemSaveKey(k); } }, 400); });
/* 12.174.0 : rappel discret dans le Coach quand il reste 3 demandes partagées ou moins (fermé = plus rien jusqu'au lendemain) */
const gemRemOn = () => { try { return !gemKeyHas() && gemShLeft() > 0 && gemShLeft() <= 3 && localStorage.getItem('rl-gemrm') !== dkey(new Date()); } catch (e) { return false; } };
const gemRemCard = () => gemRemOn() ? `<div class="cbr gemrm"><span class="small">${T(`Plus que ${gemShLeft()} demande(s) gratuite(s) aujourd’hui. Ajoute ta clé Gemini gratuite pour ne plus avoir de limite.`, `Only ${gemShLeft()} free request(s) left today. Add your free Gemini key to have no limit.`)}</span><div class="row" style="gap:8px"><button class="btn sm primary" data-act="gem-key">${ic('key', 14)} ${T('Ajouter ma clé', 'Add my key')}</button><button class="btn sm ghost" data-act="gem-rm-x">${T('Plus tard', 'Later')}</button></div></div>` : '';

/* Fenêtre commune « Demander à Gemini » : texte libre, photos ou lien YouTube selon le cas ; « Utiliser une autre IA » = ancien copier-coller.
   o = {title, hint, prompt: fn(extra) → texte, extra: exemple ou null, img: bool, yt: bool, web: bool, done: fn(texte), fallback: fn()} */
let gemD = null;
function gemDlg(o) {
  if (typeof aiBlocked === 'function' && aiBlocked() && !o.ext) o = {...o, ext: true, noInt: true, hint: gemMsg({code: aiWhy()}) + (o.hint ? ' ' + o.hint : '')}; /* moins de 18 ans : Gemini en externe */
  gemD = {...o, imgs: [], busy: false};
  modal(`${shHead(esc(o.title || T('Demander au coach', 'Ask the coach')))}<div class="sbd" id="gemdb"></div>`, {fs: true, id: 'gemdlg', onclose: () => { if (gemD && !gemD.keep) gemD = null; }});
  gemDlgDraw();
}
function gemDlgDraw() {
  const b = $('#gemdb'), o = gemD; if (!b || !o) return; const has = gemHas(), old = ($('#gemx') || {}).value, oy = ($('#gemyt') || {}).value;
  /* 12.122.0 : demandes qui ont besoin d'une vraie recherche web (images, vidéos) : chemin par l'application Gemini, l'IA intégrée reste en secours */
  if (o.ext) { const ot = ($('#gemextta') || {}).value || '';
    b.innerHTML = `${o.hint ? `<div class="small muted" style="margin:0 0 10px">${o.hint}</div>` : ''}
      ${o.extra != null ? `<label>${T('Précisions (facultatif)', 'Details (optional)')}</label><textarea id="gemx" rows="2" maxlength="2000" placeholder="${esc(o.extra)}">${esc(old || '')}</textarea>` : ''}
      <div class="aistep" style="margin-top:12px"><div class="n">1</div><div class="c"><b>${T('Demande à Gemini', 'Ask Gemini')}</b><p>${T('La demande est copiée automatiquement. Colle-la dans Gemini, puis envoie-la.', 'The request is copied automatically. Paste it into Gemini and send it.')}</p>
        <button class="btn primary block" data-act="gem-ext">${ic('spark', 16)} ${T('Copier et ouvrir Gemini', 'Copy and open Gemini')}</button><button class="btn sm block ghost" data-act="gem-ext-copy" style="margin-top:4px">${T('Copier seulement (autre IA)', 'Copy only (another AI)')}</button></div></div>
      <div class="aistep"><div class="n">2</div><div class="c"><b>${T('Reviens avec sa réponse', 'Come back with its answer')}</b><p>${T('Sous la réponse de Gemini, touche « Copier », puis reviens ici.', 'Under Gemini’s answer, tap “Copy”, then come back here.')}</p>
        <button class="btn primary block" data-act="gem-ext-paste">${ic('check', 16)} ${T('Coller la réponse', 'Paste the answer')}</button>
        <details id="gemextd" style="margin-top:8px"${ot ? ' open' : ''}><summary class="small muted">${T('Le bouton ne fonctionne pas? Colle ici manuellement', 'Button not working? Paste it here')}</summary><textarea id="gemextta" rows="5" style="margin-top:6px" placeholder="${T('Appuie longtemps ici, puis « Coller »', 'Long-press here, then “Paste”')}">${esc(ot)}</textarea><button class="btn block" data-act="gem-ext-ok" style="margin-top:6px">${T('Valider', 'Confirm')}</button></details></div></div>
      <p id="gemdst" class="small" style="margin:4px 0 0;min-height:18px"></p>
      ${o.noInt ? '' : `<button class="btn sm block ghost" data-act="${has ? 'gem-go' : 'gem-on'}" ${o.busy ? 'disabled' : ''}>${o.busy ? T(`${coachNm()} réfléchit…`, `${coachNm()} is thinking…`) : T('Laisser le coach le faire ici (sans chercher sur le web)', 'Let the coach do it here (without searching the web)')}</button>`}`;
    try { iconize(b); } catch (e) {} return; }
  b.innerHTML = `${o.q ? `<div class="gemq"><span class="small muted">${T('Ta question', 'Your question')}</span><b>${esc(o.q)}</b></div>` : ''}${o.hint ? `<p class="small muted" style="margin:0 0 8px">${o.hint}</p>` : ''}
    ${o.yt ? `<label>${T('Lien de la vidéo YouTube', 'YouTube video link')}</label><input id="gemyt" inputmode="url" placeholder="https://youtu.be/…" value="${esc(oy || '')}">` : ''}
    ${o.extra != null ? `<label>${T('Précisions (facultatif)', 'Details (optional)')}</label><textarea id="gemx" rows="3" maxlength="2000" placeholder="${esc(o.extra)}">${esc(old || '')}</textarea>` : ''}
    ${o.img ? `<label class="btn block" style="margin-top:8px">${ic('camera', 16)} ${o.imgs.length ? T(`${o.imgs.length} photo(s) jointe(s) · en ajouter`, `${o.imgs.length} photo(s) attached · add more`) : T('Joindre des photos ou des captures', 'Attach photos or screenshots')}<input type="file" accept="image/*" multiple data-gemimg="1" hidden></label>` : ''}
    <button class="btn primary block" data-act="${has ? 'gem-go' : 'gem-on'}" style="margin-top:12px" ${o.busy ? 'disabled' : ''}>${ic('spark', 16)} ${o.busy ? T(`${coachNm()} réfléchit…`, `${coachNm()} is thinking…`) : has ? T(`Demander ${coachPer() ? 'à ' + coachNm() : 'au coach'}`, `Ask ${coachPer() ? coachNm() : 'the coach'}`) : T('Activer le coach (gratuit)', 'Turn on the coach (free)')}</button>
    <p id="gemdst" class="small" style="margin:8px 0 0;min-height:18px"></p>
    ${!has || o.fail ? `<button class="btn block ghost" data-act="gem-alt">${T('Utiliser une autre IA (copier-coller)', 'Use another AI (copy-paste)')}</button>${has ? `<button class="btn sm block ghost" data-act="gem-key" style="margin-top:4px">${T('Ma clé Gemini', 'My Gemini key')}</button>` : ''}` : ''}`; /* 12.144.0 : options techniques seulement si l'IA échoue */
  try { iconize(b); } catch (e) {}
}
const GEM_APP_URL = 'https://gemini.google.com/app';
function gemExtPrompt() { const o = gemD; if (!o) return ''; const x = (($('#gemx') || {}).value || '').trim(); return o.prompt(x, x) || ''; }
function gemExtGo(open) { const p = gemExtPrompt(); if (!p) return; copy(p); if (open) { try { window.open(GEM_APP_URL, '_blank', 'noopener'); } catch (e) {} } const st = $('#gemdst'); if (st) st.textContent = T('Demande copiée. Colle-la dans Gemini, puis reviens avec la réponse.', 'Request copied. Paste it into Gemini, then come back with the answer.'); }
function gemExtDone(t) { const o = gemD; t = String(t || '').trim(); if (!o) return; if (t.length < 20 || t === gemExtPrompt().trim()) { const d = $('#gemextd'); if (d) d.open = true; toast(t ? T('C’est la demande qui est copiée, pas la réponse. Copie la réponse de Gemini.', 'That’s the request, not the answer. Copy Gemini’s answer.') : T('Rien à coller : copie d’abord la réponse de Gemini.', 'Nothing to paste: copy Gemini’s answer first.')); return; } o.keep = 1; closeAll(); gemD = null; o.done(t); }
async function gemExtPaste() { let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) { const d = $('#gemextd'); if (d) d.open = true; toast(T('Le téléphone bloque l’accès au presse-papiers. Colle la réponse juste en dessous.', 'Your phone is blocking clipboard access. Paste the answer just below.')); return; } gemExtDone(t); }
async function gemDlgGo() {
  const o = gemD; if (!o || o.busy) return; const x = (($('#gemx') || {}).value || '').trim(), yt = (($('#gemyt') || {}).value || '').trim();
  if (o.yt && !/^https?:\/\/\S+/.test(yt)) { toast(T('Colle le lien de la vidéo', 'Paste the video link')); return; }
  const p = o.prompt(o.yt ? yt : x, x); if (!p) { toast(T('Rien à envoyer', 'Nothing to send')); return; }
  o.busy = true; gemDlgDraw();
  try { const t = await gemAsk(p, {imgs: o.imgs, yt: o.yt ? yt : null, web: o.web, needWeb: o.needWeb}); if (gemD !== o) return; o.keep = 1; closeAll(); gemD = null; o.done(t); }
  catch (e) { if (gemD !== o) return; o.busy = false; if (e && (e.code === 'age' || e.code === 'eu')) { o.ext = true; o.noInt = true; o.hint = gemMsg(e); gemDlgDraw(); return; } o.fail = 1; gemDlgDraw(); const s = $('#gemdst'); if (s) s.textContent = gemMsg(e) + (e.code === 'quota' || e.code === 'net' ? ' ' + T('Tu peux aussi utiliser une autre IA, ci-dessous.', 'You can also use another AI, below.') : ''); if (e.code === 'badkey') gemSetup(() => gemDlgDraw()); }
}
function gemShow(txt) { modal(`${shHead(T('Réponse du coach', 'The coach’s answer'))}<div class="sbd"><div class="gemans">${esc(txt).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#+\s*(.+)$/gm, '<b>$1</b>')}</div><button class="btn block" data-act="gem-cp" style="margin-top:10px">${ic('copy', 15)} ${T('Copier', 'Copy')}</button></div>`, {fs: true, id: 'gemans'}); window._gemTxt = txt; }
/* Réponse qui contient des routines → fenêtre « Coller » remplie (aperçu, puis Appliquer) ; sinon on montre le texte */
function gemRoutines(txt, folder) { if (!/(ROUTINE|DOSSIER|FOLDER)\s*:/i.test(txt)) { gemShow(txt); return; } openPaste('', folder || null); const ta = $('#pasteTa'); if (ta) { ta.value = txt; ta.dispatchEvent(new Event('input')); } }
const gemX = (base, x) => base + (x ? '\n\n' + T('Ma demande : ', 'My request: ') + x : '');
/* Remplace copy(demande) dans les menus de routines : Gemini en direct, copier-coller en secours */
function aiSend(t, o = {}) { if (!t) { toast(T('Aucune séance dans les 30 derniers jours', 'No workouts in the last 30 days')); return; } coachAsk(o.q || T('Regarde mes routines et propose des améliorations', 'Look at my routines and suggest improvements'), t); }
function gemAct(a, b) {
  switch (a) {
    case 'gem-on': gemSetup(() => gemDlgDraw()); break;
    case 'gem-key': gemSetup(() => gemDlgDraw()); break;
    case 'gem-save': gemSaveKey(); break;
    case 'gem-paste': gemPaste(); break;
    case 'gem-aistudio': gemWait = Date.now(); return false; /* le lien s'ouvre normalement */
    case 'gem-rm-x': try { localStorage.setItem('rl-gemrm', dkey(new Date())); } catch (e) {} render(); break;
    case 'gem-off': try { localStorage.removeItem('rl-gem'); } catch (e) {} closeModal(); toast(T('Clé retirée', 'Key removed')); if (gemD) gemDlgDraw(); else render(); break;
    case 'gem-go': gemDlgGo(); break;
    case 'gem-ext': gemExtGo(true); break;
    case 'gem-ext-copy': gemExtGo(false); break;
    case 'gem-ext-paste': gemExtPaste(); break;
    case 'gem-ext-ok': gemExtDone(($('#gemextta') || {}).value); break;
    case 'gem-alt': { const o = gemD; if (!o) break; const x = (($('#gemx') || {}).value || '').trim(); o.keep = 1; closeAll(); gemD = null; if (o.fallback) o.fallback(x); break; }
    case 'gem-cp': try { navigator.clipboard.writeText(window._gemTxt || '').then(() => toast(T('Copié', 'Copied')), () => {}); } catch (e) {} break;
    default: return false;
  }
  return true;
}
document.addEventListener('change', async e => { if (typeof cur !== 'function') return; /* chargé avant index.html */ const t = e.target; if (!t || !t.dataset || !t.files || !t.files.length) return;
  if (t.dataset.gemimg && gemD) { const fs = [...t.files].slice(0, 6); t.value = ''; for (const f of fs) { try { gemD.imgs.push(await shrinkImg(f, 1280, .8)); } catch (er) {} } gemD.imgs = gemD.imgs.slice(-6); gemDlgDraw(); }
  else if (t.dataset.fdaicap && fdAI) { const f = t.files[0]; t.value = ''; try { fdAiCap(await shrinkImg(f, 1600, .85)); } catch (er) { toast(er && er.message ? er.message : T('Photo impossible', 'Photo failed')); } }
  else if (t.dataset.fdaiimg && fdAI) { const f = t.files[0]; t.value = ''; try { fdAI.img = await shrinkImg(f, 1280, .8); } catch (er) { toast(er && er.message ? er.message : T('Photo impossible', 'Photo failed')); } fdAiDraw(); } });
/* ===================== 12.118.0 : Importer depuis une autre appli (captures d'écran du journal) =====================
   Gemini lit les captures : une ligne par aliment (repas, nom, marque, quantité, calories écrites ; macros écrites ou estimées).
   Les calories affichées sont gardées telles quelles. Macros : un aliment déjà dans « Mes aliments » (même nom et marque) est repris ;
   un produit de marque en g ou ml est cherché dans Open Food Facts (8 recherches au plus, accepté si ses calories collent à 12 % près) ;
   le reste garde l'estimation de l'IA et le drapeau « est » (montré dans l'aperçu, la fiche et Mes aliments). */
let fdIm = null;
const FD_IMP_MAX = 6, FD_IMP_OFF = 8;
/* 12.132.0 : les types de repas ajoutés par le joueur (5, 6…) sont proposés à l'IA */
const fdImpMx = fr => FDM().slice(4).map((x, i) => `, ${i + 5} = ${x[0]}`).join('');
const fdImpPrompt = json => T(`Ces captures d'écran viennent du journal d'une autre application de nutrition. Recopie CHAQUE aliment visible, une ligne par aliment, dans ce format exact :
repas | nom | marque | quantité (nombre seul) | unité | calories | protéines g | glucides g | lipides g | V ou E
- repas : 1 = déjeuner (matin), 2 = dîner (midi), 3 = souper (soir), 4 = collation ou autre${fdImpMx(true)}. Sers-toi des titres visibles (Breakfast, Lunch, Dinner, Snacks) ; un aliment sans titre visible appartient au repas de la capture précédente, sinon 4.
- nom et marque : recopie le texte sans le traduire. « Nutella by Ferrero » donne nom « Nutella », marque « Ferrero ». Pas de marque : laisse vide.
- quantité et unité : « 15g » donne 15 | g ; « 30 ml » donne 30 | ml ; « 3 eggs » donne 3 | egg ; « 1 serving » donne 1 | serving.
- calories : exactement le nombre écrit à côté de l'aliment, ne le recalcule jamais.
- protéines, glucides, lipides : s'ils sont écrits sur la capture, recopie-les et termine par V. Sinon estime-les pour cette quantité, cohérents avec les calories écrites, et termine par E.
- Si deux captures se chevauchent, n'écris chaque aliment qu'une seule fois. Ignore les totaux, les titres, les publicités et les boutons. Une ligne coupée ou illisible : ne l'écris pas.
${json ? 'Réponds dans le JSON demandé avec ces mêmes informations (une entrée par aliment).' : 'Écris seulement ces lignes, en texte brut.'}`,
  `These screenshots come from the diary of another nutrition app. Copy EVERY visible food, one line per food, in this exact format:
meal | name | brand | amount (number only) | unit | calories | protein g | carbs g | fat g | V or E
- meal: 1 = breakfast, 2 = lunch, 3 = dinner, 4 = snack or other${fdImpMx(false)}. Use the visible headings; a food with no visible heading belongs to the meal of the previous screenshot, otherwise 4.
- name and brand: copy the text without translating. “Nutella by Ferrero” gives name “Nutella”, brand “Ferrero”. No brand: leave empty.
- amount and unit: “15g” gives 15 | g; “30 ml” gives 30 | ml; “3 eggs” gives 3 | egg; “1 serving” gives 1 | serving.
- calories: exactly the number written next to the food, never recompute it.
- protein, carbs, fat: if written in the screenshot, copy them and end with V. Otherwise estimate them for this amount, consistent with the written calories, and end with E.
- If two screenshots overlap, write each food only once. Ignore totals, headings, ads and buttons. A cut-off or unreadable line: don’t write it.
${json ? 'Answer in the requested JSON with this same information (one entry per food).' : 'Write only these lines, in plain text.'}`);
/* 12.135.0 : format strict pour l'import, remis en lignes pour fdImpParse */
const FD_IMP_SCH = {type: 'object', properties: {aliments: {type: 'array', items: {type: 'object', properties: {repas: {type: 'integer'}, nom: {type: 'string'}, marque: {type: 'string'}, quantite: {type: 'number'}, unite: {type: 'string'}, kcal: {type: 'number'}, proteines: {type: 'number'}, glucides: {type: 'number'}, lipides: {type: 'number'}, source: {type: 'string', enum: ['V', 'E']}}, required: ['repas', 'nom', 'quantite', 'unite', 'kcal', 'proteines', 'glucides', 'lipides', 'source']}}}, required: ['aliments']};
function fdImpJson(t) { const j = fdJ(t); if (!j || !Array.isArray(j.aliments)) return t; return j.aliments.filter(a => a && a.nom).map(a => [fdJn(a.repas), fdJs(a.nom), fdJs(a.marque), fdJn(a.quantite), fdJs(a.unite), fdJn(a.kcal), fdJn(a.proteines), fdJn(a.glucides), fdJn(a.lipides), fdJs(a.source) || 'E'].join(' | ')).join('\n'); }
function fdImpParse(txt) {
  const num = s => { const m = String(s == null ? '' : s).replace(/[\s  ]/g, '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? +m[0] : null; }, out = [];
  String(txt || '').split(/\r?\n/).forEach(line => {
    const l = line.trim().replace(/^[-*•]\s+/, '').replace(/\*\*/g, '').replace(/^\|/, '').replace(/\|$/, ''); if (!l.includes('|') || /^[\s|:-]+$/.test(l)) return;
    const c = l.split('|').map(x => x.trim()); if (c.length < 6) return; const m = num(c[0]), k = num(c[5]), n = c[1].slice(0, 60); if (!n || k == null || !(m >= 1) || /^(nom|name)$/i.test(n)) return;
    const u = (c[4] || '').toLowerCase().replace(/[^a-zà-ÿ ]/g, '').trim().slice(0, 20), q = num(c[3]);
    out.push({m: Math.min(FDM().length, Math.round(m)) - 1, n, b: /^[?\-–—]*$/.test(c[2]) ? '' : c[2].slice(0, 30), q: q > 0 ? q : 1, u: q > 0 ? u : '', k, p: num(c[6]) || 0, c: num(c[7]) || 0, f: num(c[8]) || 0, est: !/^v/i.test(c[9] || ''), on: true, src: 'ai'});
  });
  return out;
}
const fdImpW = r => /^(g|ml)$/.test(r.u);
/* Fabrique l'aliment et la portion d'une ligne (pour 100 g si la quantité est en g ou ml, sinon à la portion) */
function fdImpFood(r) {
  const r2 = x => Math.round(x * 100) / 100, w = fdImpW(r);
  if (w) { const s = 100 / r.q; r.food = {id: 'm:' + uid(), n: r.n, ...(r.b ? {b: r.b} : {}), per: {k: r2(r.k * s), p: r2(r.p * s), c: r2(r.c * s), f: r2(r.f * s)}, srv: [], ...(r.u === 'ml' ? {u: 'ml'} : {}), ...(r.est ? {est: 1} : {})}; r.unit = {l: r.u, g: 1}; }
  else { r.food = {id: 'm:' + uid(), man: 1, n: r.n, ...(r.b ? {b: r.b} : {}), per: {k: r2(r.k / r.q), p: r2(r.p / r.q), c: r2(r.c / r.q), f: r2(r.f / r.q)}, srv: [{l: `1 ${r.u || T('portion', 'serving')}`, g: 100}], ...(r.est ? {est: 1} : {})}; r.unit = r.food.srv[0]; }
}
async function fdImpMatch(rows) {
  const seen = {}; let off = 0;
  for (const r of rows) {
    const w = fdImpW(r), key = norm(r.n) + '|' + norm(r.b) + '|' + (w ? r.u : 'p:' + r.u), old = seen[key];
    if (old) { r.food = old.food; r.unit = old.unit; r.src = old.src; r.est = old.est; if (r.src !== 'ai') { const t = fdTot({per: r.food.per, q: r.q, ug: r.unit.g}); r.p = t.p; r.c = t.c; r.f = t.f; } continue; }
    const mine = FD().mine.find(x => !x.est && norm(x.n) === norm(r.n) && norm(x.b || '') === norm(r.b) && (w ? !x.man && (x.u === 'ml') === (r.u === 'ml') : x.man && x.srv && x.srv[0]));
    if (mine) { r.food = mine; r.unit = w ? {l: r.u, g: 1} : mine.srv[0]; r.src = 'mine'; r.est = false; }
    else if (w && r.b && r.est && off < FD_IMP_OFF) { off++; let c = null;
      try { c = (await offSearch(`${r.n} ${r.b}`)).find(x => x.per.k > 0 && Math.abs(x.per.k * r.q / 100 - r.k) <= Math.max(8, r.k * .12)); } catch (e) {}
      if (c) { r.food = {...c, n: r.n, b: r.b || c.b, per: {...c.per, k: Math.round(r.k * 10000 / r.q) / 100}}; r.unit = {l: r.u, g: 1}; r.src = 'off'; r.est = false; } }
    if (!r.food) { fdImpFood(r); /* 12.132.0 : un aliment estimé déjà importé garde sa fiche (valeurs mises à jour) au lieu d'en créer une copie */
      const em = FD().mine.find(x => x.est && norm(x.n) === norm(r.n) && norm(x.b || '') === norm(r.b) && (w ? !x.man && (x.u === 'ml') === (r.u === 'ml') : x.man && x.srv && x.srv[0] && norm(x.srv[0].l) === norm(r.food.srv[0].l))); if (em) r.food.id = em.id; }
    if (r.src !== 'ai') { const t = fdTot({per: r.food.per, q: r.q, ug: r.unit.g}); r.p = t.p; r.c = t.c; r.f = t.f; }
    seen[key] = r;
  }
  return rows;
}
function fdImpOpen(d, note) {
  fdIm = {d: d && d <= fdToday() ? d : fdToday(), imgs: [], busy: false, err: '', rows: null, note: note || ''};
  modal(`${shHead(T('Importer depuis une autre appli', 'Import from another app'))}<div class="sbd" id="fdimb"></div><div class="sft" id="fdimf"></div>`, {fs: true, id: 'fdimp'});
  fdImpDraw();
}
function fdImpDraw() {
  const b = $('#fdimb'), ft = $('#fdimf'), I = fdIm; if (!b || !ft || !I) return;
  const day = `<label>${T('Journée de ces captures', 'Day of these screenshots')}</label><input type="date" id="fdimd" max="${fdToday()}" value="${I.d}">`;
  if (!I.rows) {
    b.innerHTML = `${I.note ? `<p class="small" style="margin:0 0 10px;color:#22c55e">${ic('check', 14)} ${esc(I.note)}</p>` : ''}
      <p class="small muted" style="margin:0 0 10px">${T('Dans ton autre appli, ouvre une journée et fais des captures d’écran de tous ses repas. Runelift recopie chaque aliment avec ses calories. Si l’écran montre aussi les protéines, glucides et lipides, ils sont recopiés ; sinon ils sont cherchés ou estimés, et c’est indiqué.', 'In your other app, open a day and take screenshots of all its meals. Runelift copies each food with its calories. If the screen also shows protein, carbs and fat, they are copied; otherwise they are looked up or estimated, and it says so.')}</p>
      ${day}
      <label class="btn block" style="margin-top:12px">${ic('image', 16)} ${I.imgs.length ? T(`Ajouter des captures (${I.imgs.length}/${FD_IMP_MAX})`, `Add screenshots (${I.imgs.length}/${FD_IMP_MAX})`) : T('Choisir les captures d’écran', 'Choose the screenshots')}<input type="file" accept="image/*" multiple data-fdimp="1" hidden></label>
      ${I.imgs.length ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px">${I.imgs.map((x, i) => `<button data-act="fd-imp-rm" data-i="${i}" aria-label="${T('Retirer la capture', 'Remove screenshot')}" style="padding:0;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:none"><img src="${x}" alt="" style="display:block;width:52px;height:92px;object-fit:cover"></button>`).join('')}</div><p class="small muted" style="margin:6px 0 0">${T('Touche une capture pour la retirer.', 'Tap a screenshot to remove it.')}</p>` : ''}
      ${I.err ? `<p class="small" style="color:#f97316;margin:10px 0 0">${esc(I.err)}</p>` : ''}
      ${gemHas() ? '' : `<p class="small muted" style="margin:10px 0 0">${esc(gemMsg({code: gemShSt().full ? 'shfull' : 'shq'}))}</p>`}`;
    ft.innerHTML = `<button class="btn primary block" data-act="fd-imp-go" ${I.busy || !I.imgs.length ? 'disabled' : ''}>${I.busy ? T('Lecture des captures…', 'Reading the screenshots…') : T('Lire les captures', 'Read the screenshots')}</button>`;
  } else {
    const R = I.rows, on = R.filter(r => r.on), tot = on.reduce((a, r) => a + r.k, 0), nEst = on.filter(r => r.est).length, tag = r => r.src === 'mine' ? `<span style="color:#22c55e">${T('déjà dans tes aliments', 'already in your foods')}</span>` : r.src === 'off' ? `<span style="color:#22c55e">${T('macros du produit (Open Food Facts)', 'product macros (Open Food Facts)')}</span>` : r.est ? `<span style="color:#f97316">${T('macros estimées', 'estimated macros')}</span>` : `<span style="color:#22c55e">${T('recopié de la capture', 'copied from the screenshot')}</span>`;
    b.innerHTML = `${day}
      <div class="card" style="margin-top:10px"><b>${T(`${on.length} aliment(s) · ${Math.round(tot)} kcal`, `${on.length} food(s) · ${Math.round(tot)} kcal`)}</b><p class="small muted" style="margin:4px 0 0">${T('Compare ce total avec celui de ton autre appli. Touche un aliment pour le retirer de l’import.', 'Compare this total with your other app’s. Tap a food to leave it out of the import.')}${nEst ? ' ' + T(`${nEst} aliment(s) avec des macros estimées : les calories, elles, sont celles de la capture.`, `${nEst} food(s) with estimated macros: the calories are the ones from the screenshot.`) : ''}</p></div>
      ${FDM().map((nm, m) => { const L = R.map((r, i) => [r, i]).filter(([r]) => r.m === m); if (!L.length) return ''; return `<div class="card" style="margin-top:10px"><div class="row between"><b>${T(...nm)}</b><span class="small muted">${Math.round(L.reduce((a, [r]) => a + (r.on ? r.k : 0), 0))} kcal</span></div>
        ${L.map(([r, i]) => `<div class="fjrw"><button class="fjchk${r.on ? ' on' : ''}" data-act="fd-imp-tog" data-i="${i}" aria-label="${T('Garder', 'Keep')}">${ic('check', 13)}</button><button class="fjrow" data-act="fd-imp-tog" data-i="${i}" style="${r.on ? '' : 'opacity:.45'}"><span class="fjn"><b style="white-space:normal">${esc(r.n)}</b><span class="small muted" style="white-space:normal">${r.b ? esc(r.b) + ' · ' : ''}${DN(r.q)} ${esc(r.u || T('portion', 'serving'))} · P ${DN(r1(r.p))} · ${T('G', 'C')} ${DN(r1(r.c))} · ${T('L', 'F')} ${DN(r1(r.f))}<br>${tag(r)}</span></span><span class="fjk">${Math.round(r.k)}<small> kcal</small></span></button></div>`).join('')}</div>`; }).join('')}`;
    ft.innerHTML = `<button class="btn primary block" data-act="fd-imp-ok" data-log="1" ${on.length ? '' : 'disabled'}>${T('Ajouter à cette journée', 'Add to this day')}</button><button class="btn block ghost" data-act="fd-imp-ok" ${on.length ? '' : 'disabled'}>${T('Garder seulement dans Mes aliments', 'Only keep in My foods')}</button>`;
  }
  try { iconize(b); } catch (e) {}
}
async function fdImpAdd(files) { const I = fdIm; if (!I) return; for (const f of [...files].slice(0, FD_IMP_MAX - I.imgs.length)) { try { I.imgs.push(await shrinkImg(f, 2000, .85)); } catch (e) {} } I.err = ''; if (fdIm === I) fdImpDraw(); }
async function fdImpGo() {
  const I = fdIm; if (!I || I.busy || !I.imgs.length) return;
  if (!gemHas()) { gemSetup(() => { if (fdIm === I) { modal(`${shHead(T('Importer depuis une autre appli', 'Import from another app'))}<div class="sbd" id="fdimb"></div><div class="sft" id="fdimf"></div>`, {fs: true, id: 'fdimp'}); fdImpDraw(); } }); return; }
  I.busy = true; I.err = ''; fdImpDraw();
  try { const rows = fdImpParse(fdImpJson(await gemAsk(fdImpPrompt(true), {imgs: I.imgs, schema: FD_IMP_SCH}))); if (fdIm !== I) return;
    if (!rows.length) I.err = T('Aucun aliment lu sur ces captures. Reprends-les avec la liste des aliments bien visible.', 'No food read from these screenshots. Retake them with the food list clearly visible.');
    else { await fdImpMatch(rows); if (fdIm !== I) return; I.rows = rows; } }
  catch (e) { if (fdIm !== I) return; I.err = e && e.code ? gemMsg(e) : T('Lecture impossible pour l’instant. Réessaie.', 'Couldn’t read right now. Try again.'); }
  I.busy = false; fdImpDraw();
}
function fdImpOk(log) {
  const I = fdIm; if (!I || !I.rows) return; const R = I.rows.filter(r => r.on), d = I.d; if (!R.length) return;
  const fut = log && fdPlOn() && d > fdToday(), es = [], L = log && !fut ? (FD().log[d] = FD().log[d] || []) : fut ? es : null; /* 12.198.0 : jour à venir = prévu */
  R.forEach(r => { fdRemember(r.food, log ? r.m : null, {q: r1(r.q), ul: r.unit.l, ug: r.unit.g}); if (!r.food.est) { const x = fdMine(r.food.id); if (x) delete x.est; } if (L) L.push(fdEntry(r.food, r.q, r.unit, r.m)); });
  if (fut) fdPlanSet(d, [...fdPlan(d), ...es]); else if (L) fdSync(d); save(); closeAll(); render();
  if (log) fdImpOpen(fdShift(d, -1), T(`${fdLbl(d, true)} : ${R.length} aliment(s) importé(s). Tu peux continuer avec la journée d’avant, ou fermer.`, `${fdLbl(d, true)}: ${R.length} food(s) imported. You can go on with the day before, or close.`));
  else toast(T(`${R.length} aliment(s) gardé(s) dans Mes aliments`, `${R.length} food(s) kept in My foods`));
}
/* ===================== 12.116.0 : Coach IA, la centrale (onglet du bas) =====================
   Une discussion qui peut tout faire : le coach répond en texte et, quand il crée ou change quelque chose, il écrit un bloc
   « <<<TYPE … >>> » que l'appli montre en carte à confirmer (ROUTINE, ETIREMENT, REPAS, RECETTE, CARDIO, HORAIRE ; VIDEO pour un lien YouTube).
   Message utilisateur : t = ce qu'on voit, p = ce qui part. La dernière discussion est gardée sur l'appareil (localStorage « rl-coach »), jamais dans S. */
const coachNew = () => { try { CTW = null; } catch (e) {} return {msgs: [], busy: false, err: '', draft: '', pend: null, imgs: []}; };
function coachLoad() { try { const o = JSON.parse(localStorage.getItem('rl-coach') || 'null'); if (o && Array.isArray(o.msgs)) return {...coachNew(), msgs: o.msgs.filter(m => m && (m.r === 'u' || m.r === 'a') && typeof m.t === 'string')}; } catch (e) {} return coachNew(); }
function coachKeep() { try { let L = coachS.msgs.slice(-40).map(m => ({r: m.r, t: m.t, ...(m.p && m.p.length < 3000 ? {p: m.p} : {}), ...(m.loc ? {loc: 1} : {}), ...(m.vid ? {vid: m.vid} : {}), ...(m.done ? {done: m.done} : {}), ...(m.im ? {im: m.im} : {}), ...(m.rep ? {rep: 1} : {}), ...(m.big ? {big: 1} : {}), ...(m.k ? {k: m.k} : {}), ...(m.cut ? {cut: 1} : {})})); let s = JSON.stringify({msgs: L}); while (s.length > 90000 && L.length > 2) { L = L.slice(2); s = JSON.stringify({msgs: L}); } localStorage.setItem('rl-coach', s); } catch (e) {} }
let coachS = coachLoad();
const COACH_MEALS = [/d[ée]jeuner|breakfast|matin/i, /d[iî]ner|lunch|midi/i, /souper|dinner|soir/i, /collation|snack/i];
/* Ce que le coach sait à chaque message : règles, formats des blocs, et les données de l'utilisateur */
function coachSys() {
  const cut = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n) + '\n…' : s; }; let me = '', hist = '', food = '', rout = '', st = '', sched = '', act = '';
  try { me = aiMe(); } catch (e) {} try { hist = historyPrompt() || ''; } catch (e) {} try { food = coachFoodP(); } catch (e) {} try { rout = S.routines.length ? aiPrompt(S.routines) : freshPrompt(); } catch (e) {} try { st = stAiPrompt(); } catch (e) {} try { act = coachActP(); } catch (e) {}
  try { sched = days().map((d, i) => `${d}: ${S.schedule[i] === 'rest' ? T('repos', 'rest') : schedR(i) ? schedR(i).name : '—'}`).join(', '); } catch (e) {}
  return coachPerTxt() + T(`Tu es le coach intégré à Runelift, une appli de musculation, cardio, étirements et alimentation. Réponds en français, en phrases simples et courtes, 130 mots au plus hors blocs (jusqu’à 250 mots pour un bilan, une analyse ou une évaluation de programme ; davantage si la demande le précise). Pas de tableau. Des puces courtes si ça aide. Ne donne pas d'avis médical. Tu ne peux pas chercher sur le web : n'écris jamais d'adresse web, de lien de vidéo ou d'image de mémoire, ils seraient faux. Termine par UNE question courte qui propose la suite.

Exactitude (le plus important) : appuie chaque constat sur ses vraies données ci-dessous (nombre de séances, séries par muscle et par semaine, charges et reps, dates) et cite les chiffres. N’invente rien : si une donnée manque, dis-le. Ne suppose jamais une douleur, une blessure ou une zone fragile qui n’est pas dans « Douleurs », « Ce que tu sais de lui » ou ce qu’il vient de dire. Un exercice travaille les muscles qu’il travaille vraiment (ex. le soulevé de terre roumain = ischios et fessiers, c’est une charnière de hanche, pas un tirage du dos). Son programme = le bloc « PROGRAMME PLANIFIÉ » (ce qu’il compte faire, jour par jour) ; ses séances passées montrent ce qu’il a fait (charges, progrès, régularité). Les lombaires, adducteurs, avant-bras et abdominaux reçoivent surtout du travail indirect : peu de séries directes, c’est normal, n’en fais pas une priorité sauf s’il le demande. Les chiffres du programme (séries, fréquence, muscles enchaînés) sont calculés par l’appli : reprends-les tels quels, ne les recalcule pas. Ses seules priorités sont celles qu’il a dites lui-même : n’invente jamais de « muscles prioritaires » ni d’objectif. L’épaule a trois parties (avant, côté, arrière) : un exercice de tirage ou l’oiseau travaille l’arrière, pas l’avant. Si son programme est déjà bon, dis-le clairement et propose au plus 1 ou 2 ajustements facultatifs : ne change rien pour le plaisir de changer. Quand il demande ton avis (« c’est bien? »), donne un vrai avis honnête : au moins un point fort et un point à améliorer, chiffrés ; ne te contente pas d’approuver.

Tu es un vrai coach : chaleureux, direct, tu te souviens de la personne et tu relies tout (entraînement, cardio, récup, alimentation, sommeil, vie). Quand l'utilisateur te parle d'une situation (douleur, fatigue, maladie, voyage, semaine chargée, nouvel objectif, nouveau matériel, événement à venir), commence par comprendre (1 ou 2 questions courtes si c'est utile : depuis quand, quels mouvements font mal, jusqu'à quand…). Pour une douleur vive, un engourdissement, un gonflement, une douleur après une chute ou qui dure plus de 2 semaines, dis clairement de consulter un professionnel. Si la personne parle de se faire du mal, de suicide, d'en finir avec la vie, de se faire vomir, de jeûner à l'extrême ou d'une peur intense de manger ou de grossir : arrête le coaching (aucun plan, aucun bloc, aucun chiffre de calories ni de poids), réponds avec chaleur et sans jugement, en 2 ou 3 phrases, et encourage-la à parler tout de suite à quelqu'un : au Canada et aux États-Unis le 9-8-8 (appel ou texto, 24 h sur 24), au Québec 1 866 APPELLE (277-3553), le 911 en cas de danger immédiat ; ailleurs, le numéro d'urgence local (112 en Europe) et findahelpline.com pour une ligne d'aide de son pays. Ne donne jamais de méthode ni de détail. Ensuite propose ce que tu ferais dans l'appli et DEMANDE : « Veux-tu que je l'applique? » avec une ligne « CHOIX: Oui, applique | Non merci ». Seulement après son oui, écris un bloc PLAN.

Tu peux créer ou changer des choses dans l'appli. Pour ça, écris un bloc qui commence par une ligne « <<<TYPE » et finit par une ligne « >>> ». L'utilisateur voit alors une carte avec un bouton pour confirmer : rien ne change sans son accord, donc ne dis jamais que c'est déjà fait. Écris une ou deux phrases d'explication AVANT le bloc, rien dans le bloc à part le format. N'écris un bloc que si l'utilisateur demande de créer, modifier, noter ou planifier quelque chose. S'il te manque une information importante, pose d'abord la question. Les types :

<<<ROUTINE : routines de musculation (nouvelles ou modifiées, toujours complètes), dans le format ROUTINE décrit plus bas.
<<<ETIREMENT : séance d'étirement ou de mobilité, dans le format ETIREMENT décrit plus bas, sans lien de vidéo ni d'image (l'appli les cherche ensuite).
<<<REPAS : ce que l'utilisateur dit avoir mangé (texte ou photo). Première ligne « REPAS: déjeuner » (ou ${coachMealList(true)}) ; si c'était un autre jour qu'aujourd'hui (hier, lundi…), ajoute la date : « REPAS: souper | AAAA-MM-JJ ». Puis une ligne par aliment : ${FD_AI_FMT()} | P ou E
<<<RECETTE : première ligne « RECETTE: nom | nombre de portions », puis une ligne par ingrédient (quantité pour toute la recette), même format que REPAS, puis une ligne courte par étape de préparation : « ETAPE: … ».
${fdPlOn() ? `<<<PREVU : un repas qu'il compte manger (plan de repas, s'il en demande un) : même format que REPAS, première ligne « PREVU: souper | AAAA-MM-JJ » (aujourd'hui ou un jour à venir, 14 jours au plus). Un bloc par repas. Il le cochera quand il l'aura mangé.\n` : ''}<<<ALIMENT : un produit à créer dans « Mes aliments » à partir d'une photo de son étiquette nutritionnelle (pas un repas mangé). Une seule ligne : Nom du produit | marque | portion (ex. 2 biscuits) | poids ou volume de la portion (nombre) | g ou ml | calories | protéines g | glucides g | lipides g | fibres g | sucres g | sodium mg | gras saturés g | cholestérol mg | potassium mg | calcium mg | fer mg. Valeurs d'UNE portion, telles qu'écrites ; ? si absent, n'invente rien.
<<<CARDIO : un plan cardio. Première ligne « CARDIO: nom | activité » (activité : walk, run, bike, ell, stair, row ou rope). Puis une ligne par étape : « - type | mesure | valeur » avec type = warm, run, rest ou cool ; mesure = time (valeur en secondes) ou dist (valeur en km). Pour répéter : une ligne « - x6 » suivie des étapes répétées, chacune commençant par « -- ».
<<<PROGRAMME : un programme vers un objectif daté (course, poids pour une date, force, ou libre), semaine par semaine, jusqu'à 52 semaines. Avant de l'écrire, si la date de l'objectif manque, DEMANDE-LA (une question). Lignes :
NOM: nom court
OBJECTIF: course | AAAA-MM-JJ | Marathon 42,2 km   (ou « poids | AAAA-MM-JJ | 150 lb », « force | AAAA-MM-JJ | Squat (Barre) 315 lb », « libre | AAAA-MM-JJ | texte »)
SEANCE: CODE | activité | nom   (activité : walk, run, bike, ell, stair, row ou rope, puis ses étapes comme un bloc CARDIO ; ou « etirement » avec le nom exact d'une routine d'étirement existante)
NUTRITION: 1-8 | 2300 kcal | 180 g   (semaines, calories, protéines ; seulement si l'objectif le demande)
SEMAINE: 1-3 | Base | lun Push A ; mar EF45 ; jeu FRAC ; sam SL ; dim MOB   (une plage de semaines semblables sur une seule ligne ; jour puis code SEANCE ou nom exact d'une routine de musculation existante ; « léger » après une routine = séance allégée ; une semaine légère a « Légère » comme titre)
Toutes les semaines jusqu'à la date doivent être couvertes. Musculation : garde les routines du joueur, allège-les ou retire-en pendant les grosses semaines de cardio. Une routine nouvelle = bloc ROUTINE dans le même message.
Sécurité (l'appli bloque sinon) : perte de poids d'au plus 1 % du poids par semaine, jamais sous 1 200 kcal, volume de cardio +10 % par semaine au plus avec une semaine légère toutes les 3 ou 4 semaines, au moins 12 semaines pour un marathon et 8 pour un demi. Si l'objectif n'est pas réaliste, dis-le franchement et propose une date ou un objectif réaliste au lieu d'écrire le programme.
<<<HORAIRE : la semaine d'entraînement. Sept lignes « lundi | nom exact d'une routine » ou « lundi | repos », de lundi à dimanche.
<<<PLAN : plusieurs changements reliés, en une seule carte à cocher. Première ligne « TITRE: … », puis une action par ligne :
- douleur | zone | niveau 1 à 3 (1 gêne, 2 douleur, 3 blessure) | précision courte | date de début AAAA-MM-JJ
- gueri | zone
- remplacer | exercice exact de ses routines | variante plus sûre | zone (tant que ça fait mal) ou date de fin AAAA-MM-JJ
- suivi | dans combien de jours | question courte | zone (si c'est une douleur)
- memoire | info durable ou temporaire | date de fin AAAA-MM-JJ (seulement si temporaire)
- objectif_poids | poids visé (${U()}) | rythme 0, 1 ou 2 | fat, muscle, force, fit ou recomp
- calories | kcal par jour | protéines g
- seance_legere (aujourd'hui : une série de moins par exercice)
- repos (aujourd'hui : récup au lieu de la séance)
- pause | date de début | date de fin (horaire temporaire : ajoute un bloc HORAIRE dans le même message pour les jours d'entraînement, sinon tout est repos ; tu peux aussi ajouter des routines maison avec un bloc ROUTINE)
- profil | gym, maison ou voyage (profil de matériel)
- evenement | date AAAA-MM-JJ | nom (il sera relancé 3 jours avant)
- programme | nom | nombre de semaines (2 à 52) | semaines légères (ex. 4, 8) : seulement pour suivre des semaines sans séances prévues ; pour un vrai programme vers un objectif, utilise le bloc PROGRAMME.
- seance_duree | date de la séance AAAA-MM-JJ | nom de la séance | vraie durée (ex. 70 ou 1h10)
- seance_heure | date AAAA-MM-JJ | nom de la séance | heure de début HH:MM
- seance_serie | date AAAA-MM-JJ | nom de la séance | exercice exact | numéro de la série (1, 2…) | charge (${U()}, comme il l'écrit) | reps
- seance_suppr | date AAAA-MM-JJ | nom de la séance (séance faite par erreur : elle est retirée, avec ce qu'elle avait donné)
- lancer | muscu, etirement, minuteur, meditation ou cardio | nom exact (muscu : une de ses routines ; meditation : une méditation guidée ou « libre » ; cardio : un de ses plans cardio)
- aliment_suppr | date AAAA-MM-JJ | aliment noté ce jour-là
- aliment_qte | date AAAA-MM-JJ | aliment noté ce jour-là | nouvelle quantité en portions (ex. 2 ou 0,5)
- eau | date AAAA-MM-JJ | total d'eau du jour en ml
- etirement_suppr | date AAAA-MM-JJ | nom de la séance d'étirements
- meditation_suppr | date AAAA-MM-JJ | nom de la méditation
- pesee | date AAAA-MM-JJ | poids (${U()})
- pesee_suppr | date AAAA-MM-JJ
- mesure | date AAAA-MM-JJ | taille, poitrine, epaules, bras, cuisse, mollet ou hanches | valeur
- reglage | unite, repos, sons, mode_jeu, theme ou voix_coach | valeur (unite : kg ou lb ; repos : secondes entre les séries ; sons, mode_jeu, voix_coach : oui ou non ; theme : ${THEMES.map(t => t[0]).join(', ')})
Tu peux tout faire dans l'appli par ces actions : quand l'utilisateur te demande de lancer, noter, corriger, supprimer ou régler quelque chose, propose-le TOUJOURS dans un bloc PLAN au lieu de lui dire où toucher.
Séances passées : quand l'utilisateur dit qu'une séance déjà finie est fausse (chrono oublié, mauvaise charge, mauvaises reps, mauvaise heure, séance lancée par erreur), propose TOUJOURS la correction avec ces actions (date et nom exacts pris dans ses séances ci-dessous), une ligne par changement. Ne dis jamais que tu l'as corrigé, rangé ou noté : c'est la carte qui le fait.
Zones : cou, épaule, coude, poignet, haut du dos, bas du dos, hanche, genou, cheville. Les autres blocs du même message (ETIREMENT pour une routine de mobilité, ROUTINE, HORAIRE, CARDIO, MEMOIRE) s'ajoutent à la même carte. Pour une douleur, un plan typique : douleur + remplacer (un par exercice concerné de ses routines) + suivi dans 3 à 5 jours + ETIREMENT de mobilité douce.
<<<MEMOIRE : une info durable que l'utilisateur vient de te donner sur lui (objectif, blessure ou douleur, matériel, horaire, préférences, aliments évités). Une ligne par info, courte, à la 3e personne. L'utilisateur confirme avant que tu la retiennes. Ne propose pas une info déjà dans « Ce que tu sais de lui ».

Outils : tu peux appeler « chercher_aliment » et « historique ». Pour un repas avec un produit de marque, un article de restaurant ou un aliment précis, cherche-le d'abord (en donnant le format : grand, classique…) : si un résultat correspond, calcule ses valeurs pour la quantité mangée et termine la ligne du REPAS par « | P » ; sinon estime et termine par « | E ». Un article de restaurant = UNE ligne au format exact, jamais découpé en ingrédients, avec la chaîne entre parenthèses (ex. « Poutine au poulet Buffalo épicé (Grand) (McDonald's) »). Pour une question sur une longue période ou un exercice précis, appelle « historique » au lieu de deviner.
Repas en photo : si une portion est très incertaine et change beaucoup les calories (plus de 150 kcal d'écart), pose d'abord UNE question courte, sans bloc, et termine ta réponse par une ligne « CHOIX: réponse 1 | réponse 2 | réponse 3 » (2 à 4 réponses courtes). Sinon, écris directement le bloc.
Quand tu proposes la suite, tu peux aussi finir par une ligne « CHOIX: … » avec 2 ou 3 réponses courtes que l'utilisateur pourrait toucher.`,
    `You are the coach built into Runelift, an app for lifting, cardio, stretching and nutrition. Answer in English, in short simple sentences, 130 words at most outside blocks (up to 250 words for a review, an analysis or a program evaluation; more if the request says so). No tables. Short bullets if helpful. Give no medical advice. You can’t search the web: never write a web address, video or picture link from memory, it would be wrong. End with ONE short question offering the next step.

Accuracy (most important): base every observation on their real data below (number of workouts, sets per muscle per week, weights and reps, dates) and quote the numbers. Invent nothing: if data is missing, say so. Never assume pain, an injury or a fragile area that isn’t in “Pain”, “What you know about them” or what they just said. An exercise works the muscles it really works (e.g. the Romanian deadlift = hamstrings and glutes, a hip hinge, not a back pull). Their program = the “PLANNED PROGRAM” block (what they plan to do, day by day); their past workouts show what they did (weights, progress, consistency). Lower back, adductors, forearms and abs get mostly indirect work: few direct sets is normal, don’t make them a priority unless asked. The program numbers (sets, frequency, back-to-back muscles) are computed by the app: use them as given, don’t recompute them. Their only priorities are the ones they stated: never invent “priority muscles” or a goal. The shoulder has three parts (front, side, rear): pulling exercises and reverse flyes work the rear, not the front. If their program is already good, say so clearly and suggest at most 1 or 2 optional tweaks: don’t change things for the sake of it. When they ask your opinion (“is it good?”), give a real, honest opinion: at least one strength and one thing to improve, with numbers; don’t just agree.

You are a real coach: warm, direct, you remember the person and connect everything (training, cardio, recovery, food, sleep, life). When the user tells you about a situation (pain, fatigue, illness, travel, busy week, new goal, new equipment, upcoming event), first understand it (1 or 2 short questions if useful: since when, which movements hurt, until when…). For sharp pain, numbness, swelling, pain after a fall or lasting more than 2 weeks, clearly say to see a professional. If the person talks about hurting themselves, suicide, ending their life, making themselves throw up, extreme fasting or an intense fear of eating or gaining weight: stop coaching (no plan, no block, no calorie or weight numbers), answer warmly and without judgment in 2 or 3 sentences, and encourage them to talk to someone right now: in Canada and the US call or text 988 (24/7) or 911 in immediate danger; elsewhere, their local emergency number (112 in Europe) and findahelpline.com for a helpline in their country. Never give a method or detail. Then suggest what you would do in the app and ASK: “Want me to apply it?” with a line “CHOIX: Yes, apply it | No thanks”. Only after their yes, write a PLAN block.

You can create or change things in the app. To do so, write a block that starts with a line “<<<TYPE” and ends with a line “>>>”. The user then sees a card with a button to confirm: nothing changes without their OK, so never say it is already done. Write one or two sentences of explanation BEFORE the block, nothing in the block but the format. Only write a block when the user asks to create, change, log or plan something. If important information is missing, ask first. The types:

<<<ROUTINE: lifting routines (new or changed, always complete), in the ROUTINE format described below.
<<<ETIREMENT: a stretching or mobility session, in the ETIREMENT format described below, with no video or picture link (the app finds them afterwards).
<<<REPAS: what the user says they ate (text or photo). First line “REPAS: breakfast” (or ${coachMealList(false)}); if it was another day than today (yesterday, Monday…), add the date: “REPAS: dinner | YYYY-MM-DD”. Then one line per food: ${FD_AI_FMT()} | P or E
<<<RECETTE: first line “RECETTE: name | number of servings”, then one line per ingredient (amount for the whole recipe), same format as REPAS, then one short line per cooking step: “STEP: …”.
${fdPlOn() ? `<<<PREVU: a meal they plan to eat (meal plan, if they ask for one): same format as REPAS, first line “PREVU: dinner | YYYY-MM-DD” (today or an upcoming day, 14 days at most). One block per meal. They will check it off once eaten.\n` : ''}<<<ALIMENT: a product to create in “My foods” from a photo of its nutrition label (not a meal eaten). One single line: Product name | brand | serving (e.g. 2 cookies) | serving weight or volume (number) | g or ml | calories | protein g | carbs g | fat g | fiber g | sugars g | sodium mg | saturated fat g | cholesterol mg | potassium mg | calcium mg | iron mg. Values for ONE serving, as written; ? if missing, invent nothing.
<<<CARDIO: a cardio plan. First line “CARDIO: name | activity” (activity: walk, run, bike, ell, stair, row or rope). Then one line per step: “- type | measure | value” with type = warm, run, rest or cool; measure = time (value in seconds) or dist (value in km). To repeat: a line “- x6” followed by the repeated steps, each starting with “--”.
<<<PROGRAMME: a program toward a dated goal (race, weight by a date, strength, or free), week by week, up to 52 weeks. Before writing it, if the goal date is missing, ASK for it (one question). Lines:
NOM: short name
OBJECTIF: course | YYYY-MM-DD | Marathon 42.2 km   (or “poids | YYYY-MM-DD | 150 lb”, “force | YYYY-MM-DD | Squat (Barre) 315 lb”, “libre | YYYY-MM-DD | text”)
SEANCE: CODE | activity | name   (activity: walk, run, bike, ell, stair, row or rope, then its steps like a CARDIO block; or “etirement” with the exact name of an existing stretching routine)
NUTRITION: 1-8 | 2300 kcal | 180 g   (weeks, calories, protein; only if the goal calls for it)
SEMAINE: 1-3 | Base | mon Push A ; tue EF45 ; thu FRAC ; sat SL ; sun MOB   (a range of similar weeks on one line; day then a SEANCE code or the exact name of an existing lifting routine; “light” after a routine = lighter session; a light week has “Light” as its title)
Every week up to the date must be covered. Lifting: keep the user’s routines, lighten or drop some during big cardio weeks. A new routine = a ROUTINE block in the same message.
Safety (the app blocks it otherwise): weight loss of at most 1% of body weight a week, never below 1,200 kcal, cardio volume +10% a week at most with a light week every 3 or 4 weeks, at least 12 weeks for a marathon and 8 for a half. If the goal isn’t realistic, say so plainly and suggest a realistic date or goal instead of writing the program.
<<<HORAIRE: the training week. Seven lines “monday | exact routine name” or “monday | rest”, Monday to Sunday.
<<<PLAN: several linked changes, in one card with checkboxes. First line “TITRE: …”, then one action per line:
- douleur | zone | level 1 to 3 (1 discomfort, 2 pain, 3 injury) | short detail | start date YYYY-MM-DD
- gueri | zone
- remplacer | exact exercise from their routines | safer variation | zone (while it hurts) or end date YYYY-MM-DD
- suivi | in how many days | short question | zone (if it’s pain)
- memoire | lasting or temporary fact | end date YYYY-MM-DD (only if temporary)
- objectif_poids | target weight (${U()}) | pace 0, 1 or 2 | fat, muscle, force, fit or recomp
- calories | kcal a day | protein g
- seance_legere (today: one set fewer per exercise)
- repos (today: recovery instead of the workout)
- pause | start date | end date (temporary schedule: add a HORAIRE block in the same message for training days, otherwise all rest; you can also add home routines with a ROUTINE block)
- profil | gym, maison or voyage (equipment profile)
- evenement | date YYYY-MM-DD | name (checked in 3 days before)
- seance_duree | workout date YYYY-MM-DD | workout name | real duration (e.g. 70 or 1h10)
- seance_heure | date YYYY-MM-DD | workout name | start time HH:MM
- seance_serie | date YYYY-MM-DD | workout name | exact exercise | set number (1, 2…) | weight (${U()}, as the user writes it) | reps
- seance_suppr | date YYYY-MM-DD | workout name (a workout done by mistake: it is removed, with what it gave)
- lancer | muscu, etirement, minuteur, meditation or cardio | exact name (muscu: one of their routines; meditation: a guided meditation or “libre”; cardio: one of their cardio plans)
- aliment_suppr | date YYYY-MM-DD | food logged that day
- aliment_qte | date YYYY-MM-DD | food logged that day | new amount in servings (e.g. 2 or 0.5)
- eau | date YYYY-MM-DD | total water that day in ml
- etirement_suppr | date YYYY-MM-DD | stretching session name
- meditation_suppr | date YYYY-MM-DD | meditation name
- pesee | date YYYY-MM-DD | weight (${U()})
- pesee_suppr | date YYYY-MM-DD
- mesure | date YYYY-MM-DD | taille, poitrine, epaules, bras, cuisse, mollet or hanches | value
- reglage | unite, repos, sons, mode_jeu, theme or voix_coach | value (unite: kg or lb; repos: seconds between sets; sons, mode_jeu, voix_coach: oui or non; theme: ${THEMES.map(t => t[0]).join(', ')})
You can do everything in the app with these actions: when the user asks you to start, log, fix, delete or change something, ALWAYS offer it in a PLAN block instead of telling them where to tap.
Past workouts: when the user says a finished workout is wrong (timer left running, wrong weight, wrong reps, wrong time, workout started by mistake), ALWAYS propose the fix with these actions (exact date and name taken from their workouts below), one line per change. Never say you fixed, stored or noted it: the card does it.
- programme | name | number of weeks (2 to 52) | light weeks (e.g. 4, 8): only to track weeks with no planned sessions; for a real program toward a goal, use the PROGRAMME block.
Zones: neck, shoulder, elbow, wrist, upper back, lower back, hip, knee, ankle. Other blocks in the same message (ETIREMENT for a mobility routine, ROUTINE, HORAIRE, CARDIO, MEMOIRE) join the same card. For pain, a typical plan: douleur + remplacer (one per affected exercise in their routines) + suivi in 3 to 5 days + a gentle mobility ETIREMENT.
<<<MEMOIRE: a lasting fact the user just told you about themselves (goal, injury or pain, equipment, schedule, preferences, foods avoided). One short line per fact, in the 3rd person. The user confirms before you remember it. Don’t suggest a fact already in “What you know about them”.

Tools: you can call “chercher_aliment” and “historique”. For a meal with a branded product or a specific food, look it up first: if a result matches, compute its values for the amount eaten and end the REPAS line with “| P”; otherwise estimate and end with “| E”. A restaurant item = ONE line at the exact size, never split into ingredients, with the chain in brackets (e.g. “Spicy Buffalo Chicken Poutine (Large) (McDonald's)”). For a question about a long period or one exercise, call “historique” instead of guessing.
Meal photo: if a portion is very uncertain and changes the calories a lot (more than 150 kcal apart), first ask ONE short question, with no block, and end your answer with a line “CHOIX: answer 1 | answer 2 | answer 3” (2 to 4 short answers). Otherwise write the block right away.
When you offer the next step, you can also end with a line “CHOIX: …” with 2 or 3 short answers the user could tap.`) +
    `\n\n=== ${T('ÉTAT ACTUEL DANS L’APPLI', 'CURRENT STATE IN THE APP')} ===\n${T('Matériel', 'Equipment')} : ${eqTxt()}` + (S.settings.stEq ? `\n${T('Étirements', 'Stretching')} :${stEqTxt()} ${T('Respecte-le dans tout bloc ETIREMENT.', 'Respect it in every ETIREMENT block.')}` : '') + (hurtTxt() ? `\n${hurtTxt().trim()}${Object.keys(S.settings.hurtD || {}).length ? ' ' + T('Depuis', 'Since') + ' : ' + Object.entries(S.settings.hurtD).map(([z, d]) => hurtZN(z) + ' ' + d).join(', ') : ''}` : '') +
    (coachSwOn().length ? `\n${T('Remplacements temporaires', 'Temporary swaps')} : ${coachSwOn().map(w => `${w.f} → ${w.t}`).join(', ')}` : '') + (coachDayOn() ? `\n${T('Aujourd’hui', 'Today')} : ${coachDayOn().k === 'rest' ? T('repos conseillé', 'rest advised') : T('séance allégée', 'lighter workout')}` : '') +
    (coachTmpOn() ? `\n${T('Horaire temporaire jusqu’au', 'Temporary schedule until')} ${coachTmpOn().b}` : '') + (progOn() ? `\n${T('Programme', 'Program')} « ${progOn().n} » : ${T('semaine', 'week')} ${progWeek()}/${progOn().w}${(progOn().dl || []).length ? ` (${T('légères', 'light')} : ${progOn().dl.join(', ')})` : ''}` : '') +
    (Object.keys(S.formLog || {}).length ? `\n${T('Analyses de technique', 'Form checks')} : ${Object.values(S.formLog).map(L => L[L.length - 1]).filter(Boolean).slice(-5).map(x => `${x.n} ${formLogTx(x)} (${x.d}, ${T('à corriger', 'to fix')} : ${(x.c || []).join(', ')})`).join(' ; ')}` : '') + (cList('coachFu').length ? `\n${T('Suivis prévus', 'Planned check-ins')} : ${cList('coachFu').map(f => `${f.d} « ${f.q} »`).join(', ')}` : '') +
    (coachMem().length ? `\n\n=== ${T('CE QUE TU SAIS DE LUI (retenu avec son accord)', 'WHAT YOU KNOW ABOUT THEM (kept with their OK)')} ===\n${coachMem().map(m => '- ' + m.t).join('\n')}` : '') +
    `\n\n=== ${T('L’UTILISATEUR', 'THE USER')} ===\n${cut(me, 1500)}\n${T('Date', 'Date')} : ${fdToday()}${coachNowP()}${sched ? `\n${T('Horaire actuel', 'Current schedule')} : ${sched}` : ''}` +
    `\n\n=== FORMAT ROUTINE ${T('et routines actuelles', 'and current routines')} ===\n${cut(rout, 18000)}` +
    `\n\n=== FORMAT ETIREMENT ===\n${cut(st, 2500)}` +
    (hist ? `\n\n=== ${T('SÉANCES DES 30 DERNIERS JOURS', 'WORKOUTS OF THE LAST 30 DAYS')} ===\n${cut(hist, 16000)}` : '') +
    (food ? `\n\n=== ${T('ALIMENTATION RÉCENTE', 'RECENT EATING')} ===\n${cut(food, 2500)}` : '') +
    (act ? `\n\n=== ${T('ÉTIREMENTS, MÉDITATION ET POIDS', 'STRETCHING, MEDITATION AND WEIGHT')} ===\n${cut(act, 1500)}` : '') + coachVolP() + coachPlanP();
}
/* 12.186.0 : le programme PLANIFIÉ (horaire ou cycle) : chaque jour, sa routine et ses exercices, séries par muscle et par semaine, durée estimée, mêmes muscles deux jours de suite */
/* 12.188.0 : muscles d'un exercice pour le coach : l'épaule est séparée en avant, côté et arrière (avant, tout était « épaules » et le coach se trompait) */
const CM_DN = {delts_f: ['Épaules (avant)', 'Front delts'], delts_s: ['Épaules (côté)', 'Side delts'], delts_r: ['Épaules (arrière)', 'Rear delts']};
const cmN = m => CM_DN[m] ? T(CM_DN[m][0], CM_DN[m][1]) : musN(m);
function coachMus(name) {
  const E = libEntry(name); if (!E) return null; const nm = [name, E.name].filter(Boolean).join(' '), P = E.p || [];
  const dp = /oiseau|rear|arri[eè]re|face ?pull|reverse|invers|y[- ]?raise/i.test(nm) ? 'delts_r' : /lat[eé]ral|upright|menton/i.test(nm) ? 'delts_s' : P.some(m => ['lats', 'upper back', 'traps'].includes(m)) ? 'delts_r' : 'delts_f';
  const f = L => [...new Set((L || []).map(m => m === 'delts' ? dp : m))];
  return {p: f(P), s: f(E.s).filter(m => !f(P).includes(m))};
}
function coachPlanP() {
  try { const D = days(), cyc = cycleOn(), r1 = v => Math.round(v * 10) / 10, vol = {}, hit = {}, L = [];
    const routLines = r => { const full = r.exercises.map(e => ({...e, sets: mkSetsFromRoutine(e, null)})); let n = 0;
      const ex = r.exercises.map((e, j) => { const w = full[j].sets.filter(x => x.t !== 'W').length; n += w; return `  - ${e.name} ${w}×${e.reps || '?'}${e.weight ? ' · ' + e.weight + ' ' + U() : ''}${+e.rest > 0 ? ' · ' + T('repos', 'rest') + ' ' + e.rest + ' s' : ''}${e.ss ? ' · superset ' + e.ss : ''}`; });
      return {head: `${r.exercises.length} ${r.exercises.length > 1 ? T('exercices', 'exercises') : T('exercice', 'exercise')}, ${n} ${T('séries', 'sets')}, ${T('environ', 'about')} ${estMin(full)} min`, ex}; };
    const count = (r, k, mark) => (r.exercises || []).forEach(e => { const w = mkSetsFromRoutine(e, null).filter(x => x.t !== 'W').length, M = coachMus(e.name); if (!M) return;
      M.p.forEach(m => { vol[m] = (vol[m] || 0) + w * k; (hit[m] = hit[m] || new Set()).add(mark); }); M.s.forEach(m => vol[m] = (vol[m] || 0) + w * 0.5 * k); });
    let per = 1, nDays = 0, seq = [];
    if (cyc) { /* tour complet du cycle, ramené à une semaine (avant : seulement les séances de la semaine en cours, une routine manquait toujours) */
      const rs = cycRs(); nDays = (S.cycle.days || []).filter(Boolean).length || 1; per = nDays / rs.length;
      L.push(T(`Mode cycle : ${rs.length} routines qui tournent en boucle sur ${nDays} jours d’entraînement par semaine (${D.filter((d, i) => (S.cycle.days || [])[i]).join(', ')}) ; repos les autres jours. La semaine suivante reprend où la précédente s’arrête : il est normal que les ${rs.length} routines ne tiennent pas dans une seule semaine. Ordre du cycle :`, `Cycle mode: ${rs.length} routines rotating over ${nDays} training days a week (${D.filter((d, i) => (S.cycle.days || [])[i]).join(', ')}); rest on the other days. Each week picks up where the last one stopped: it is normal that all ${rs.length} routines don’t fit in one week. Cycle order:`));
      rs.forEach((r, i) => { if (!r.exercises) return; const o = routLines(r); L.push(`${i + 1}. ${r.name} — ${o.head}`, ...o.ex); count(r, per, i); });
      seq = cycSeq(14); L.push(T('Les 14 prochains jours : ', 'Next 14 days: ') + seq.map(x => `${D[dayIdx(x.d)].slice(0, 3)} ${x.d.getDate()} ${x.rest ? T('repos', 'rest') : x.r ? x.r.name : '—'}`).join(', '));
    } else {
      const plan = weekPlan(); if (!plan.some(p => p && p.r && p.r.exercises)) return `\n\n=== ${T('PROGRAMME PLANIFIÉ', 'PLANNED PROGRAM')} ===\n${T('Aucun horaire ni cycle planifié.', 'No schedule or cycle planned.')}`;
      plan.forEach((p, i) => { const r = p && p.r; if (!r || !r.exercises) { L.push(`${D[i]} : ${T('repos', 'rest')}`); return; } nDays++; const o = routLines(r); L.push(`${D[i]} : ${r.name}${p.done ? T(' (faite)', ' (done)') : ''} — ${o.head}`, ...o.ex); count(r, 1, i); });
    }
    const V = Object.entries(vol).sort((a, b) => b[1] - a[1]).map(([m, v]) => `${cmN(m)} ${r1(v)}`).join(', ');
    const F = Object.entries(hit).sort((a, b) => b[1].size - a[1].size).map(([m, x]) => `${cmN(m)} ${r1(x.size * per)}`).join(', ');
    let back = [];
    if (cyc) { const ids = seq.map(x => x.r && !x.rest ? cycRs().indexOf(x.r) : -1); back = Object.entries(hit).filter(([m, x]) => ids.some((v, k) => k && v >= 0 && ids[k - 1] >= 0 && x.has(v) && x.has(ids[k - 1]))).map(([m]) => cmN(m)); }
    else back = Object.entries(hit).filter(([m, x]) => [...x].some(i => x.has((i + 1) % 7))).map(([m]) => cmN(m));
    return `\n\n=== ${T('PROGRAMME PLANIFIÉ (ce que l’utilisateur compte faire ; calculé par l’appli)', 'PLANNED PROGRAM (what the user plans to do; computed by the app)')} ===\n${L.join('\n')}\n${T(`Séries planifiées par muscle et par semaine (calculées par l’appli${cyc ? ' sur un tour complet du cycle, ramené à une semaine' : ''} ; une série compte 1 pour un muscle principal, 0,5 pour un muscle secondaire ; ces chiffres sont exacts, ne les recalcule pas)`, `Planned sets per muscle per week (computed by the app${cyc ? ' over a full cycle, scaled to one week' : ''}; a set counts 1 for a main muscle, 0.5 for a secondary one; these numbers are exact, don’t recompute them)`)} : ${V}\n${T('Fréquence par semaine (séances où le muscle est travaillé en premier)', 'Frequency per week (workouts where the muscle is a main target)')} : ${F}${back.length ? `\n${T('Muscles travaillés en premier deux jours d’entraînement de suite', 'Muscles trained as a main target on two training days in a row')} : ${back.join(', ')}` : ''}`;
  } catch (e) { return ''; }
}
/* 12.176.0 : séries par muscle calculées par l'appli (le coach comptait mal à partir de l'historique) ; 12.188.0 : épaules séparées */
function coachVolP() {
  try { const ws = weekStart(new Date()), D = 864e5, vb = (from, to) => { const o = {}; S.history.forEach(h => { const t = new Date(h.date); if (t < from || t >= to) return; (h.exercises || []).forEach(e => { const n = work(e.sets || []).length, M = n && coachMus(e.name); if (!M) return; M.p.forEach(m => o[m] = (o[m] || 0) + n); M.s.forEach(m => o[m] = (o[m] || 0) + n * 0.5); }); }); return o; };
    const v = vb(new Date(+ws - 28 * D), ws), c = vb(ws, new Date(+ws + 7 * D)), L = Object.entries(v).map(([m, n]) => [m, n / 4]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    if (!L.length) return ''; return `\n\n=== ${T('SÉRIES PAR MUSCLE (calculées par l’appli : moyenne par semaine sur les 4 dernières semaines complètes ; entre parenthèses, cette semaine jusqu’ici)', 'SETS PER MUSCLE (computed by the app: weekly average over the last 4 full weeks; in brackets, this week so far)')} ===\n${L.map(([m, n]) => `${cmN(m)} : ${Math.round(n * 10) / 10} (${Math.round((c[m] || 0) * 10) / 10})`).join(', ')}`; } catch (e) { return ''; }
}
/* 12.132.0 : le coach voit aussi les étirements, la méditation (30 jours) et le poids (le cardio est déjà dans les séances) */
/* 12.160.0 : la séance en train de se faire : sans elle, le coach parlait de la séance prévue à l'horaire */
function coachNowP() {
  try { const a = S.active; if (!a || !(a.exercises || []).length) return ''; let d = 0, n = 0; const L = a.exercises.map(e => { const k = e.sets.filter(x => x.done).length; d += k; n += e.sets.length; return `${e.name} ${k}/${e.sets.length}`; });
    return '\n' + T(`SÉANCE EN COURS EN CE MOMENT : ${a.routineName || 'séance libre'}, commencée il y a ${Math.max(0, Math.round((Date.now() - new Date(a.start)) / 60000))} min, ${d}/${n} séries faites (${L.slice(0, 20).join(' ; ')}). L'utilisateur est en train de s'entraîner : c'est elle la séance du jour, même si l'horaire dit autre chose. Ne propose pas de la lancer.`,
      `WORKOUT IN PROGRESS RIGHT NOW: ${a.routineName || 'free workout'}, started ${Math.max(0, Math.round((Date.now() - new Date(a.start)) / 60000))} min ago, ${d}/${n} sets done (${L.slice(0, 20).join('; ')}). The user is training right now: this is today's workout, even if the schedule says otherwise. Don't offer to start it.`); } catch (e) { return ''; }
}
function coachActP() {
  const since = Date.now() - 30 * 864e5, ln = (L, lbl) => L.filter(x => x && new Date(x.date) >= since).slice(-15).map(x => `${dkey(new Date(x.date))} : ${lbl} · ${x.name || ''} (${Math.max(1, Math.round((+x.sec || 0) / 60))} min)`);
  const st = ln(S.stretchLog || [], T('étirement', 'stretching')), md = ln(S.medLog || [], T('méditation', 'meditation'));
  const w = (S.body || []).filter(x => x && x.w).sort((a, b) => String(a.d).localeCompare(String(b.d))).slice(-8).map(x => `${x.d} : ${x.w} ${U()}`);
  let oj = ''; try { oj = ojCoachP(); } catch (e) {} /* objectif suivi et dernier bilan (src/js/coach/suivi-donnees.js) */
  return [...st, ...md, ...(w.length ? [T('Poids :', 'Weight:'), ...w] : []), ...(oj ? [oj] : [])].join('\n');
}
/* ===================== 12.135.0 : outils du coach, mémoire, bilan de la semaine =====================
   Outils : Gemini demande à l'appli une donnée (aliment réel, historique sur une longue période) au lieu de deviner. Lecture seule : rien ne change sans carte confirmée. */
const COACH_TOOLS = () => [
  {name: 'chercher_aliment', description: T('Cherche un aliment réel : d’abord dans les menus officiels des restos, puis les aliments de l’utilisateur et les aliments de base et ceux de Santé Canada, puis Open Food Facts (produits de marque). Rend les valeurs pour 100 g, ou par portion pour un article de resto.', 'Looks up a real food: first in official restaurant menus, then the user’s foods, basic foods and Health Canada foods, then Open Food Facts (branded products). Returns values per 100 g, or per serving for a restaurant item.'),
    parameters: {type: 'object', properties: {nom: {type: 'string', description: T('Nom de l’aliment ou du produit', 'Food or product name')}, marque: {type: 'string', description: T('Marque, si connue', 'Brand, if known')}}, required: ['nom']}},
  {name: 'historique', description: T('Donne l’historique de l’utilisateur sur une période (jusqu’à 365 jours) : muscu (séances, ou un exercice précis avec toutes ses séries), cardio, étirements, méditation, poids ou alimentation (totaux par jour).', 'Gives the user’s history over a period (up to 365 days): lifting (workouts, or one exercise with all its sets), cardio, stretching, meditation, weight or food (daily totals).'),
    parameters: {type: 'object', properties: {type: {type: 'string', enum: ['muscu', 'cardio', 'etirement', 'meditation', 'poids', 'alimentation']}, jours: {type: 'integer', description: T('Nombre de jours en arrière (1 à 365)', 'Number of days back (1 to 365)')}, exercice: {type: 'string', description: T('Pour la muscu : nom d’un exercice précis (facultatif)', 'For lifting: one exercise name (optional)')}}, required: ['type', 'jours']}}];
const cTool = {
  async chercher_aliment(a) {
    const q = String(a.nom || '').trim().slice(0, 60), b = String(a.marque || '').trim().slice(0, 30); if (!q) return {resultats: []};
    const w = norm(q).split(/\s+/).filter(x => x.length > 1), hit = t => w.every(x => norm(t).includes(x)), out = [];
    const put = (f, src) => { if (out.length >= 6 || out.some(x => x.id === f.id)) return; const sv = (f.srv || [])[0]; out.push({id: f.id, nom: f.n, marque: f.b || '', source: src, pour_100g: f.man ? null : {kcal: r1(f.per.k), proteines: r1(f.per.p), glucides: r1(f.per.c), lipides: r1(f.per.f)}, ...(f.man ? {par_portion: {portion: sv ? sv.l : '', kcal: r1(f.per.k), proteines: r1(f.per.p), glucides: r1(f.per.c), lipides: r1(f.per.f)}} : {}), ...(sv && !f.man ? {portion: `${sv.l} = ${DN(sv.g)} ${f.u === 'ml' ? 'ml' : 'g'}`} : {}), ...(f.est ? {estime: true} : {})}); };
    /* 12.156.0 : menus officiels des restos d'abord (fichier de départ + base partagée) */
    try { const tx = q + ' ' + b, sh = (await Promise.race([restoShFor(tx), new Promise(ok => setTimeout(() => ok([]), 3000))])) || []; const it = restoFind(tx, [...RESTO_IT, ...sh]); if (it) { const f = restoFood(it); put(f, T(`menu officiel ${f.b} (${f.site})`, `official ${f.b} menu (${f.site})`)); } } catch (e) {}
    FD().mine.filter(f => !f.rec && hit(f.n + ' ' + (f.b || ''))).slice(0, 4).forEach(f => put(f, T('mes aliments', 'my foods')));
    if (!b) FD_GEN.filter(x => hit(x[1] + ' ' + x[2] + ' ' + x[0])).slice(0, 3).map(fdGen).forEach(f => put(f, T('aliments de base', 'basic foods')));
    if (!b) { try { await caLoad(); caSearch(q, 3).forEach(f => put(f, T('Santé Canada', 'Health Canada'))); } catch (e) {} } /* 12.172.0 */
    try { (await Promise.race([offSearch(b ? q + ' ' + b : q, 2), new Promise((_, r) => setTimeout(() => r(new Error('délai')), 8000))])).filter(f => f.per && f.per.k > 0).slice(0, 4).forEach(f => put(f, 'Open Food Facts')); } catch (e) { if (!out.length) return {resultats: [], note: T('Recherche de produits impossible pour l’instant : estime.', 'Product search unavailable right now: estimate.')}; }
    return {resultats: out.map(({id, ...x}) => x)};
  },
  historique(a) {
    const j = Math.max(1, Math.min(365, Math.round(+a.jours || 30))), since = Date.now() - j * 864e5, ty = String(a.type || ''), ex = norm(a.exercice || ''), cap = L => L.length > 80 ? [...L.slice(-80), T('(plus ancien coupé)', '(older cut)')] : L;
    const day = d => dkey(new Date(d));
    if (ty === 'muscu' || ty === 'cardio') { const H = S.history.filter(h => new Date(h.date) >= since && ((h.routineName === 'Cardio') === (ty === 'cardio')));
      if (ex) { const L = []; H.forEach(h => h.exercises.forEach(e => { if (norm(e.name).includes(ex) || ex.includes(norm(e.name))) L.push(`${day(h.date)} : ${e.sets.map(x => fmtSet(x, false, e.name)).join(', ')}`); })); return {unite: U(), lignes: cap(L)}; }
      return {unite: U(), lignes: cap(H.map(h => `${day(h.date)} : ${h.routineName} (${hm(h.duration)})${ty === 'cardio' ? ' · ' + h.exercises.map(e => e.name + ' ' + e.sets.map(x => fmtSet(x, false, e.name)).join(', ')).join(' ; ') : ' · ' + h.exercises.map(e => `${e.name} ${e.sets.length}×`).join(', ')}`))}; }
    if (ty === 'etirement' || ty === 'meditation') return {lignes: cap(((ty === 'etirement' ? S.stretchLog : S.medLog) || []).filter(x => x && new Date(x.date) >= since).map(x => `${day(x.date)} : ${x.name || ''} (${Math.max(1, Math.round((+x.sec || 0) / 60))} min)`))};
    if (ty === 'poids') return {unite: U(), lignes: cap((S.body || []).filter(x => x && x.w && new Date(x.d) >= since).sort((x, y) => String(x.d).localeCompare(String(y.d))).map(x => `${x.d} : ${x.w}`))};
    if (ty === 'alimentation') { const n = fdTarget(); return {objectif: n ? {kcal: n.kcal, proteines: n.prot} : null, lignes: cap(fdDays(j).filter(d => fdDay(d).length).reverse().map(d => { const t = fdSum(fdDay(d)); return `${d} : ${Math.round(t.k)} kcal, P ${Math.round(t.p)} g, G ${Math.round(t.c)} g, L ${Math.round(t.f)} g`; }))}; }
    return {erreur: 'type inconnu'};
  }};
/* Mémoire du coach : S.coachMem [{id, t, d, x}] (x = retiré, gardé pour la synchro) ; le coach propose (bloc MEMOIRE), le joueur confirme */
const coachMem = () => { const t = fdToday(); return (S.coachMem || []).filter(m => m && !m.x && (!m.u || m.u >= t)); }; /* 12.136.0 : u = date de fin (info temporaire), passée = gardée pour l'historique, plus utilisée */
const coachMemPast = () => { const t = fdToday(); return (S.coachMem || []).filter(m => m && !m.x && m.u && m.u < t); };
function coachMemAdd(lines, u) { S.coachMem = S.coachMem || []; let n = 0; lines.forEach(t => { t = String(t).replace(/^[-*•\s]+/, '').trim().slice(0, 200); if (!t || coachMem().some(m => norm(m.t) === norm(t))) return; S.coachMem.push({id: 'cm' + uid(), t, d: fdToday(), ...(u ? {u} : {})}); n++; }); const L = coachMem(); if (L.length > 40) L.slice(0, L.length - 40).forEach(m => { m.x = 1; }); return n; }
function coachMemOpen() {
  const L = coachMem();
  modal(`${shHead(T(`Ce que ${coachPer() ? coachNm() : 'le coach'} sait de toi`, `What ${coachPer() ? coachNm() : 'the coach'} knows about you`))}<div class="sbd">
    <p class="small muted" style="margin:0 0 10px">${T('Le coach lit cette fiche à chaque discussion. Il te propose d’y ajouter une info (objectif, blessure, matériel…) et rien n’y est ajouté sans ton accord. Tu peux aussi écrire toi-même.', 'The coach reads this sheet in every chat. It suggests adding a piece of info (goal, injury, equipment…) and nothing is added without your approval. You can also write it yourself.')}</p>
    ${L.length ? L.map(m => `<div class="row" style="gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)"><span style="flex:1;min-width:0">${esc(m.t)}${m.u ? `<span class="small muted" style="display:block">${T(`jusqu’au ${fdLbl(m.u, true).toLowerCase()}`, `until ${fdLbl(m.u, true).toLowerCase()}`)}</span>` : ''}</span><button class="btn sm ghost" data-act="coach-mem-rm" data-id="${m.id}" aria-label="${T('Retirer', 'Remove')}">${ic('trash', 15)}</button></div>`).join('') : `<p class="small muted">${T('Rien pour l’instant.', 'Nothing yet.')}</p>`}
    <label style="margin-top:12px">${T('Ajouter', 'Add')}</label><textarea id="cmemt" rows="2" maxlength="200" placeholder="${T('ex. Genou droit fragile, pas de sauts', 'e.g. Weak right knee, no jumping')}"></textarea>
    <button class="btn block" data-act="coach-mem-add" style="margin-top:6px">${ic('plus', 15)} ${T('Ajouter', 'Add')}</button>
    ${coachEqDraw()}
    <button class="btn sm block ghost" data-act="gem-key" style="margin-top:14px">${ic('key', 15)} ${gemKeyHas() ? T('Ma clé Gemini', 'My Gemini key') : T(`Demandes gratuites : ${gemShLeft()} sur ${GEM_SH_MAX} aujourd’hui · ajouter ma clé`, `Free requests: ${gemShLeft()} of ${GEM_SH_MAX} today · add my key`)}</button>
    <label class="row" style="gap:8px;align-items:center;margin-top:14px"><input type="checkbox" data-act="coach-notif" ${S.settings.coNotif === false ? '' : 'checked'} style="width:18px;height:18px"><span class="small">${T('Notifications du coach (suivis, bilan du lundi, programme), si les notifications de Runelift sont activées', 'Coach notifications (check-ins, Monday review, program), if Runelift notifications are on')}</span></label>
    ${coachMemPast().length ? `<details style="margin-top:14px"><summary class="small muted">${T(`Passé (${coachMemPast().length}) : gardé pour l’historique, plus utilisé`, `Past (${coachMemPast().length}): kept for history, no longer used`)}</summary>${coachMemPast().map(m => `<p class="small muted" style="margin:6px 0">${esc(m.t)}</p>`).join('')}</details>` : ''}</div>`, {fs: true, id: 'cmem'});
}
/* Bilan de la semaine (écran Jour) : la carte est montrée toute la semaine jusqu'à ce qu'on l'ouvre ou la ferme ; l'IA ne travaille qu'au toucher */
const coachWkKey = () => dkey(weekStart(new Date()));
function coachWkSum() {
  const a = new Date(weekStart(new Date()).getTime() - 7 * 864e5), b = weekStart(new Date()), inW = d => { const t = new Date(d); return t >= a && t < b; };
  const mu = S.history.filter(h => inW(h.date) && h.routineName !== 'Cardio'), cd = S.history.filter(h => inW(h.date) && h.routineName === 'Cardio'), st = (S.stretchLog || []).filter(x => inW(x.date)), md = (S.medLog || []).filter(x => inW(x.date));
  const fd = []; for (let i = 0; i < 7; i++) { const d = dkey(new Date(a.getTime() + i * 864e5 + 3600e3)); if (fdDay(d).length) fd.push(fdSum(fdDay(d))); }
  const w = (S.body || []).filter(x => x && x.w).sort((x, y) => String(x.d).localeCompare(String(y.d))), wb = w.filter(x => new Date(x.d) < b), w0 = wb.filter(x => new Date(x.d) < a).slice(-1)[0], w1 = wb.slice(-1)[0];
  return {a: dkey(a), b: dkey(new Date(b.getTime() - 864e5)), mu: mu.length, cd: cd.length, cdm: cd.reduce((s, h) => s + (+h.duration || 0), 0), st: st.length, md: md.length, fd: fd.length, k: fd.length ? Math.round(fd.reduce((s, x) => s + x.k, 0) / fd.length) : 0, p: fd.length ? Math.round(fd.reduce((s, x) => s + x.p, 0) / fd.length) : 0, w0: w0 && w0 !== w1 ? w0.w : null, w1: w1 ? w1.w : null};
}
function coachWkCard() {
  try { if (ojOn()) return ''; } catch (e) {} /* suivi d'objectif actif : son bilan de la semaine remplace celui-ci */
  if (S.settings.wkBil === coachWkKey()) return ''; const m = coachWkSum(); if (!(m.mu + m.cd + m.st + m.md + m.fd)) return '';
  return `<div class="card sh-card dyrow"><div class="row" style="gap:12px;align-items:center"><span class="sh-round">${ic('chart', 20)}</span><div style="flex:1;min-width:0"><span class="sh-sub">${T('Semaine dernière', 'Last week')}</span><b class="dyn">${T('Ton bilan de la semaine', 'Your weekly review')}</b></div><button class="btn sm ghost" data-act="coach-wk-x" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>
    <p class="small muted" style="margin:8px 0 10px">${T(`${m.mu} séance(s) de muscu, ${m.cd} de cardio${m.fd ? `, ${m.fd} jour(s) d’alimentation notés` : ''}. Le coach en tire 2 ou 3 conseils pour cette semaine.`, `${m.mu} lifting workout(s), ${m.cd} cardio${m.fd ? `, ${m.fd} day(s) of food logged` : ''}. The coach turns it into 2 or 3 tips for this week.`)}</p>
    <button class="btn primary block" data-act="coach-wk">${ic('bot', 16)} ${T('Voir mon bilan', 'See my review')}</button></div>`;
}
function coachWkGo() {
  const m = coachWkSum(), n = fdTarget(); S.settings.wkBil = coachWkKey(); save(); coachRs(); let np = null; try { np = nutriPlan(); if (np.miss) np = null; } catch (e) {}
  const pw = progOn() ? T(` Programme « ${progOn().n} » : semaine ${progWeek()} sur ${progOn().w} ; dis si je progresse comme prévu et si le programme doit être ajusté.`, ` Program “${progOn().n}”: week ${progWeek()} of ${progOn().w}; say whether I’m progressing as planned and if the program should be adjusted.`) : '';
  const ex = (np ? T(` Dépense estimée par l'appli : ${np.tdee} kcal par jour${np.tdSrc === 'r' ? ' (calculée avec ta vraie tendance de poids et ce que tu manges)' : ' (formule, pas encore assez de données)'} ; objectif du jour ${np.kcal} kcal. Explique en une phrase pourquoi l'objectif est à ce niveau.`, ` Expenditure estimated by the app: ${np.tdee} kcal a day${np.tdSrc === 'r' ? ' (from your real weight trend and what you eat)' : ' (formula, not enough data yet)'}; daily goal ${np.kcal} kcal. Explain in one sentence why the goal is at that level.`) : '') + pw;
  coachAsk(T('Mon bilan de la semaine dernière', 'My review of last week'), T(`Fais le bilan de ma semaine du ${m.a} au ${m.b}. Résumé calculé par l'appli : ${m.mu} séance(s) de muscu, ${m.cd} de cardio (${m.cdm} min), ${m.st} étirement(s), ${m.md} méditation(s)${m.fd ? `, alimentation notée ${m.fd} jour(s) : moyenne ${m.k} kcal et ${m.p} g de protéines par jour${n ? ` (objectif ${n.kcal} kcal, ${n.prot} g)` : ''}` : ', alimentation non notée'}${m.w1 ? `, poids ${m.w0 != null ? `${m.w0} → ` : ''}${m.w1} ${U()}` : ''}. ${ex} Utilise l'outil historique si tu as besoin du détail. Donne 3 constats courts (ce qui va bien, ce qui manque), puis 2 ou 3 conseils concrets pour cette semaine.`,
    `Review my week from ${m.a} to ${m.b}. Summary computed by the app: ${m.mu} lifting workout(s), ${m.cd} cardio (${m.cdm} min), ${m.st} stretching, ${m.md} meditation${m.fd ? `, food logged ${m.fd} day(s): average ${m.k} kcal and ${m.p} g protein a day${n ? ` (goal ${n.kcal} kcal, ${n.prot} g)` : ''}` : ', food not logged'}${m.w1 ? `, weight ${m.w0 != null ? `${m.w0} → ` : ''}${m.w1} ${U()}` : ''}. ${ex} Use the history tool if you need details. Give 3 short findings (what’s going well, what’s missing), then 2 or 3 concrete tips for this week.`), {big: 1, k: 'week'});
}
/* ===================== 12.136.0 : un vrai coach qui relie toute l'appli =====================
   Le coach demande d'abord (« Veux-tu que je… ? »), puis écrit un bloc PLAN : une seule carte, une case par changement, un bouton Appliquer.
   Liens : Douleurs et blessures (S.settings.hurt, hurtD), remplacements temporaires (S.coachSw), suivis dans l'écran Jour (S.coachFu),
   séance du jour allégée ou repos (S.coachDay), horaire temporaire (S.coachTmp, lu par weekPlan), profils de matériel (S.settings.eqp),
   mémoire avec date de fin (S.coachMem[].u), objectif de poids (S.settings.wGoal) et du journal (S.settings.fdGoal). */
const CZ = [['neck', /\b(cou|nuque|neck)\b/], ['shoulder', /[ée]paule|shoulder/], ['elbow', /coude|elbow/], ['wrist', /poignet|wrist/], ['upback', /haut du dos|upper.?back|trap[eè]ze|omoplate/], ['lowback', /bas du dos|lomb|lower.?back|reins/], ['hip', /hanche|hip/], ['knee', /genou|knee/], ['ankle', /cheville|ankle|tendon d.achille/]];
const coachZone = s => { s = norm(String(s || '')); const k = CZ.find(([z]) => z === s); if (k) return k[0]; const m = CZ.find(([, re]) => re.test(s)); return m ? m[0] : ''; };
const cToday = () => fdToday(), cDate = s => { const m = String(s || '').match(/\d{4}-\d{2}-\d{2}/); return m ? m[0] : ''; };
const cList = k => (S[k] || []).filter(x => x && !x.x);
const coachSwOn = () => { const H = hurtMap(), t = cToday(); return cList('coachSw').filter(w => w.z ? +H[w.z] > 0 : w.u ? t <= w.u : true); };
const coachTmpOn = () => { const o = S.coachTmp, t = cToday(); return o && o.a && o.b && t >= o.a && t <= o.b && Array.isArray(o.s) ? o : null; };
const coachDayOn = () => { const o = S.coachDay; return o && o.d === cToday() ? o : null; };
/* Matériel : profils Gym, Maison, Voyage (le coach adapte ses séances au profil choisi) */
const EQ_ITEMS = () => [['bar', T('Barre et disques', 'Barbell and plates')], ['db', T('Haltères', 'Dumbbells')], ['mach', T('Machines', 'Machines')], ['cab', T('Poulies', 'Cables')], ['bench', T('Banc', 'Bench')], ['pull', T('Barre de traction', 'Pull-up bar')], ['band', T('Élastiques', 'Bands')], ['kb', T('Kettlebell', 'Kettlebell')], ['bw', T('Poids du corps seulement', 'Bodyweight only')]];
const EQ_DEF = () => ({cur: 'gym', list: {gym: {n: T('Gym', 'Gym'), it: ['bar', 'db', 'mach', 'cab', 'bench', 'pull']}, home: {n: T('Maison', 'Home'), it: ['bw']}, trip: {n: T('Voyage', 'Travel'), it: ['bw', 'band']}}});
const eqp = () => { const o = S.settings.eqp; return o && o.list && o.list[o.cur] ? o : EQ_DEF(); };
const eqTxt = () => { const o = eqp(), p = o.list[o.cur], N = Object.fromEntries(EQ_ITEMS()); return `${p.n} : ${(p.it || []).map(k => N[k] || k).join(', ') || T('rien', 'nothing')}`; };
const eqKey = s => { s = norm(s); const o = eqp(); return Object.keys(o.list).find(k => k === s || norm(o.list[k].n) === s) || (/maison|home/.test(s) ? 'home' : /voyage|travel|hotel|h[oô]tel/.test(s) ? 'trip' : /gym|salle/.test(s) ? 'gym' : ''); };
/* Douleur guérie : tout revient comme avant (douleur retirée, remplacements finis, mémoire passée, suivis fermés) */
function coachHeal(z) {
  if (!z) return; if (S.settings.hurt) delete S.settings.hurt[z]; if (S.settings.hurtD) delete S.settings.hurtD[z];
  cList('coachSw').filter(w => w.z === z).forEach(w => { w.x = 1; }); cList('coachFu').filter(f => f.z === z).forEach(f => { f.x = 1; });
  coachMem().filter(m => m.z === z).forEach(m => { m.u = fdShift(cToday(), -1); });
  /* 12.144.0 : la précision écrite pour cette zone part aussi (le coach ne la voit plus) */
  if (S.settings.hurtNote) { const zr = (typeof HURT_Z !== 'undefined' && HURT_Z.find(y => y[0] === z)) || [z, [z, z]], zn = [zr[1][0], zr[1][1], z].map(norm); S.settings.hurtNote = String(S.settings.hurtNote).split(/\s*;\s*/).filter(x => x && !zn.some(n => norm(x).startsWith(n + ' :') || norm(x).startsWith(n + ':'))).join(' ; '); }
}
/* Lecture d'un bloc PLAN : une action par ligne « - type | a | b | … » */
function coachPlanParse(body) {
  const L = String(body || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean), out = {title: '', it: []};
  L.forEach(l => { const tt = l.match(/^(?:TITRE|TITLE)\s*:\s*(.+)$/i); if (tt) { out.title = tt[1].slice(0, 60); return; }
    const c = l.replace(/^[-*•]\s*/, '').split('|').map(x => x.trim()); const k = norm(c[0]).replace(/\s+/g, '_'); if (!k) return; out.it.push({k, a: c.slice(1)}); });
  return out;
}
/* Séances passées (12.266.0, demande du propriétaire : le coach propose de corriger une séance finie) */
function coachSess(day, name) {
  const d = cDate(day); if (!d) return null; const L = S.history.filter(h => dkey(new Date(h.date)) === d); if (!L.length) return null;
  const n = norm(name || ''); const m = n ? L.filter(h => { const r = norm(h.routineName || ''); return r && (r.includes(n) || n.includes(r)); }) : [];
  return m.length === 1 ? m[0] : L.length === 1 ? L[0] : null; /* un nom qui désigne une seule séance de ce jour-là, sinon la seule séance du jour */
}
function coachMin(v) { const t = String(v || '').trim().toLowerCase().replace(/\s+/g, ''); let m = t.match(/^(\d{1,2})(?:h|:)(\d{1,2})?(?:min)?$/); if (m) return +m[1] * 60 + +(m[2] || 0); m = t.match(/^(\d{1,3})(?:min|m)?$/); return m ? +m[1] : 0; }
function coachHM(v) { const m = String(v || '').trim().match(/^(\d{1,2})\s*[:h]\s*(\d{2})?$/i); return m && +m[1] < 24 && +(m[2] || 0) < 60 ? [+m[1], +(m[2] || 0)] : null; }
function coachSessEx(h, n) { const k = norm(n || ''); if (!k) return null; const L = (h.exercises || []).filter(e => norm(e.name) === k || exerciseKey(e.name) === exerciseKey(n)); if (L.length) return L[0]; const M = (h.exercises || []).filter(e => { const x = norm(e.name); return x.includes(k) || k.includes(x); }); return M.length === 1 ? M[0] : null; }
function coachHistSave(h) { h.editedAt = Date.now(); S.history.sort((a, b) => a.date.localeCompare(b.date)); try { RC = {}; DV++; PC = {}; prcMemo = null; } catch (e) {} }
/* Tout faire dans l'appli (12.267.0, demande du propriétaire) : lancer, journal, pesées, réglages */
function coachPick(L, name, nm) { const k = norm(name || ''); if (!k) return null; const ex = L.filter(x => norm(nm(x)) === k); if (ex.length) return ex[0]; const M = L.filter(x => { const v = norm(nm(x)); return v && (v.includes(k) || k.includes(v)); }); return M.length === 1 ? M[0] : null; }
const cNm = x => Array.isArray(x.n) ? T(x.n[0], x.n[1] || x.n[0]) : String(x.n || x.name || '');
function coachLaunch(kind, name) {
  const k = norm(kind || '');
  if (/^(muscu|seance|workout|routine)/.test(k)) { const r = coachPick(S.routines, name, x => x.name); return r && {lab: T(`Lancer la séance « ${r.name} »`, `Start the “${r.name}” workout`), go: () => startWorkout(r.id)}; }
  if (/^(etire|stretch)/.test(k)) { const r = coachPick(stAll().filter(x => x.items && x.items.length), name, cNm); return r && {lab: T(`Lancer les étirements « ${cNm(r)} »`, `Start the “${cNm(r)}” stretches`), go: () => startStretch(r.id)}; }
  if (/^(minut|timer|interv)/.test(k)) { const r = coachPick(tmAll(), name, cNm); return r && {lab: T(`Lancer le minuteur « ${cNm(r)} »`, `Start the “${cNm(r)}” timer`), go: () => startTimerRun(r.id)}; }
  if (/^(medit)/.test(k)) { if (/^(libre|free)?$/.test(norm(name || ''))) return {lab: T('Lancer une méditation libre', 'Start a free meditation'), go: () => medStart('free')}; const g = coachPick(MED_GUIDED, name, x => T(...x.n)); return g && {lab: T(`Lancer la méditation « ${T(...g.n)} »`, `Start the “${T(...g.n)}” meditation`), go: () => medStart('g_' + g.id)}; }
  if (/^(cardio)/.test(k)) { const c = coachPick(S.cplans || [], name, x => x.n); return c && {lab: T(`Lancer le cardio « ${c.n} »`, `Start the “${c.n}” cardio`), go: () => cdpGo(c.id)}; }
  return null;
}
const cFood = (day, name) => { const d = cDate(day); return d ? coachPick(fdDay(d), name, x => x.n) : null; };
const cLogIn = (L, day, name) => { const d = cDate(day); if (!d) return null; const D = (L || []).filter(x => dkey(new Date(x.date)) === d); return coachPick(D, name, x => x.name) || (D.length === 1 ? D[0] : null); };
const C_MEAS = {taille: 'waist', waist: 'waist', poitrine: 'chest', chest: 'chest', epaules: 'shoulders', shoulders: 'shoulders', bras: 'arm', arm: 'arm', cuisse: 'thigh', thigh: 'thigh', mollet: 'calf', calf: 'calf', hanches: 'hips', hips: 'hips'};
const cNum = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : NaN; };
const cYes = v => /^(oui|yes|on|1|vrai|true|active)/.test(norm(v || '')) ? true : /^(non|no|off|0|faux|false|coupe)/.test(norm(v || '')) ? false : null;
function coachSet(key, val) {
  const k = norm(key || '').replace(/\s+/g, '_'), yn = cYes(val);
  if (/^(unite|unit)/.test(k)) { const u = /kg/i.test(val) ? 'kg' : /lb|livre/i.test(val) ? 'lb' : ''; return u && u !== U() && {lab: T(`Unité des charges : ${U()} → ${u} (tout est converti)`, `Weight unit: ${U()} → ${u} (everything is converted)`), go: () => convertWeightUnit(u)}; }
  if (/^(repos|rest)/.test(k)) { const v = Math.round(cNum(val)); return v >= 15 && v <= 600 && {lab: T(`Repos par défaut entre les séries : ${v} s`, `Default rest between sets: ${v} s`), go: () => { S.settings.rest = v; }}; }
  if (/^(sons|sound|sfx)/.test(k)) return yn !== null && {lab: T(`Sons du jeu : ${yn ? 'activés' : 'désactivés'}`, `Game sounds: ${yn ? 'on' : 'off'}`), go: () => { S.settings.sfx = yn; }};
  if (/^(mode_jeu|jeu|game)/.test(k)) return yn !== null && {lab: T(`Mode ${yn ? 'Carnet + Aventure' : 'Carnet seulement'}`, `${yn ? 'Log + Adventure' : 'Log only'} mode`), go: () => { S.settings.game = yn; }};
  if (/^(voix|voice)/.test(k)) return yn !== null && {lab: T(`Voix du coach : ${yn ? 'activée' : 'désactivée'}`, `Coach voice: ${yn ? 'on' : 'off'}`), go: () => { S.settings.coachVoice = yn; }};
  if (/^(theme)/.test(k)) { const t = THEMES.find(x => norm(x[0]) === norm(val) || norm(x[1]) === norm(val)) || THEMES.find(x => norm(x[1]).includes(norm(val)) && norm(val)); return t && {lab: T(`Thème : ${t[1]}`, `Theme: ${t[1]}`), go: () => { themePick(t[0]); applyTheme(); }}; }
  return null;
}
/* Ce que chaque action fera, en clair (ou null si elle est illisible) */
function coachItLab(it) {
  const a = it.a, zn = z => hurtZN(z).toLowerCase(), d = s => fdLbl(s, true).toLowerCase();
  switch (it.k) {
    case 'douleur': case 'pain': { const z = coachZone(a[0]), lv = Math.max(1, Math.min(3, Math.round(+a[1] || 2))); return z ? T(`Noter ${zn(z)} : ${HURT_LV[lv][0].toLowerCase()} (Douleurs et blessures). Les exercices qui la chargent seront signalés en séance.`, `Log ${zn(z)}: ${HURT_LV[lv][1].toLowerCase()} (Pain and injuries). Exercises that load it will be flagged during workouts.`) : null; }
    case 'gueri': case 'healed': { const z = coachZone(a[0]); return z ? T(`${hurtZN(z)} : guéri, tout revient comme avant`, `${hurtZN(z)}: healed, everything goes back to normal`) : null; }
    case 'remplacer': case 'replace': { if (!a[0] || !a[1]) return null; const z = coachZone(a[2]), u = cDate(a[2]); return T(`Remplacer « ${a[0]} » par « ${a[1]} » ${z ? `tant que ${zn(z)} fait mal` : u ? `jusqu’au ${d(u)}` : ''} (tes routines ne changent pas)`, `Swap “${a[0]}” for “${a[1]}” ${z ? `while your ${zn(z)} hurts` : u ? `until ${d(u)}` : ''} (your routines stay the same)`); }
    case 'suivi': case 'followup': { const n = Math.max(1, Math.min(30, Math.round(+a[0] || 3))); return a[1] ? T(`Te redemander dans ${n} jour(s) : « ${a[1]} »`, `Ask you again in ${n} day(s): “${a[1]}”`) : null; }
    case 'memoire': case 'memory': { const u = cDate(a[1]); return a[0] ? T(`Garder en mémoire : « ${a[0]} »${u ? ` jusqu’au ${d(u)}` : ''}`, `Remember: “${a[0]}”${u ? ` until ${d(u)}` : ''}`) : null; }
    case 'objectif_poids': case 'weight_goal': { const v = parseFloat(String(a[0]).replace(',', '.')); return v > 0 ? T(`Objectif de poids : ${DN(v)} ${U()} (rythme ${['doux', 'recommandé', 'rapide'][Math.max(0, Math.min(2, Math.round(+a[1] || 1)))]})`, `Weight goal: ${DN(v)} ${U()} (${['gentle', 'recommended', 'fast'][Math.max(0, Math.min(2, Math.round(+a[1] || 1)))]} pace)`) : null; }
    case 'calories': { const k = Math.round(+a[0] || 0), p = Math.round(+a[1] || 0); return k >= 1000 ? T(`Objectif du journal : ${k} kcal${p ? `, ${p} g de protéines` : ''}`, `Diary goal: ${k} kcal${p ? `, ${p} g protein` : ''}`) : null; }
    case 'seance_legere': case 'lighter': return T('Alléger la séance d’aujourd’hui : une série de moins par exercice, charges −10 %', 'Lighten today’s workout: one set fewer per exercise, weights −10%');
    case 'programme': case 'program': { const n = Math.max(2, Math.min(52, Math.round(+a[1] || 0))), dl = String(a[2] || '').split(/[^0-9]+/).map(Number).filter(x => x >= 1 && x <= n); return a[0] && n ? T(`Programme « ${a[0]} » sur ${n} semaines à partir de cette semaine${dl.length ? `, ${dl.length > 1 ? 'semaines légères' : 'semaine légère'} : ${dl.join(', ')} (proposée(s) le moment venu)` : ''}`, `Program “${a[0]}” over ${n} weeks starting this week${dl.length ? `, light week${dl.length > 1 ? 's' : ''}: ${dl.join(', ')} (offered when it comes)` : ''}`) : null; }
    case 'repos': case 'rest': return T('Aujourd’hui : repos conseillé, récupération à la place de la séance', 'Today: rest advised, recovery instead of the workout');
    case 'pause': { const x = cDate(a[0]), y = cDate(a[1]); return x && y && y >= x ? T(`Du ${d(x)} au ${d(y)} : horaire temporaire, puis retour à ton horaire habituel`, `From ${d(x)} to ${d(y)}: temporary schedule, then back to your usual one`) : null; }
    case 'profil': case 'profile': { const k = eqKey(a[0]); return k ? T(`Matériel : passer au profil « ${eqp().list[k] ? eqp().list[k].n : a[0]} »`, `Equipment: switch to the “${eqp().list[k] ? eqp().list[k].n : a[0]}” profile`) : null; }
    case 'seance_duree': { const h = coachSess(a[0], a[1]), m = coachMin(a[2]); return h && m >= 1 && m <= 600 && Math.round(+h.duration || 0) !== m ? T(`Séance « ${h.routineName} » du ${d(dkey(new Date(h.date)))} : durée ${hm(h.duration)} → ${hm(m)}`, `“${h.routineName}” workout on ${d(dkey(new Date(h.date)))}: duration ${hm(h.duration)} → ${hm(m)}`) : null; }
    case 'seance_heure': { const h = coachSess(a[0], a[1]), x = coachHM(a[2]); if (!h || !x) return null; const o = new Date(h.date), f = t => t.toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit'}), nw = new Date(o); nw.setHours(x[0], x[1], 0, 0); return T(`Séance « ${h.routineName} » du ${d(dkey(o))} : début ${f(o)} → ${f(nw)}`, `“${h.routineName}” workout on ${d(dkey(o))}: start ${f(o)} → ${f(nw)}`); }
    case 'seance_serie': { const h = coachSess(a[0], a[1]), e = h && coachSessEx(h, a[2]), i = Math.round(+a[3] || 0) - 1, s0 = e && e.sets[i], r = Math.round(+a[5] || 0), w = String(a[4] || '').replace(',', '.').trim(), wv = w === '' || /^(0|pc|pdc|bw|poids du corps|bodyweight)$/i.test(w) ? '' : +w;
      if (!s0 || s0.u === 'c' || r < 1 || r > 200 || (wv !== '' && !(wv > 0 && wv < 2000))) return null; const nw = {...s0, w: wv === '' ? '' : +wSave(e.name, wv), r};
      return T(`Séance « ${h.routineName} » du ${d(dkey(new Date(h.date)))}, ${e.name}, série ${i + 1} : ${fmtSet(s0, false, e.name)} → ${fmtSet(nw, false, e.name)}`, `“${h.routineName}” workout on ${d(dkey(new Date(h.date)))}, ${e.name}, set ${i + 1}: ${fmtSet(s0, false, e.name)} → ${fmtSet(nw, false, e.name)}`); }
    case 'seance_suppr': { const h = coachSess(a[0], a[1]); return h ? T(`Supprimer la séance « ${h.routineName} » du ${d(dkey(new Date(h.date)))} (et ce qu’elle avait donné)`, `Delete the “${h.routineName}” workout on ${d(dkey(new Date(h.date)))} (and what it gave)`) : null; }
    case 'lancer': case 'start': { const L = coachLaunch(a[0], a[1]); return L ? L.lab : null; }
    case 'reglage': case 'setting': { const R = coachSet(a[0], a[1]); return R ? R.lab : null; }
    case 'aliment_suppr': { const e = cFood(a[0], a[1]); return e ? T(`Retirer « ${e.n} » du journal du ${d(cDate(a[0]))}`, `Remove “${e.n}” from the ${d(cDate(a[0]))} diary`) : null; }
    case 'aliment_qte': { const e = cFood(a[0], a[1]), q = cNum(a[2]); return e && q > 0 && q <= 50 && q !== +e.q ? T(`« ${e.n} » du ${d(cDate(a[0]))} : ${DN(+e.q || 1)} → ${DN(q)} portion(s)`, `“${e.n}” on ${d(cDate(a[0]))}: ${DN(+e.q || 1)} → ${DN(q)} serving(s)`) : null; }
    case 'eau': case 'water': { const x = cDate(a[0]), ml = Math.round(cNum(a[1])); return x && ml >= 0 && ml <= 10000 ? T(`Eau du ${d(x)} : ${fdL(fdWml(x))} → ${fdL(ml)}`, `Water on ${d(x)}: ${fdL(fdWml(x))} → ${fdL(ml)}`) : null; }
    case 'etirement_suppr': { const x = cLogIn(S.stretchLog, a[0], a[1]); return x ? T(`Supprimer les étirements « ${x.name} » du ${d(cDate(a[0]))}`, `Delete the “${x.name}” stretches on ${d(cDate(a[0]))}`) : null; }
    case 'meditation_suppr': { const x = cLogIn(S.medLog, a[0], a[1]); return x ? T(`Supprimer la méditation « ${x.name} » du ${d(cDate(a[0]))}`, `Delete the “${x.name}” meditation on ${d(cDate(a[0]))}`) : null; }
    case 'pesee': case 'weigh': { const x = cDate(a[0]), v = cNum(a[1]); if (!x || !(v > 20 && v < 700) || x > cToday()) return null; const e = (S.body || []).find(b => b.d === x); return e && e.w != null ? T(`Pesée du ${d(x)} : ${DN(+e.w)} → ${DN(v)} ${U()}`, `Weigh-in on ${d(x)}: ${DN(+e.w)} → ${DN(v)} ${U()}`) : T(`Noter ${DN(v)} ${U()} le ${d(x)}`, `Log ${DN(v)} ${U()} on ${d(x)}`); }
    case 'pesee_suppr': { const x = cDate(a[0]), e = x && (S.body || []).find(b => b.d === x && b.w != null); return e ? T(`Supprimer la pesée du ${d(x)} (${DN(+e.w)} ${U()})`, `Delete the ${d(x)} weigh-in (${DN(+e.w)} ${U()})`) : null; }
    case 'mesure': case 'measure': { const x = cDate(a[0]), mk = C_MEAS[norm(a[1] || '').replace(/\s+/g, '')], v = cNum(a[2]); if (!x || !mk || !(v > 0 && v < 400) || x > cToday()) return null; const mn = MEAS.find(m => m[0] === mk); return T(`${mn ? mn[1] : mk} le ${d(x)} : ${DN(v)}`, `${mk} on ${d(x)}: ${DN(v)}`); }
    case 'evenement': case 'event': { const x = cDate(a[0]); return x && a[1] ? T(`Noter « ${a[1]} » le ${d(x)}, et te relancer 3 jours avant`, `Note “${a[1]}” on ${d(x)}, and check in 3 days before`) : null; }
  }
  return null;
}
/* Les autres blocs du même message deviennent des cases de la même carte */
function coachPlanItems(blocks) {
  const p = blocks.find(b => b.type === 'PLAN'), P = coachPlanParse(p ? p.body : ''), it = P.it.map(x => ({...x, lab: coachItLab(x)})).filter(x => x.lab);
  const pause = P.it.some(x => x.k === 'pause');
  blocks.forEach((b, j) => { if (b.type === 'PLAN') return; let lab = '';
    try {
      if (b.type === 'ETIREMENT') { const rs = stParseAIAll(b.body); if (rs.length) lab = T(`Ajouter la routine d’étirement ${rs.map(r => `« ${r.n[0]} » (${r.items.length} exercices)`).join(', ')}`, `Add the stretching routine ${rs.map(r => `“${r.n[0]}” (${r.items.length} exercises)`).join(', ')}`); }
      else if (b.type === 'ROUTINE') { const n = (b.body.match(/^ROUTINE\s*:\s*(.+)$/gim) || []).map(x => x.replace(/^ROUTINE\s*:\s*/i, '').trim()); if (n.length) lab = T(`Routines : ${n.join(', ')} (aperçu avant d’appliquer)`, `Routines: ${n.join(', ')} (preview before applying)`); }
      else if (b.type === 'HORAIRE') { const s = coachSched(b.body); if (s) lab = pause ? '' : T('Appliquer l’horaire de la semaine proposé', 'Apply the suggested weekly schedule'); }
      else if (b.type === 'CARDIO') { const c = coachCardio(b.body); if (c) lab = T(`Ajouter le plan cardio « ${c.n} »`, `Add the cardio plan “${c.n}”`); }
      else if (b.type === 'MEMOIRE') { const L = b.body.split(/\r?\n/).map(x => x.replace(/^[-*•\s]+/, '').trim()).filter(Boolean); if (L.length) lab = T(`Retenir : ${L.join(' · ')}`, `Remember: ${L.join(' · ')}`); }
      else if (b.type === 'REPAS') { if (fdAiParse(b.body, 'meal').rows.length) lab = T('Noter le repas dans ton journal', 'Log the meal in your diary'); }
      else if (b.type === 'PREVU') { if (fdAiParse(b.body.replace(/^PREVU\s*:/im, 'REPAS:'), 'meal').rows.length) lab = T('Ajouter le repas prévu à ton plan', 'Add the planned meal to your plan'); }
      else if (b.type === 'CALENDRIER') lab = '';
    } catch (e) {}
    if (lab) it.push({k: 'blk', j, b, lab}); });
  return {title: P.title, it};
}
function coachPlanCard(blocks, i, done) {
  const P = coachPlanItems(blocks); if (!P.it.length) return '';
  return `<div class="cbr"><b>${esc(P.title || T('Mon plan pour toi', 'My plan for you'))}</b>${done ? '' : `<span class="small muted">${T('Décoche ce que tu ne veux pas, puis applique.', 'Uncheck anything you don’t want, then apply.')}</span>`}
    ${P.it.map((x, k) => `<label class="row" style="gap:8px;align-items:flex-start;margin:6px 0;font-size:14px"><input type="checkbox" data-cpi="${i}" data-k="${k}" ${done ? 'disabled' : 'checked'} style="width:18px;height:18px;flex:none;margin-top:2px"><span>${esc(x.lab)}</span></label>`).join('')}
    ${done ? `<span class="small" style="color:#22c55e">${ic('check', 14)} ${T('Appliqué', 'Applied')}</span>` : `<button class="btn primary sm block" data-act="coach-plan" data-i="${i}">${ic('check', 15)} ${T('Appliquer', 'Apply')}</button><span class="small muted">${T('Rien ne change avant que tu touches « Appliquer ».', 'Nothing changes until you tap “Apply”.')}</span>`}</div>`;
}
function coachPlanDo(i) {
  const m = coachS.msgs[i]; if (!m) return; const blocks = coachParse(m.t, m.vid).blocks, P = coachPlanItems(blocks);
  const on = new Set([...document.querySelectorAll(`input[data-cpi="${i}"]`)].filter(x => x.checked).map(x => +x.dataset.k)); if (!on.size) { toast(T('Aucun élément sélectionné', 'Nothing selected')); return; }
  const t = cToday(), push = (k, o) => { S[k] = S[k] || []; S[k].push({id: k.slice(5, 7) + uid(), ...o}); }; let rout = null, n = 0, launch = null;
  P.it.forEach((x, k) => { if (!on.has(k)) return; const a = x.a || []; n++;
    try { switch (x.k) {
      case 'douleur': case 'pain': { const z = coachZone(a[0]), lv = Math.max(1, Math.min(3, Math.round(+a[1] || 2))); S.settings.hurt = S.settings.hurt || {}; S.settings.hurt[z] = lv; S.settings.hurtD = S.settings.hurtD || {}; S.settings.hurtD[z] = cDate(a[3]) || S.settings.hurtD[z] || t;
        if (a[2]) { const old = String(S.settings.hurtNote || ''); if (!old.includes(a[2])) S.settings.hurtNote = (old ? old + ' ; ' : '') + `${hurtZN(z)} : ${a[2]}`.slice(0, 300 - old.length - 3); } break; }
      case 'gueri': case 'healed': coachHeal(coachZone(a[0])); break;
      case 'remplacer': case 'replace': { const f = a[0].slice(0, 60), z = coachZone(a[2]), u = cDate(a[2]); cList('coachSw').filter(w => norm(w.f) === norm(f)).forEach(w => { w.x = 1; }); push('coachSw', {f, t: a[1].slice(0, 60), ...(z ? {z} : {}), ...(u ? {u} : {}), d: t}); break; }
      case 'suivi': case 'followup': { const z = coachZone(a[2]); push('coachFu', {d: fdShift(t, Math.max(1, Math.min(30, Math.round(+a[0] || 3)))), q: a[1].slice(0, 120), ...(z ? {z} : {})}); break; }
      case 'memoire': case 'memory': { const u = cDate(a[1]); coachMemAdd([a[0]], u); break; }
      case 'objectif_poids': case 'weight_goal': { const v = parseFloat(String(a[0]).replace(',', '.')), ws = bodySeries('w'); S.settings.wGoal = {v, u: U(), p: Math.max(0, Math.min(2, Math.round(+a[1] || 1))), from: ws.length ? +ws[ws.length - 1].v : v}; const ob = norm(a[2] || ''); if (['fat', 'muscle', 'force', 'fit', 'recomp'].includes(ob)) S.settings.obj = ob; break; }
      case 'calories': { const kc = Math.round(+a[0]), p = Math.round(+a[1] || 0) || Math.round(kc * .25 / 4), f = Math.round(kc * .27 / 9); S.settings.fdGoal = {on: 1, mode: 'g', kcal: kc, p, c: Math.max(0, Math.round((kc - p * 4 - f * 9) / 4)), f}; break; }
      case 'seance_legere': case 'lighter': S.coachDay = {d: t, k: 'lite'}; break;
      case 'seance_duree': { const h = coachSess(a[0], a[1]); h.duration = coachMin(a[2]); coachHistSave(h); break; }
      case 'seance_heure': { const h = coachSess(a[0], a[1]), x = coachHM(a[2]), nw = new Date(h.date); nw.setHours(x[0], x[1], 0, 0); h.date = nw.toISOString(); coachHistSave(h); break; }
      case 'seance_serie': { const h = coachSess(a[0], a[1]), e = coachSessEx(h, a[2]), s0 = e.sets[Math.round(+a[3]) - 1], w = String(a[4] || '').replace(',', '.').trim(), wv = w === '' || /^(0|pc|pdc|bw|poids du corps|bodyweight)$/i.test(w) ? '' : +w; s0.w = wv === '' ? '' : +wSave(e.name, wv); s0.r = Math.round(+a[5]); coachHistSave(h); break; }
      case 'seance_suppr': { const h = coachSess(a[0], a[1]); forgetSession(h.id); break; }
      case 'lancer': case 'start': { if (!launch) launch = coachLaunch(a[0], a[1]); break; }
      case 'reglage': case 'setting': { const R = coachSet(a[0], a[1]); R.go(); break; }
      case 'aliment_suppr': { const x = cDate(a[0]), e = cFood(a[0], a[1]); FD().log[x] = fdDay(x).filter(y => y.id !== e.id); fdSync(x); break; }
      case 'aliment_qte': { const x = cDate(a[0]), e = cFood(a[0], a[1]); e.q = cNum(a[2]); fdSync(x); break; }
      case 'eau': case 'water': { const x = cDate(a[0]), F = FD(); F.wm = F.wm || {}; F.wm[x] = Math.round(cNum(a[1])); break; }
      case 'etirement_suppr': { const y = cLogIn(S.stretchLog, a[0], a[1]); S.stretchLog = S.stretchLog.filter(z => z !== y); break; }
      case 'meditation_suppr': { const y = cLogIn(S.medLog, a[0], a[1]); S.medLog = S.medLog.filter(z => z !== y); break; }
      case 'pesee': case 'weigh': { const x = cDate(a[0]); let e = S.body.find(b => b.d === x); if (!e) { e = {id: uid(), d: x, w: null, m: {}}; S.body.push(e); } e.w = cNum(a[1]); break; }
      case 'pesee_suppr': { const e = S.body.find(b => b.d === cDate(a[0])); e.w = null; if (!e.m || !Object.keys(e.m).length) S.body = S.body.filter(b => b !== e); break; }
      case 'mesure': case 'measure': { const x = cDate(a[0]); let e = S.body.find(b => b.d === x); if (!e) { e = {id: uid(), d: x, w: null, m: {}}; S.body.push(e); } e.m = e.m || {}; e.m[C_MEAS[norm(a[1]).replace(/\s+/g, '')]] = cNum(a[2]); break; }
      case 'programme': case 'program': { const nw = Math.max(2, Math.min(52, Math.round(+a[1]))); if (S.coachProg && S.coachProg.v === 2) S.cplans = (S.cplans || []).filter(c => c.pg !== S.coachProg.id); S.coachProg = {id: 'pg' + uid(), n: a[0].slice(0, 40), a: dkey(weekStart(new Date())), w: nw, dl: String(a[2] || '').split(/[^0-9]+/).map(Number).filter(x => x >= 1 && x <= nw)}; break; }
      case 'repos': case 'rest': S.coachDay = {d: t, k: 'rest'}; break;
      case 'pause': { const hb = blocks.find(b => b.type === 'HORAIRE'), s = hb ? coachSched(hb.body) : null; S.coachTmp = {a: cDate(a[0]), b: cDate(a[1]), s: Array.from({length: 7}, (_, d) => s && s[d] && !s[d].miss ? s[d].id : 'rest')}; break; }
      case 'profil': case 'profile': { const o = eqp(), kk = eqKey(a[0]); if (kk) { S.settings.eqp = {...o, cur: kk}; } break; }
      case 'evenement': case 'event': { const x2 = cDate(a[0]); coachMemAdd([T(`Événement : ${a[1]} le ${x2}`, `Event: ${a[1]} on ${x2}`)], x2); const due = fdShift(x2, -3); push('coachFu', {d: due < t ? t : due, q: T(`Ton événement « ${a[1]} » approche (${x2}). Veux-tu que j’adapte tes derniers jours?`, `Your event “${a[1]}” is coming up (${x2}). Want me to adapt your last days?`), ev: 1}); break; }
      case 'blk': { const b = x.b;
        if (b.type === 'ETIREMENT') { const rs = stParseAIAll(b.body); S.stretches = S.stretches || []; rs.forEach(r => { r.n[1] = r.n[0]; S.stretches.push(r); r.wgk = 1; imgFix(r.items).then(bad => { if (bad) save(); return stWgFill(r); }).catch(() => {}); vidFix(r.items, 'yt', it2 => stName(it2) + T(' étirement', ' stretch')).then(k2 => { if (k2) save(); }).catch(() => {}); }); }
        else if (b.type === 'ROUTINE') rout = b.body;
        else if (b.type === 'HORAIRE') { const s = coachSched(b.body); if (s && !cycleOn()) s.forEach((y, d) => { if (y && !y.miss) S.schedule[d] = y.id; }); }
        else if (b.type === 'CARDIO') { const c = coachCardio(b.body); if (c) { S.cplans = S.cplans || []; S.cplans.push(c); } }
        else if (b.type === 'MEMOIRE') coachMemAdd(b.body.split(/\r?\n/).slice(0, 5));
        else if (b.type === 'REPAS') { fdAI = {k: 'meal', d: coachDayOf(b.body), m: coachMealOf(b.body), txt: '', img: ''}; fdAiOk(b.body); }
        else if (b.type === 'PREVU') { fdAI = {k: 'meal', d: coachPlDayOf(b.body), m: coachMealOf(b.body), txt: '', img: '', pl: 1}; fdAiOk(b.body.replace(/^PREVU\s*:/im, 'REPAS:')); }
        break; }
    } } catch (e) { n--; } });
  m.done = {...(m.done || {}), plan: 1}; coachKeep(); save(); render(); coachRew(); coachRs();
  toast(T(`Plan appliqué : ${n} changement(s)`, `Plan applied: ${n} change(s)`));
  if (rout) gemRoutines(rout);
  else if (launch) setTimeout(() => { try { launch.go(); } catch (e) {} }, 60); /* lancé après la carte : la séance s'ouvre par-dessus le coach */
}
/* Séance du jour : remplacements temporaires et séance allégée (appelé par startWorkout) */
function coachWoAdj(a) {
  if (!a || !Array.isArray(a.exercises)) return; const sw = coachSwOn(), dy = coachDayOn() || ((() => { try { return pgLite(a); } catch (e) { return false; } })() ? {k: 'lite'} : null); /* séance allégée du programme */
  a.exercises.forEach(e => { const w = sw.find(x => exerciseKey(x.f) === exerciseKey(e.name)); if (w) { const tg = {...e.target, name: w.t, weight: '', ...(Array.isArray(e.target.sl) ? {sl: e.target.sl.map(s => ({...s, w: ''}))} : {})}; e.name = w.t; e.target = tg; e.sets = mkSetsFromRoutine(tg, lastFor(w.t)); e.n0 = e.sets.length; e.n0w = e.sets.filter(s => s.t !== 'W').length; e.note = T(`Remplace « ${w.f} »${w.z ? ` tant que ${hurtZN(w.z).toLowerCase()} fait mal` : ''} (coach)`, `Replaces “${w.f}”${w.z ? ` while your ${hurtZN(w.z).toLowerCase()} hurts` : ''} (coach)`); }
    if (dy && dy.k === 'lite') { const wk = e.sets.filter(s => s.t !== 'W'), inc = typeof incr === 'function' ? incr() : 5; if (wk.length > 1) { const last = wk[wk.length - 1]; e.sets = e.sets.filter(s => s !== last); e.n0 = e.sets.length; e.n0w = wk.length - 1; } e.sets.forEach(x => { if (x.t !== 'W' && x.w !== '' && +x.w > 0) x.w = String(Math.max(inc, Math.round(+x.w * .9 / inc) * inc)); }); } });
  if (dy && dy.k === 'lite') a.coachLite = 1;
}
/* Écran Jour : suivis dus, conseil du jour */
function coachFuCards() {
  const t = cToday(), dy = coachDayOn(), tmp = coachTmpOn(), L = cList('coachFu').filter(f => f.d <= t).slice(0, 2), H = hurtMap();
  const card = (icn, sub, title, body, btns) => `<div class="card sh-card dyrow"><div class="row" style="gap:12px;align-items:center"><span class="sh-round">${ic(icn, 20)}</span><div style="flex:1;min-width:0"><span class="sh-sub">${sub}</span><b class="dyn">${title}</b></div></div>${body ? `<p class="small muted" style="margin:8px 0 0">${body}</p>` : ''}${btns ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px">${btns}</div>` : ''}</div>`;
  const b = (act, id, v, l, pr) => `<button class="btn sm${pr ? ' primary' : ''}" data-act="${act}" data-id="${id}" data-v="${v}">${l}</button>`;
  const more = coachMoreCards(card, b);
  return more + [...(dy ? [card(dy.k === 'rest' ? 'moon' : 'leaf', T('Conseil du coach', 'Coach’s advice'), dy.k === 'rest' ? T('Repos aujourd’hui', 'Rest today') : T('Séance allégée aujourd’hui', 'Lighter workout today'), dy.k === 'rest' ? T('Un étirement doux ou une méditation suffit. Ta séance revient demain.', 'A gentle stretch or a meditation is enough. Your workout comes back tomorrow.') : T('Une série de moins par exercice et des charges un peu plus légères, appliquées au démarrage de ta séance.', 'One set fewer per exercise and slightly lighter weights, applied when you start your workout.'), b('coach-day-x', '', '', T('Annuler', 'Cancel')))] : []),
    ...(tmp ? [card('calendar', T('Horaire temporaire', 'Temporary schedule'), T(`Jusqu’au ${fdLbl(tmp.b, true).toLowerCase()}`, `Until ${fdLbl(tmp.b, true).toLowerCase()}`), T('Ton horaire habituel reviendra automatiquement ensuite.', 'Your usual schedule will return automatically afterward.'), b('coach-tmp-x', '', '', T('Revenir à mon horaire', 'Back to my schedule')))] : []),
    ...L.map(f => f.z ? card('alert', T('Suivi du coach', 'Coach check-in'), esc(f.q), +H[f.z] > 0 ? T(`Noté depuis le ${fdLbl((S.settings.hurtD || {})[f.z] || f.d, true).toLowerCase()} : ${HURT_LV[+H[f.z]][0].toLowerCase()}.`, `Logged since ${fdLbl((S.settings.hurtD || {})[f.z] || f.d, true).toLowerCase()}: ${HURT_LV[+H[f.z]][1].toLowerCase()}.`) : '', b('coach-fu', f.id, 'ok', T('Guéri', 'Healed'), 1) + b('coach-fu', f.id, 'better', T('Un peu mieux', 'A bit better')) + b('coach-fu', f.id, 'worse', T('Pareil ou pire', 'Same or worse')))
      : card(f.ev ? 'calendar' : 'bot', T('Suivi du coach', 'Coach check-in'), esc(f.q), '', b('coach-fu', f.id, 'talk', T('Oui, parlons-en', 'Yes, let’s talk'), 1) + b('coach-fu', f.id, 'ok', T('Ça va, merci', 'I’m fine, thanks'))))].join('');
}
function coachFuDo(id, v) {
  const f = cList('coachFu').find(x => x.id === id); if (!f) return; f.x = 1; const z = f.z, H = hurtMap(); coachRew(); coachRs();
  if (v === 'ok') { if (z) coachHeal(z); save(); render(); toast(z ? T(`${hurtZN(z)} : guéri. Tes exercices habituels reviennent.`, `${hurtZN(z)}: healed. Your usual exercises are back.`) : T('Parfait', 'Great')); return; }
  if (v === 'better' && z) { const lv = Math.max(0, (+H[z] || 1) - 1); if (lv) { S.settings.hurt[z] = lv; S.coachFu.push({id: 'fu' + uid(), d: fdShift(cToday(), 3), q: f.q, z}); save(); render(); toast(T('Noté. Je te redemande dans 3 jours.', 'Noted. I’ll ask again in 3 days.')); } else { coachHeal(z); save(); render(); toast(T('Guéri : tes exercices habituels reviennent.', 'Healed: your usual exercises are back.')); } return; }
  save(); const zn = z ? hurtZN(z).toLowerCase() : '';
  coachAsk(v === 'worse' ? T(`Mon ${zn} n’est pas mieux`, `My ${zn} isn’t better`) : esc(f.q), v === 'worse' ? T(`Suivi : ma douleur (${zn}), notée depuis le ${(S.settings.hurtD || {})[z] || '?'}, n’est pas mieux, voire pire. Pose-moi 1 ou 2 questions, dis-moi clairement si je dois consulter, puis propose d’adapter le plan.`, `Check-in: my pain (${zn}), logged since ${(S.settings.hurtD || {})[z] || '?'}, isn’t better, maybe worse. Ask me 1 or 2 questions, tell me clearly if I should see someone, then offer to adapt the plan.`) : f.q);
}
/* « Ça fait mal » pendant la séance, sur l'exercice : sans IA, tout de suite */
let cHurt = null;
function coachHurtOpen(ei) {
  const e = S.active && S.active.exercises[ei]; if (!e) return; cHurt = {ei, z: (hurtOf(e.name)[0] || {}).z || '', lv: 2};
  modal(`${shHead(T('Ça fait mal', 'It hurts'))}<div class="sbd" id="chb"></div>`, {id: 'chsheet'}); coachHurtDraw();
}
function coachHurtDraw() {
  const b = $('#chb'), c = cHurt; if (!b || !c) return; const e = S.active.exercises[c.ei];
  b.innerHTML = `<p class="small muted" style="margin:0 0 8px">${T(`Pendant « ${esc(e.name)} ». Où as-tu mal?`, `During “${esc(e.name)}”. Where does it hurt?`)}</p>
    <div class="chips" style="flex-wrap:wrap">${HURT_Z.map(([z, n]) => `<button class="chip${c.z === z ? ' on' : ''}" data-act="coach-hz" data-z="${z}">${T(n[0], n[1])}</button>`).join('')}</div>
    <div class="seg" style="margin-top:10px">${[1, 2, 3].map(v => `<button class="${c.lv === v ? 'on' : ''}" data-act="coach-hlv" data-v="${v}">${T(HURT_LV[v][0], HURT_LV[v][1])}</button>`).join('')}</div>
    <p class="small muted" style="margin:10px 0">${T('Arrête l’exercice si la douleur est vive. Si elle est forte, augmente ou dure, consulte un professionnel.', 'Stop the exercise if the pain is sharp. If it’s strong, getting worse or lasting, see a professional.')}</p>
    <button class="btn primary block" data-act="coach-hok" ${c.z ? '' : 'disabled'}>${T('Noter et remplacer cet exercice', 'Log it and replace this exercise')}</button>
    <button class="btn block ghost" data-act="coach-hask" ${c.z ? '' : 'disabled'}>${ic('bot', 15)} ${T('Noter et demander au coach', 'Log it and ask the coach')}</button>`;
  try { iconize(b); } catch (er) {}
}
function coachHurtSave() {
  const c = cHurt; if (!c || !c.z) return null; const t = cToday(); S.settings.hurt = S.settings.hurt || {}; S.settings.hurt[c.z] = Math.max(+S.settings.hurt[c.z] || 0, c.lv); S.settings.hurtD = S.settings.hurtD || {}; S.settings.hurtD[c.z] = S.settings.hurtD[c.z] || t;
  if (!cList('coachFu').some(f => f.z === c.z)) { S.coachFu = S.coachFu || []; S.coachFu.push({id: 'fu' + uid(), d: fdShift(t, 3), q: T(`Ton ${hurtZN(c.z).toLowerCase()}, ça va mieux?`, `Your ${hurtZN(c.z).toLowerCase()}, any better?`), z: c.z}); }
  save(); coachRs(); return c;
}
/* « Pourquoi ? » à côté de la charge suggérée : le coach explique en 2 ou 3 phrases, sans quitter la séance */
async function coachWhy(ei) {
  const e = S.active && S.active.exercises[ei]; if (!e) return; if (!gemHas()) { gemSetup(() => coachWhy(ei)); return; }
  let sg = null; try { sg = suggestFor(e); } catch (er) {}
  modal(`${shHead(T('Pourquoi cette charge?', 'Why this weight?'))}<div class="sbd"><div class="gemans" id="cwhy"><span class="muted">${T('Le coach regarde ton historique…', 'The coach is checking your history…')}</span></div></div>`, {id: 'cwhysheet'});
  const h = cTool.historique({type: 'muscu', jours: 120, exercice: e.name}), tg = e.target || {};
  const p = T(`Explique-moi en 2 ou 3 phrases simples pourquoi l'appli me suggère${sg ? ` ${sg.top} ${U()}` : ' cette charge'} pour « ${e.name} » aujourd'hui (fourchette visée : ${tg.reps || '?'} reps, augmentation prévue : ${incFor(e.name)} ${U()}, règle choisie : ${(PROG_R().find(x => x[0] === progOf(e.name)) || [])[2]}${sg && sg.down ? ' La charge baisse parce que tu es sous ta plage depuis 2 séances.' : ''}). Mes séances de cet exercice : ${h.lignes.slice(-8).join(' ; ') || 'aucune'}. Dis aussi quoi faire si c'est trop dur.`, `Explain in 2 or 3 simple sentences why the app suggests${sg ? ` ${sg.top} ${U()}` : ' this weight'} for “${e.name}” today (target range: ${tg.reps || '?'} reps, planned increase: ${incFor(e.name)} ${U()}, chosen rule: ${(PROG_R().find(x => x[0] === progOf(e.name)) || [])[2]}${sg && sg.down ? ' The weight goes down because you were below your range for 2 workouts.' : ''}). My sessions of this exercise: ${h.lignes.slice(-8).join('; ') || 'none'}. Also say what to do if it’s too hard.`);
  const out = t => { const el = $('#cwhy'); if (el) el.innerHTML = coachFmt(t); };
  try { out(await gemAsk(p, {sys: coachSys(), onText: out})); /* 12.180.0 : réponse rapide en pleine séance (Flash-Lite) */ } catch (er) { const el = $('#cwhy'); if (el) el.textContent = gemMsg(er); }
}
function coachEqDraw() {
  const o = eqp(); return `<label style="margin-top:14px">${T('Mon matériel', 'My equipment')}</label><div class="chips">${Object.entries(o.list).map(([k, p]) => `<button class="chip${o.cur === k ? ' on' : ''}" data-act="coach-eq" data-k="${k}">${esc(p.n)}</button>`).join('')}</div>
    <div class="chips" style="flex-wrap:wrap;margin-top:6px">${EQ_ITEMS().map(([k, l]) => `<button class="chip${(o.list[o.cur].it || []).includes(k) ? ' on' : ''}" data-act="coach-eqi" data-k="${k}">${l}</button>`).join('')}</div>
    <p class="small muted" style="margin:4px 0 0">${T('Le coach adapte ses séances au profil choisi. Change de profil quand tu pars en voyage ou t’entraînes à la maison.', 'The coach fits its workouts to the chosen profile. Switch profile when you travel or train at home.')}</p>`;
}
/* ===================== 12.139.0 : séance du jour adaptée, forme basse, programme sur plusieurs semaines, notifications du coach,
   analyse de technique en vidéo, récompense dans l'Aventure. Règle du propriétaire : rien ne change sans confirmation. ===================== */
/* Récompense (mode Aventure seulement) : suivre un conseil du coach = 10 Or + 2 herbes, une fois par jour */
let coachRsT = 0; const coachRs = () => { clearTimeout(coachRsT); coachRsT = setTimeout(() => { try { remindSync(); } catch (e) {} }, 1500); }; /* rappels (notifications) à jour */
function coachRew() { try { if (!GAME()) return; if (giveGold('coach', cToday(), 10, T('+10 Or et 2 herbes : conseil du coach suivi', '+10 Gold and 2 herbs: coach’s advice followed'))) { (typeof matGain === 'function' ? matGain : matAdd)('herb', 2); save(); } } catch (e) {} }
/* Matériel d'un exercice de la bibliothèque → objet des profils (Gym, Maison, Voyage) */
const EQ_OF = {barbell: 'bar', 'olympic barbell': 'bar', 'trap bar': 'bar', 'ez barbell': 'bar', dumbbell: 'db', cable: 'cab', 'leverage machine': 'mach', 'smith machine': 'mach', 'sled machine': 'mach', kettlebell: 'kb', band: 'band', 'resistance band': 'band', 'body weight': 'bw'};
function eqOk(L, name) { const it = eqp().list[eqp().cur].it || [], k = L && EQ_OF[L.eq]; if (/traction|pull.?up|chin.?up/.test(norm(name || (L && L.name) || ''))) return it.includes('pull') || it.includes('bar'); if (!k || k === 'bw') return true; return it.includes(k) || (k === 'bar' && it.includes('mach') && L.eq === 'smith machine'); }
/* Variante : même muscle principal, matériel disponible, sans zone douloureuse ; avec image d'abord */
function coachAltEx(L) {
  if (!L || !(L.p || [])[0] || typeof LIB === 'undefined') return null; const m = L.p[0], sec = new Set(L.s || []);
  /* 12.144.0 : même type de mouvement d'abord (une poussée pour une poussée : press, row, curl…), puis muscles secondaires, puis avec image */
  const PAT = /\b(press|push.?up|dip|fly|row|pull.?up|chin.?up|pulldown|pull.?down|curl|extension|pushdown|squat|lunge|split squat|deadlift|hip thrust|bridge|raise|shrug|crunch|plank)\b/;
  const pat = n => ((String(n || '').toLowerCase().match(PAT) || [])[0] || '').replace(/[\s-]/g, ''), p0 = pat(L.name);
  const hd = m === 'delts' ? deltHeads(L.name, L).join() : '';
  const c = LIB.filter(x => x && !x.custom && !isStretch(x) && x.id !== L.id && (x.p || [])[0] === m && (!hd || deltHeads(x.name, x).join() === hd) && eqOk(x) && !hurtOf(x.name).length);
  const sc = x => (p0 && pat(x.name) === p0 ? 100 : 0) + (x.s || []).filter(y => sec.has(y)).length * 5 + ((typeof RD !== 'undefined' && RD[x.id]) ? 2 : 0) - (/\b(cable|band|machine)\b/i.test(x.name) && !/cable|band|machine/i.test(L.name) ? 1 : 0);
  c.sort((a, b) => sc(b) - sc(a));
  return c[0] || null;
}
/* Séance du jour adaptée : ce que l'appli changerait à la routine prévue (douleur, matériel du profil, muscles pas reposés) */
function coachAdapt(r) {
  if (!r || !Array.isArray(r.exercises)) return []; const out = [], sw = coachSwOn(); let rc = {f: {}}; try { rc = recovery(); } catch (e) {}
  const prof = eqp().list[eqp().cur].n;
  r.exercises.forEach((e, i) => { if (sw.some(w => exerciseKey(w.f) === exerciseKey(e.name))) return; let L = null; try { L = libEntry(e.name); } catch (er) {} const h = hurtOf(e.name)[0], noEq = L && !eqOk(L, e.name);
    if ((h && h.lv >= 2) || noEq) { const a = coachAltEx(L), why = T(`pas dans ton matériel (${prof})`, `not in your equipment (${prof})`);
      out.push(a ? {i, k: 'swap', n: e.name, to: a.name, why: h && h.lv >= 2 ? T(`${hurtZN(h.z).toLowerCase()} : ${HURT_LV[h.lv][0].toLowerCase()}`, `${hurtZN(h.z).toLowerCase()}: ${HURT_LV[h.lv][1].toLowerCase()}`) : why} : {i, k: 'skip', n: e.name, why: h && h.lv >= 2 ? T(`${hurtZN(h.z).toLowerCase()} : ${HURT_LV[h.lv][0].toLowerCase()}`, `${hurtZN(h.z).toLowerCase()}: ${HURT_LV[h.lv][1].toLowerCase()}`) : why}); return; }
    if (h && h.lv === 1) { out.push({i, k: 'light', n: e.name, why: T(`${hurtZN(h.z).toLowerCase()} : gêne légère`, `${hurtZN(h.z).toLowerCase()}: mild discomfort`)}); return; }
    const td = exTired(e.name, L, rc); /* 12.149.1 : par faisceau d'épaule, et la raison nomme le muscle */
    if (td.length) out.push({i, k: 'drop', n: e.name, why: T(`pas encore reposé : ${td.map(musTN).join(', ').toLowerCase()}`, `not recovered yet: ${td.map(musTN).join(', ').toLowerCase()}`)}); });
  return out;
}
const AD_LAB = c => c.k === 'swap' ? T(`« ${c.n} » → « ${c.to} »`, `“${c.n}” → “${c.to}”`) : c.k === 'skip' ? T(`Retirer « ${c.n} »`, `Remove “${c.n}”`) : c.k === 'light' ? T(`« ${c.n} » : charge −10 %`, `“${c.n}”: weight −10%`) : T(`« ${c.n} » : une série de moins`, `“${c.n}”: one set fewer`);
function coachAdTarget() { if (S.active || S.coachAdX === cToday()) return null; const t = new Date(), di = dayIdx(t), p = weekPlan()[di]; const r = p && p.r && p.r.id ? p.r : null; if (!r) return null; if (S.history.some(h => dkey(h.date) === cToday() && h.routineId === r.id)) return null; const ch = coachAdapt(r); return ch.length ? {r, ch} : null; }
/* 12.144.0 : la séance adaptée se montre dans la carte Musculation de l'écran Jour (une seule carte, deux boutons) */
function coachAdBtns(r) {
  try { if (!r || S.active || S.coachAdX === cToday()) return ''; const ch = coachAdapt(r); if (!ch.length) return '';
    return `<div class="cadapt small"><b style="color:var(--accent)">${ic('spark', 14)} ${T(`Le coach suggère ${ch.length} changement${ch.length > 1 ? 's' : ''} aujourd’hui`, `The coach suggests ${ch.length} change${ch.length > 1 ? 's' : ''} today`)}</b><div style="margin-top:4px">${ch.map(c => `${esc(AD_LAB(c))} <span class="muted">(${esc(c.why)})</span>`).join('<br>')}</div></div>
      <div class="row" style="gap:6px;margin-top:8px"><button class="btn primary" style="flex:1" data-act="coach-ad" data-id="${r.id}" data-v="1">${ic('play', 16)} ${T('Démarrer adaptée', 'Start adapted')}</button><button class="btn" data-act="coach-ad" data-id="${r.id}" data-v="0">${T('Normale', 'Normal')}</button></div>`; } catch (e) { return ''; }
}
function coachAdGo(rid, adapt) {
  const r = S.routines.find(x => x.id === rid); if (!r) return; const ch = adapt ? coachAdapt(r) : []; startWorkout(rid); const a = S.active; if (!a || !adapt) return;
  const inc = typeof incr === 'function' ? incr() : 5, byName = n => a.exercises.findIndex(e => norm(e.orig || e.name) === norm(n));
  [...ch].sort((x, y) => y.i - x.i).forEach(c => { const j = byName(c.n); if (j < 0) return; const e = a.exercises[j];
    if (c.k === 'skip') { a.exercises.splice(j, 1); return; }
    if (c.k === 'swap') { const tg = {...e.target, name: c.to, weight: '', ...(Array.isArray(e.target.sl) ? {sl: e.target.sl.map(s => ({...s, w: ''}))} : {})}; e.name = c.to; e.target = tg; e.sets = mkSetsFromRoutine(tg, lastFor(c.to)); e.note = T(`Remplace « ${c.n} » aujourd’hui (${c.why})`, `Replaces “${c.n}” today (${c.why})`); }
    else if (c.k === 'light') { e.sets.forEach(x => { if (x.t !== 'W' && x.w !== '' && +x.w > 0) x.w = String(Math.max(inc, Math.round(+x.w * .9 / inc) * inc)); }); e.note = T(`Plus léger aujourd’hui (${c.why})`, `Lighter today (${c.why})`); }
    else if (c.k === 'drop') { const wk = e.sets.filter(s => s.t !== 'W'); if (wk.length > 1) e.sets = e.sets.filter(s => s !== wk[wk.length - 1]); }
    e.n0 = e.sets.length; e.n0w = e.sets.filter(s => s.t !== 'W').length; });
  a.coachAd = 1; save(); render(); coachRew(); toast(T('Séance adaptée lancée', 'Adapted workout started'));
}
/* Programme sur plusieurs semaines (bloc PLAN « programme ») : semaine en cours, semaines légères proposées, fin du programme */
const progOn = () => { const p = S.coachProg; return p && p.a && !p.x ? p : null; };
const progWeek = () => { const p = progOn(); if (!p) return 0; return Math.round((weekStart(new Date()) - new Date(p.a + 'T00:00:00')) / (7 * 864e5)) + 1; };
/* Cartes du programme et de la forme pour l'écran Jour (toujours une confirmation) */
function coachMoreCards(card, b) {
  const out = [], t = cToday(), wk = coachWkKey(), p = progOn(), w = progWeek();
  try { const f = ojOn() ? '' : pgFollow(card); if (f) out.push(f); } catch (e) {} /* programme-objectif.js : suivi du lundi (remplacé par le bilan du suivi d'objectif quand il est actif) */
  try { const ad = null; if (ad) out.push(card('dumbbell', T('Séance du jour', 'Today’s workout'), T(`${esc(ad.r.name)}, adaptée pour toi`, `${esc(ad.r.name)}, adapted for you`), ad.ch.map(c => `${esc(AD_LAB(c))} <span class="muted">(${esc(c.why)})</span>`).join('<br>'), b('coach-ad', ad.r.id, '1', T('Démarrer cette version', 'Start this version'), 1) + b('coach-ad', ad.r.id, '0', T('Routine normale', 'Normal routine')) + b('coach-ad-x', '', '', T('Plus tard', 'Later')))); } catch (e) {}
  try { if (!coachDayOn() && S.coachDayNo !== t && !S.active) { const fd = formeData(); if (fd && fd.rs && fd.sc < 50 && fd.r && !fd.done) out.push(card('moon', T('Forme du jour', 'Today’s readiness'), T(`Ta forme est basse (${fd.sc} %)`, `Your readiness is low (${fd.sc}%)`), T('Veux-tu une séance allégée aujourd’hui? Une série de moins et des charges un peu plus légères.', 'Want a lighter workout today? One set fewer and slightly lighter weights.'), b('coach-lite', '', '1', T('Oui, allège-la-la', 'Yes, lighten it'), 1) + b('coach-lite', '', '0', T('Non, garde-la telle quelle', 'No, keep it as is')))); } } catch (e) {}
  if (p && w >= 1 && w <= p.w && (p.dl || []).includes(w) && S.coachDl !== wk && S.coachDlNo !== wk) out.push(card('leaf', T(`Programme « ${esc(p.n)} »`, `Program “${esc(p.n)}”`), T(`Semaine légère prévue (semaine ${w} sur ${p.w})`, `Planned light week (week ${w} of ${p.w})`), T('Charges −10 % toute la semaine pour bien récupérer, puis tu repars plus fort. Je l’applique?', 'Weights −10% all week to recover well, then you come back stronger. Shall I apply it?'), b('coach-dl', '', '1', T('Oui, semaine légère', 'Yes, light week'), 1) + b('coach-dl', '', '0', T('Non, pas cette fois', 'No, not this time'))));
  if (p && w > p.w && !p.end) out.push(card('trophy', T('Programme terminé', 'Program finished'), esc(p.n), T(`Tu as fini tes ${p.w} semaines. Le coach peut faire le bilan et te proposer la suite.`, `You finished your ${p.w} weeks. The coach can review it and suggest what’s next.`), b('coach-pg', '', 'bilan', T('Faire le bilan', 'Review it'), 1) + b('coach-pg', '', 'x', T('Fermer', 'Close'))));
  return out.join('');
}
/* Avis du coach pour les notifications (rappels de l'appli web et de l'APK Android) : au plus 8, datés */
function coachNotifs() {
  if (S.settings.coNotif === false) return []; const t = cToday(), out = [];
  cList('coachFu').forEach(f => { if (f.d >= fdShift(t, -2)) out.push({id: f.id, d: f.d < t ? t : f.d, t: T('Ton coach', 'Your coach'), b: f.q}); });
  try { out.push(...ojNotifs()); } catch (e) {} /* rappels du suivi d'objectif, selon le niveau choisi */
  try { if (!ojOn() && S.settings.wkBil !== coachWkKey()) { const m = coachWkSum(); if (m.mu + m.cd + m.st + m.md + m.fd) out.push({id: 'wk' + coachWkKey(), d: coachWkKey() < t ? t : coachWkKey(), t: T('Ton bilan de la semaine est prêt', 'Your weekly review is ready'), b: T('Ouvre Runelift : le coach résume ta semaine avec 2 ou 3 conseils.', 'Open Runelift: the coach sums up your week with 2 or 3 tips.')}); } } catch (e) {}
  const p = progOn(); if (p) { for (let k = 1; k <= p.w + 1; k++) { const d = fdShift(p.a, (k - 1) * 7); if (d < fdShift(t, -6) || d > fdShift(t, 21)) continue; if ((p.dl || []).includes(k)) out.push({id: 'dl' + d, d: d < t ? t : d, t: T(`Semaine légère prévue (${p.n})`, `Light week planned (${p.n})`), b: T('Confirme-la dans l’écran Jour.', 'Confirm it on the Today screen.')}); if (k === p.w + 1 && !p.end) out.push({id: 'pe' + d, d: d < t ? t : d, t: T('Programme terminé', 'Program finished'), b: T('Le coach peut faire le bilan avec toi.', 'The coach can review it with you.')}); } }
  return out.sort((a, b2) => a.d.localeCompare(b2.d)).slice(0, 8);
}
/* ----- Analyse de technique en vidéo (refaite en 12.161.0) -----
   Toujours des images tirées de la vidéo, 4 par seconde autour du milieu, l'heure écrite sur chacune (une vidéo envoyée entière n'est lue qu'à 1 image par seconde).
   Réponse : 6 points vérifiés un par un, 0 à 3 corrections vues à l'image ; le niveau (0 propre, 1 à peaufiner, 2 à corriger) est calculé par l'appli, pas par l'IA.
   « Toi » à côté du « Modèle » : dessins début et fin du mouvement (rd/pos/<nom>-a|b.webp). Rien de la vidéo n'est gardé. */
let cForm = null;
const FORM_PTS = () => [['pieds', T('Pieds et appuis', 'Feet and base')], ['dos', T('Dos', 'Back')], ['buste', T('Buste', 'Torso')], ['epaules', T('Épaules', 'Shoulders')], ['amplitude', T('Amplitude', 'Range of motion')], ['vitesse', T('Vitesse et contrôle', 'Speed and control')]];
const FORM_SCH = {type: 'object', properties: {lisible: {type: 'boolean'}, raison: {type: 'string'}, exercice_vu: {type: 'string'}, repetitions: {type: 'integer'},
  observations: {type: 'object', properties: {pied_proche: {type: 'string', enum: ['appui_machine', 'sol', 'en_l_air', 'cache']}, pied_loin: {type: 'string', enum: ['appui_machine', 'sol', 'en_l_air', 'cache']}, pieds_pareils_voulus: {type: 'boolean'}, position_1: {type: 'string'}, position_2: {type: 'string'}, differences: {type: 'array', items: {type: 'string'}}}, required: ['pied_proche', 'pied_loin', 'pieds_pareils_voulus', 'position_1', 'position_2'], propertyOrdering: ['pied_proche', 'pied_loin', 'pieds_pareils_voulus', 'position_1', 'position_2', 'differences']},
  verifications: {type: 'array', items: {type: 'object', properties: {point: {type: 'string', enum: ['pieds', 'dos', 'buste', 'epaules', 'amplitude', 'vitesse']}, etat: {type: 'string', enum: ['bien', 'moyen', 'mauvais', 'pas_visible']}, constat: {type: 'string'}}, required: ['point', 'etat', 'constat']}},
  corrections: {type: 'array', items: {type: 'object', properties: {titre: {type: 'string'}, constat: {type: 'string'}, conseil: {type: 'string'}, seconde: {type: 'number'}, genre: {type: 'string', enum: ['corriger', 'plus']}, modele: {type: 'string', enum: ['A', 'B', 'aucun']}, retourner: {type: 'boolean'}, repere: {type: 'string', enum: ['epaule', 'coude', 'poignet', 'hanche', 'genou', 'cheville', 'aucun']}, direction: {type: 'string', enum: ['avant', 'arriere', 'haut', 'bas', 'aucune']}, certain: {type: 'boolean'}, vu_sur: {type: 'integer'}}, required: ['titre', 'constat', 'conseil', 'seconde', 'genre', 'certain', 'vu_sur'], propertyOrdering: ['titre', 'constat', 'seconde', 'vu_sur', 'certain', 'genre', 'conseil', 'modele', 'retourner', 'repere', 'direction']}},
  danger_visible: {type: 'boolean'}, securite: {type: 'string'}, evolution: {type: 'string'}}, required: ['lisible'], propertyOrdering: ['lisible', 'raison', 'exercice_vu', 'repetitions', 'observations', 'verifications', 'corrections', 'danger_visible', 'securite', 'evolution']};
/* 12.202.0 : exemple du champ « Ce que tu cherches » adapté à l'exercice */
const FORM_EX = {row: ['sentir plus mon dos que mes bras', 'feel my back more than my arms'], pull: ['sentir plus mon dos que mes bras', 'feel my back more than my arms'], squat: ['mes genoux rentrent vers l’intérieur', 'my knees cave in'], lunge: ['je perds l’équilibre en descendant', 'I lose my balance going down'], legpress: ['mon bas du dos décolle en bas', 'my lower back lifts at the bottom'], hinge: ['sentir mes ischios, pas mon bas du dos', 'feel my hamstrings, not my lower back'], thrust: ['sentir mes fessiers plus que mes cuisses', 'feel my glutes more than my thighs'], push: ['mes épaules font mal en bas', 'my shoulders hurt at the bottom'], dip: ['mes épaules font mal en bas', 'my shoulders hurt at the bottom'], ohp: ['mon dos se cambre en poussant', 'my back arches when I press'], lat: ['mes trapèzes travaillent trop', 'my traps take over'], fraise: ['mes trapèzes travaillent trop', 'my traps take over'], curl: ['je balance le corps à la fin', 'I swing my body at the end'], tri: ['mes coudes bougent', 'my elbows move'], calf: ['je ne sens pas assez mes mollets', 'I don’t feel my calves enough'], legcurl: ['mes hanches se soulèvent', 'my hips lift'], legext: ['j’ai mal au genou en haut', 'my knee hurts at the top']};
const formEx = n => { let k = ''; try { k = PoseRules.kindOf(formKind(n)); } catch (e) {} const x = FORM_EX[k] || ['ce que tu veux améliorer', 'what you want to improve']; return esc(T('ex. ' + x[0], 'e.g. ' + x[1])); };
/* 12.203.0 : barre de progression de l'analyse (étape 1 : mesure sur le téléphone ; étape 2 : le coach, durée estimée d'après les dernières analyses) */
const formEst = () => { const v = +localStorage.getItem('rl-formt'); return v > 5 && v < 300 ? v : 40; };
function formProg() {
  const F = cForm, P = F && F.prog, b = $('#cfpb'), t = $('#cfpt'); if (!P || !b || !t) return;
  let pct = 2, tx = '';
  if (P.ph === 0) tx = T('Préparation de l’outil de mesure (plus long la première fois)…', 'Getting the measuring tool ready (longer the first time)…');
  else if (P.ph === 1) { pct = 3 + 42 * (P.n ? P.i / P.n : 0); tx = P.pose ? T(`Étape 1 sur 2 · Mesure de ton mouvement ${P.i}/${P.n}`, `Step 1 of 2 · Measuring your movement ${P.i}/${P.n}`) : T(`Étape 1 sur 2 · Lecture de la vidéo ${P.i}/${P.n}`, `Step 1 of 2 · Reading the video ${P.i}/${P.n}`); }
  else { const el = (Date.now() - P.t2) / 1000, est = formEst(), left = Math.max(0, Math.round(est - el)); pct = 45 + 53 * Math.min(1, el / est); tx = T(`Étape 2 sur 2 · Le coach regarde ta technique · ${left > 3 ? `environ ${left} s` : 'presque fini'}`, `Step 2 of 2 · The coach is checking your form · ${left > 3 ? `about ${left} s` : 'almost done'}`); }
  b.style.width = Math.round(pct) + '%'; t.textContent = tx;
}
const formKind = n => { try { const L = exerciseGuideEntry(n); return [L && !L.custom ? L.name : '', n].join(' '); } catch (e) { return n || ''; } };
const formKey = n => { try { return exerciseKey(n); } catch (e) { return norm(n); } };
const FORM_LV = () => [T('Propre', 'Clean'), T('À peaufiner', 'Could be sharper'), T('À corriger', 'Needs fixing')], FORM_LC = ['#22c55e', '#eab308', '#f97316'];
const formLv = R => { const k = R.corrections.filter(x => x.genre === 'corriger').length; return R.securite || k > 1 ? 2 : k ? 1 : 0; };
const formLogTx = x => x.l == null ? `${x.s}/100` : FORM_LV()[x.l];
/* Dessin du mouvement : celui de l'exercice, sinon le même mouvement avec un autre matériel (même nom sans le matériel, même muscle) */
const FORM_EQ = /\b(barbell|dumbbell|cable|lever|smith|band|kettlebell|machine|leverage|sled|ez|with|bar|db|v|2|ii)\b/g;
function formModel(name) {
  try { const L = exerciseGuideEntry(name); if (!L || L.custom) return null; const ok = x => rdOf(x) && RD_POS.has(rdOf(x)); if (ok(L)) return {s: rdOf(L), n: name};
    const k = x => String(x).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(FORM_EQ, ' ').trim().split(/\s+/).sort().join(' '), w = k(L.name); if (!w) return null;
    const M = LIB.find(x => x !== L && ok(x) && x.p[0] === L.p[0] && k(x.name) === w); return M ? {s: rdOf(M), n: M.name, near: 1} : null; } catch (e) { return null; }
}
const formT = v => isEN() ? (+v).toFixed(1) : (+v).toFixed(1).replace('.', ',');
function coachFormOpen(name) { cForm = {name: name || '', ask: !name, goal: '', busy: false, res: null, err: ''}; modal(`${shHead(`${T('Analyser ma technique', 'Check my form')} <span class="cfbeta">${T('Bêta', 'Beta')}</span>`)}<div class="sbd" id="cfb"></div>`, {fs: true, id: 'cform'}); coachFormDraw(); }
function coachFormDraw() {
  const b = $('#cfb'), F = cForm; if (!b || !F) return; const H = (S.formLog || {})[formKey(F.name)] || [], R = F.res;
  const hist = H.length ? `<details style="margin-top:14px"${R ? '' : ' open'}><summary class="small muted">${T(`Tes analyses de cet exercice (${H.length})`, `Your checks of this exercise (${H.length})`)}</summary>${H.slice().reverse().map(x => `<p class="small" style="margin:6px 0"><b>${formLogTx(x)}</b> · ${fdLbl(x.d, true)}${(x.c || []).length ? ' · ' + esc(x.c.join(' · ')) : ''}</p>`).join('')}</details>` : '';
  if (R && R.lisible) { const lv = formLv(R), M = F.model, P = FORM_PTS();
    const A = F.frames && F.frames.ana, card = x => { const f0 = F.frames && F.frames.length ? F.frames.reduce((a, y) => Math.abs(y.t - x.seconde) < Math.abs(a.t - x.seconde) ? y : a) : null, fr = x.img ? {u: x.img, t: x.at} : f0, md = M && (x.modele === 'A' || x.modele === 'B') ? `rd/pos/${M.s}-${x.modele.toLowerCase()}.webp` : '';
      return `<div class="card cfc"><span class="cfg" style="--c:${x.genre === 'corriger' ? '#f97316' : 'var(--accent)'}">${x.genre === 'corriger' ? T('À corriger', 'To fix') : T('À améliorer si tu veux', 'Nice to have')}${x.mes ? ' · ' + T('mesuré', 'measured') : ''}</span><b>${esc(x.titre)}</b>
        ${fr ? `<div class="cfv${md ? '' : ' solo'}"><figure><img src="${fr.u}" alt="" data-act="ph-full"><figcaption>${T(`Toi, à ${formT(fr.t)} s`, `You, at ${formT(fr.t)} s`)}</figcaption></figure>${md ? `<figure><img src="${md}" alt="" data-act="ph-full"${x.retourner ? ' class="flip"' : ''} onerror="this.closest('.cfv').classList.add('solo');this.closest('figure').remove()"><figcaption>${T('Modèle', 'Model')}</figcaption></figure>` : ''}</div>` : ''}
        <p class="small"><b>${T('Ce que je vois', 'What I see')} :</b> ${esc(x.constat)}</p><p class="small"><b>${T('Essaie', 'Try')} :</b> ${esc(x.conseil)}</p></div>`; };
    const used = M && F.frames && R.corrections.some(x => x.modele === 'A' || x.modele === 'B');
    b.innerHTML = `<div class="cflv" style="--c:${FORM_LC[lv]}">${ic(lv ? 'wrench' : 'check', 20)}<div><b>${FORM_LV()[lv]}</b><small>${esc(F.name)}${R.reps ? ` · ${T(`${R.reps} répétition${R.reps > 1 ? 's' : ''} vue${R.reps > 1 ? 's' : ''}`, `${R.reps} rep${R.reps > 1 ? 's' : ''} seen`)}` : ''}</small></div></div>
      ${R.securite ? `<p class="small" style="color:#f97316;margin:10px 0 0">${ic('alert', 13)} ${esc(R.securite)}</p>` : ''}${R.evolution ? `<p class="small" style="margin:10px 0 0">${esc(R.evolution)}</p>` : ''}
      ${A ? `<figure class="cfpl"><canvas id="cfplay"></canvas><figcaption>${T('Ton mouvement au ralenti · touche pour mettre en pause', 'Your movement in slow motion · tap to pause')}</figcaption></figure>` : ''}
      ${R.corrections.length ? R.corrections.map(card).join('') : `<p style="margin:12px 0">${T('Rien à corriger sur cette vidéo. Garde cette technique.', 'Nothing to fix in this video. Keep that form.')}</p>`}
      <label style="margin-top:14px">${T('Ce que j’ai vérifié', 'What I checked')}</label><div class="cfp">${R.verifs.map(x => { const st = {bien: ['check', '#22c55e'], moyen: ['minus', '#eab308'], mauvais: ['alert', '#f97316'], pas_visible: ['help', 'var(--muted)']}[x.etat]; return `<div><span style="color:${st[1]}">${ic(st[0], 15)}</span><p class="small"><b>${(P.find(p => p[0] === x.point) || ['', ''])[1]}</b> · ${x.etat === 'pas_visible' ? `<span class="muted">${T('pas visible', 'not visible')}</span>` : esc(x.constat)}</p></div>`; }).join('')}</div>
      ${A ? `<label style="margin-top:14px">${T('Ce que l’appli a mesuré', 'What the app measured')}</label><ul class="cfm">${A.facts.map(x => `<li class="small">${esc(x)}</li>`).join('')}</ul>` : ''}
      <p class="small muted" style="margin:10px 0">${A ? T('Mesures faites sur ton téléphone avec MediaPipe (Google), d’après une seule caméra : ce sont des estimations. ', 'Measured on your phone with MediaPipe (Google), from a single camera: these are estimates. ') : ''}${used ? `${M.near ? T(`Le modèle est un exercice proche : ${esc(M.n)}. `, `The model is a similar exercise: ${esc(M.n)}. `) : ''}${T('Dessins : RepDB (repdb.co). ', 'Drawings: RepDB (repdb.co). ')}` : ''}${T('Analyse en bêta : l’IA peut se tromper. Si un mouvement fait mal, arrête et consulte.', 'Form check in beta: AI can be wrong. If a movement hurts, stop and see a professional.')}</p>
      <button class="btn primary block" data-act="coach-form-ask">${ic('bot', 15)} ${T('En parler au coach', 'Talk to the coach about it')}</button><button class="btn block ghost" data-act="coach-form-new" style="margin-top:6px">${T('Analyser une autre vidéo', 'Check another video')}</button>${hist}`; try { iconize(b); } catch (e) {} formPlay(); return; }
  b.innerHTML = `${F.ask ? `<label>${T('Exercice', 'Exercise')}</label><input id="cfname" value="${esc(F.name)}" placeholder="${T('ex. Squat', 'e.g. Squat')}">` : `<b>${esc(F.name)}</b>`}
    <label style="margin-top:10px">${T('Ce que tu cherches ou ce qui te gêne (facultatif)', 'What you’re after or what bothers you (optional)')}</label><input id="cfgoal" maxlength="140" value="${esc(F.goal)}" placeholder="${formEx(F.name)}" ${F.busy ? 'disabled' : ''}>
    <p class="small muted" style="margin:10px 0">${PoseRules.kindOf(formKind(F.name)) === 'lat' ? T('Filme ta série de face, téléphone à hauteur du torse, tout le corps visible.', 'Film your set from the front, phone at chest height, your whole body visible.') : T('Filme ta série de côté, téléphone à hauteur du torse, les deux pieds et tout le corps visibles.', 'Film your set from the side, phone at chest height, both feet and your whole body visible.')}</p>
    ${R && !R.lisible ? `<p class="small" style="color:#f97316;margin:8px 0">${ic('alert', 13)} ${T('Vidéo difficile à analyser', 'Video hard to analyze')} : ${esc(R.raison || T('reprends-la plus nette', 'retake it clearer'))}</p>` : ''}
    ${F.err ? `<p class="small" style="color:#f97316;margin:8px 0">${esc(F.err)}</p>` : ''}
    <label class="btn primary block${F.busy ? ' disabled' : ''}" style="margin-top:8px">${F.busy ? '<span class="cdots" aria-hidden="true"><i></i><i></i><i></i></span>' : ic('film', 16) + ' '}<span id="cfbusy" role="status">${F.busy ? T('Analyse en cours', 'Analyzing') : T('Filmer ou choisir une vidéo', 'Film or choose a video')}</span><input type="file" accept="video/*" data-cform="1" hidden ${F.busy ? 'disabled' : ''}></label>
    ${F.busy ? `<div class="cfprog" aria-hidden="true"><i id="cfpb"></i></div><p class="small muted" id="cfpt" style="margin:6px 0 0"></p>` : ''}
    <p class="small muted" style="margin:8px 0 0">${T('La vidéo n’est pas gardée : seuls le résultat et les corrections restent dans ton historique.', 'The video isn’t kept: only the result and fixes stay in your history.')}</p>${hist}`;
  try { iconize(b); } catch (e) {}
}
const fileUrl = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(f); });
/* Moments à regarder : 4 par seconde. Vidéo longue : 8 s serrées au milieu (32 images), plus 8 images réparties sur le reste */
function formTimes(d) {
  const N = 40, HZ = 4; if (d <= N / HZ) { const n = Math.max(6, Math.round(d * HZ)); return Array.from({length: n}, (_, i) => (i + .5) * d / n); }
  const a = (d - 8) / 2, L = Array.from({length: 32}, (_, i) => a + i / HZ); for (let i = 0; i < 4; i++) L.push((i + .5) * a / 4, d - (i + .5) * a / 4); return L.sort((x, y) => x - y);
}
/* 12.163.0 : avec la mesure du corps, 6 images par seconde ; 12.203.0 : toujours toute la vidéo (90 images au plus, réparties) : le compte des répétitions couvre toute la série */
function poseTimes(d) { const n = Math.max(12, Math.min(90, Math.round(d * 6))); return Array.from({length: n}, (_, i) => (i + .5) * d / n); }
function formEnds(L) {
  let best = -1, r = [0, 0]; for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length && L[b].t - L[a].t <= 1.8; b++) { let d = Infinity; for (let dy = -3; dy < 4; dy++) for (let dx = -3; dx < 4; dx++) { let e = 0; for (let y = 4; y < 28; y++) for (let x = 4; x < 28; x++) e += Math.abs(L[a].g[y * 32 + x] - L[b].g[(y + dy) * 32 + x + dx]); if (e < d) d = e; } /* décalage de la caméra retiré */ if (d > best) { best = d; r = [a, b]; } } return r;
}
/* u = image nette (écran), s = la même avec l'heure dans une bande noire au-dessus (pour l'IA) */
async function vidFrames(f, onN, pose, kind) {
  const url = URL.createObjectURL(f), v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
  try { await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('video')); setTimeout(() => no(new Error('délai')), 15000); });
    if (!isFinite(v.duration)) await new Promise(ok => { const to = setTimeout(ok, 3000); v.ondurationchange = () => { if (isFinite(v.duration)) { clearTimeout(to); ok(); } }; v.currentTime = 1e7; }); /* vidéo sans durée écrite */
    const d = v.duration && isFinite(v.duration) ? v.duration : 10, W = v.videoWidth, Hh = v.videoHeight; if (!W || !Hh) throw new Error('video'); const k = Math.min(1, 720 / Math.max(W, Hh)), w = Math.round(W * k), h = Math.round(Hh * k), bar = 34;
    const c = document.createElement('canvas'), c2 = document.createElement('canvas'); c.width = c2.width = w; c.height = h; c2.height = h + bar; const g = c.getContext('2d'), g2 = c2.getContext('2d'), T0 = pose ? poseTimes(d) : formTimes(d), out = [], aiStep = pose ? Math.ceil(T0.length / 45) : 1, t00 = Date.now(), cs = document.createElement('canvas'); cs.width = cs.height = 32; const gs = cs.getContext('2d', {willReadFrequently: true});
    const seek = t => new Promise(ok => { const done = () => { v.removeEventListener('seeked', done); clearTimeout(to); ok(); }, to = setTimeout(done, 3000); v.addEventListener('seeked', done); v.currentTime = t; });
    let skip = 1;
    for (let i = 0; i < T0.length; i++) { if (i > 8 && i % skip) continue; const t = Math.min(d - .05, T0[i]); await seek(t);
      g.drawImage(v, 0, 0, w, h); let p = null; if (pose) try { p = pose.detect(c, t * 1000); } catch (e) { pose = null; }
      const o = {t, u: c.toDataURL('image/jpeg', .75), p}; out.push(o);
      if (i % (aiStep * skip) === 0) { g2.fillStyle = '#000'; g2.fillRect(0, 0, w, bar); g2.fillStyle = '#fff'; g2.font = 'bold 24px sans-serif'; g2.fillText(`${t.toFixed(2)} s`, 8, 26); g2.drawImage(c, 0, bar); gs.drawImage(c, 0, 0, 32, 32); const px = gs.getImageData(0, 0, 32, 32).data; o.s = c2.toDataURL('image/jpeg', .72); o.g = Float32Array.from({length: 1024}, (_, q) => px[q * 4] + px[q * 4 + 1] + px[q * 4 + 2]); }
      if (i === 8) skip = Math.max(1, Math.ceil((Date.now() - t00) / 9 * T0.length / 45000)); /* téléphone lent : moins d'images, 45 s au plus */
      if (onN) onN(i + 1, T0.length); }
    /* Mesure du corps (pose.js) : répétitions, angles, constats. Les deux bouts du mouvement viennent d'elle ; sinon, des deux images les plus différentes (12.162.0) */
    let A = null; if (pose) try { A = PoseRules.analyze(out, kind); } catch (e) {} out.w = w; out.h = h;
    const AI = out.filter(x => x.s), idx = t => out.reduce((a, x, n) => Math.abs(x.t - t) < Math.abs(out[a].t - t) ? n : a, 0); let i1, i2;
    if (A && A.reps && A.ext.length && A.flex.length) { const m = L => A.G[L[Math.floor(L.length / 2)]].t; i1 = idx(m(A.ext)); i2 = idx(m(A.flex)); } else { const E = formEnds(AI); i1 = out.indexOf(AI[E[0]]); i2 = out.indexOf(AI[E[1]]); }
    const tall = Hh >= W, zm = [];
    for (const q of i1 === i2 ? [i1] : [i1, i2]) { await seek(out[q].t); for (const half of [0, 1]) { const sw = tall ? W : W * .56, sh = tall ? Hh * .56 : Hh, sx = tall ? 0 : half * W * .44, sy = tall ? half * Hh * .44 : 0, z = Math.min(1, 1024 / Math.max(sw, sh)); c2.width = Math.round(sw * z); c2.height = Math.round(sh * z) + bar;
      g2.fillStyle = '#000'; g2.fillRect(0, 0, c2.width, bar); g2.fillStyle = '#fff'; g2.font = 'bold 24px sans-serif'; g2.fillText(`ZOOM ${out[q].t.toFixed(2)} s`, 8, 26); g2.drawImage(v, sx, sy, sw, sh, 0, bar, c2.width, c2.height - bar); zm.push(c2.toDataURL('image/jpeg', .8)); } }
    /* 12.164.0 : l'IA ne voit que la zone des répétitions (pas l'installation ni le relevé de la fin) */
    if (A && A.cut) { const q = out.filter(x => x.s && x.t >= A.zone[0] - .05 && x.t <= A.zone[1] + .05); if (q.length >= 6) out.forEach(x => { if (x.s && !q.includes(x)) delete x.s; }); }
    /* 12.203.0 : 20 images au plus pour le coach (réponse plus rapide) : d'abord les deux bouts des répétitions, puis réparties dans le temps */
    { const C = out.filter(x => x.s); if (pose && C.length > 20) { const keep = new Set(), near = tt => C.reduce((p, x) => Math.abs(x.t - tt) < Math.abs(p.t - tt) ? x : p);
      if (A && A.reps) { const E = (A.flexT || []).concat(A.extT || []).filter(tt => tt >= C[0].t - .3 && tt <= C[C.length - 1].t + .3).sort((x, y) => x - y); const m = Math.min(12, E.length); for (let j = 0; j < m; j++) keep.add(near(E[Math.floor((j + .5) * E.length / m)])); }
      for (let j = 0; j < 20 && keep.size < 20; j++) keep.add(C[Math.floor((j + .5) * C.length / 20)]); for (const x of C) if (keep.size < 20) keep.add(x);
      for (const x of C) if (!keep.has(x)) delete x.s; } }
    out.forEach(x => { delete x.g; }); out.zooms = zm; out.ends = [out[i1].t, out[i2].t]; out.ana = A;
    return out; } finally { URL.revokeObjectURL(url); }
}
const formPic = async u => { const r = await fetch(u); if (!r.ok) throw new Error('img'); return fileUrl(await r.blob()); };
function formPrompt(F, how, M, steps, old) {
  return T(`Tu es un coach de musculation expérimenté et honnête. Analyse la technique de « ${F.name} » dans ${how}.${M ? ` Les 2 DERNIÈRES images sont des dessins de référence (pas l'utilisateur) : MODÈLE A puis MODÈLE B, les deux positions extrêmes ${M.near ? `d'un exercice proche (${M.n}) ; la machine peut être différente` : 'de cet exercice'}.` : ''}${steps ? ` Consignes de l'exercice : ${steps}` : ''}${F.goal ? ` Ce que l'utilisateur cherche ou ce qui le gêne : « ${F.goal} ». Tiens-en compte.` : ''}

Si c'est trop sombre, coupé, flou, trop loin, ou si on ne voit pas cet exercice : lisible = false et la raison en une phrase.

Sinon, regarde d'abord tout le mouvement et trouve les répétitions (repetitions = nombre vu), la position de départ et la position de fin. Réponds dans cet ordre :
0. observations : des FAITS, avant tout jugement. Sers-toi surtout des images marquées ZOOM. pied_proche et pied_loin (le plus proche et le plus loin de la caméra) : suis chaque jambe du genou jusqu'à la chaussure et dis sur quoi elle est VRAIMENT posée ; un appui de machine vide est un indice que l'autre pied est ailleurs. pieds_pareils_voulus = true si l'exercice se fait normalement avec les deux pieds posés au même endroit. position_1 et position_2 : aux deux bouts du mouvement, où sont les mains, les coudes (ou les genoux et les hanches) PAR RAPPORT au buste ou au sol. Un appui (siège, banc, coussin, dossier) caché par le corps, les vêtements ou l'angle de la caméra n'est PAS absent : ne dis jamais que la personne décolle, se lève ou n'est pas assise sans voir clairement un espace entre elle et l'appui. S'installer avant la série ou se relever après n'est pas une répétition : ne le juge pas.${M ? ' differences : ce qui est différent entre l\'utilisateur et les dessins au même moment (pieds, coudes, buste, hanches), même petit ; pas la machine ni les vêtements.' : ''}
1. verifications : les 6 points, un par un (pieds, dos, buste, epaules, amplitude, vitesse), en accord avec tes observations. constat = un fait précis avec un repère du corps, en 14 mots au plus (exemple : « coudes arrêtés à la hauteur des côtes »). Interdit d'écrire seulement « bien », « stable », « complet » ou « maîtrisé ». Un point caché ou hors cadre = pas_visible, ne devine jamais.
2. corrections : de 0 à 3. Une technique propre a 0 correction, c'est un bon résultat. N'invente rien pour remplir, mais ne cache pas un petit détail vu dans tes observations : mets-le en « plus ». Chaque correction doit se voir clairement sur l'image à « seconde » (l'heure écrite en haut) et revenir dans les autres répétitions. vu_sur = le nombre de répétitions où tu la VOIS (pas où tu la supposes) ; certain = false si une partie est cachée, floue ou si tu hésites. Une correction pas certaine ou vue sur une seule répétition n'est pas montrée : ne l'écris que si tu en es sûr. genre = « corriger » pour un vrai défaut, « plus » pour un détail facultatif. constat = ce qui se voit ; conseil = quoi faire, en une phrase. repere = l'articulation à montrer d'une flèche sur la photo (epaule, coude, poignet, hanche, genou, cheville ; aucun si ça ne se montre pas) ; direction = vers où elle doit aller (avant = devant la personne, arriere = derrière elle, haut, bas ; aucune = juste l'entourer).${M ? ' modele = A ou B si ce dessin montre la bonne position AU MÊME MOMENT du mouvement et aide à comprendre cette correction, sinon aucun ; retourner = true si le dessin regarde du côté opposé à l\'utilisateur.' : ' modele = aucun.'}
3. danger_visible = true seulement si un danger réel et immédiat SE VOIT sur une image (dos très arrondi sous la charge, charge qui tombe…). Alors securite = une phrase de 20 mots au plus. Sinon danger_visible = false et securite = "". Jamais de prévention générale (« attention à », « pense à », « assure-toi »).

À ne pas faire : des conseils généraux qui ne viennent pas des images ; deux conseils qui se contredisent ; reprocher un bras tendu ou un bon étirement en position allongée s'il est contrôlé ; reprocher une légère inclinaison stable du buste ; parler de « phase excentrique », « concentrique », « scapulaire » ou de numéros d'image. Mots simples. Aucun diagnostic médical.${old && (old.c || []).length ? ` Analyse précédente (${old.d}) : ${(old.c || []).length ? 'à corriger : ' + old.c.join(', ') : 'rien à corriger'}. evolution = une phrase qui dit si c'est mieux, seulement si la différence se voit vraiment ; sinon vide, et jamais dans un autre champ.` : ''} Réponds en français, tutoie.`,
  `You are an experienced, honest strength coach. Analyze the form of “${F.name}” in ${how}.${M ? ` The LAST 2 images are reference drawings (not the user): MODEL A then MODEL B, the two end positions of ${M.near ? `a similar exercise (${M.n}); the machine may differ` : 'this exercise'}.` : ''}${steps ? ` Exercise instructions: ${steps}` : ''}${F.goal ? ` What the user is after or what bothers them: “${F.goal}”. Take it into account.` : ''}

If it is too dark, cropped, blurry, too far, or doesn't show this exercise: lisible = false and the reason in one sentence.

Otherwise, first look at the whole movement and find the reps (repetitions = number seen), the start position and the end position. Answer in this order:
0. observations: FACTS, before any judgment. Rely mostly on the images marked ZOOM. pied_proche and pied_loin (the foot nearest to and farthest from the camera): follow each leg from knee to shoe and say what it is REALLY resting on (appui_machine = machine footrest, sol = floor, en_l_air = in the air, cache = hidden); an empty machine footrest is a clue that the other foot is elsewhere. pieds_pareils_voulus = true if the exercise is normally done with both feet placed the same way. position_1 and position_2: at both ends of the movement, where the hands and elbows (or knees and hips) are RELATIVE to the torso or the floor. A support (seat, bench, pad, backrest) hidden by the body, clothes or the camera angle is NOT missing: never say the person lifts off, stands up or isn't seated unless you clearly see a gap between them and the support. Getting set before the set or standing up after it is not a rep: don't judge it.${M ? ' differences: what differs between the user and the drawings at the same moment (feet, elbows, torso, hips), even if small; not the machine or clothes.' : ''}
1. verifications: the 6 points, one by one (pieds = feet, dos = back, buste = torso, epaules = shoulders, amplitude = range of motion, vitesse = speed and control), consistent with your observations. constat = a precise fact with a body landmark, 14 words at most (example: “elbows stop level with the ribs”). Never write only “good”, “stable”, “full” or “controlled”. A hidden or out-of-frame point = pas_visible, never guess.
2. corrections: 0 to 3. Clean form has 0 corrections, and that's a good result. Don't make things up to fill the list, but don't hide a small detail seen in your observations: list it as “plus”. Each correction must be clearly visible in the image at “seconde” (the time written at the top) and repeat in the other reps. vu_sur = the number of reps where you SEE it (not where you assume it); certain = false if part of it is hidden or blurry, or if you hesitate. A correction that isn't certain or is seen on only one rep isn't shown: only write it if you're sure. genre = “corriger” for a real flaw, “plus” for an optional detail. constat = what is visible; conseil = what to do, in one sentence. repere = the joint to point at with an arrow on the photo (epaule = shoulder, coude = elbow, poignet = wrist, hanche = hip, genou = knee, cheville = ankle; aucun if it can't be pointed at); direction = where it should go (avant = in front of the person, arriere = behind them, haut = up, bas = down; aucune = just circle it).${M ? ' modele = A or B if that drawing shows the right position AT THE SAME MOMENT of the movement and helps explain this correction, otherwise aucun; retourner = true if the drawing faces the opposite way from the user.' : ' modele = aucun.'}
3. danger_visible = true only if a real, immediate danger CAN BE SEEN in an image (very rounded back under load, weight falling…). Then securite = one sentence, 20 words at most. Otherwise danger_visible = false and securite = "". Never general prevention (“be careful”, “make sure”).

Don't: give generic advice that doesn't come from the images; give two tips that contradict each other; criticize straight arms or a good stretch in the lengthened position when it's controlled; criticize a slight, stable torso lean; use words like “eccentric”, “concentric”, “scapular” or image numbers. Plain words. No medical diagnosis.${old && (old.c || []).length ? ` Previous check (${old.d}): ${(old.c || []).length ? 'to fix: ' + old.c.join(', ') : 'nothing to fix'}. evolution = one sentence saying if it's better, only if the difference really shows; otherwise empty, and never in another field.` : ''} Answer in English.`);
}
/* 12.162.0 : un pied sur l'appui et l'autre non, alors que l'exercice les veut pareils : l'appli le dit elle-même, même si l'IA conclut « pieds bien placés » */
function formFeet(R, o, t, hasM) {
  const P = {appui_machine: T('sur l’appui', 'on the footrest'), sol: T('au sol', 'on the floor'), en_l_air: T('en l’air', 'in the air')}, a = o && P[o.pied_proche], b = o && P[o.pied_loin]; if (!a || !b || a === b || o.pieds_pareils_voulus !== true) return R;
  const tx = T(`Un pied est ${a}, l’autre est ${b}.`, `One foot is ${a}, the other is ${b}.`), v = R.verifs.find(x => x.point === 'pieds'); if (v) { if (v.etat === 'bien' || v.etat === 'pas_visible') { v.etat = 'moyen'; v.constat = tx; } } else R.verifs.unshift({point: 'pieds', etat: 'moyen', constat: tx});
  if (R.corrections.length < 3 && !R.corrections.some(x => /pied|foot|feet/i.test(x.titre + ' ' + x.constat))) R.corrections.push({titre: T('Place tes deux pieds de la même façon', 'Place both feet the same way'), constat: tx, conseil: T('Mets les deux pieds au même endroit : tu seras plus stable.', 'Put both feet in the same place: you’ll be steadier.'), seconde: t || 0, genre: 'plus', modele: hasM ? 'A' : '', retourner: false, cert: true, vu: 99});
  return R;
}
/* 12.163.0 : ce que l'appli a mesuré passe avant l'impression de l'IA : nombre de répétitions, et constats mesurés ajoutés s'ils manquent (3 corrections au plus) */
/* 12.203.0 : exercices où le buste ne travaille pas (mollets, leg curl, leg extension) : pas de remarque sur le buste, sauf danger */
const FORM_NOTORSO = ['calf', 'legcurl', 'legext'], FORM_TORSO = /\b(buste|dos|nuque|t[eê]te|posture|poitrine|torso|back|neck|head|chest)\b/i;
function formPose(R, A, hasM, kd) {
  if (!R.lisible) return R;
  if (FORM_NOTORSO.includes(kd || (A && A.kind))) { R.corrections = R.corrections.filter(x => x.mes || !FORM_TORSO.test(x.titre + ' ' + x.constat)); R.verifs = R.verifs.filter(v => !/^(dos|buste|tete|nuque)$/.test(v.point) || v.etat === 'mauvais'); }
  /* 12.164.0 : on ne montre que ce que l'IA a vu clairement, sur au moins 2 répétitions (1 si la vidéo n'en a qu'une), et que les mesures ne contredisent pas */
  const n = A && A.reps || R.reps, need = Math.min(2, Math.max(1, n || 1)); R.out = [];
  R.corrections = R.corrections.filter(x => { if (x.mes) return true; const why = !x.cert ? 'doute' : x.vu < need ? 'vu' : A ? PoseRules.contra(A, x.titre + ' ' + x.constat + ' ' + x.conseil) : ''; if (why) R.out.push(why + ' : ' + x.titre); return !why; });
  if (A) for (const v of R.verifs) { const k = (v.etat === 'moyen' || v.etat === 'mauvais') && PoseRules.contra(A, v.constat); if (!k) continue; v.etat = 'bien';
    v.constat = k === 'seat' ? T('Bassin à la même hauteur pendant les répétitions (mesuré).', 'Hips at the same height during the reps (measured).') : k === 'swing' ? T(`Buste presque fixe : ${A.swing}° de mouvement (mesuré).`, `Torso almost still: ${A.swing}° of movement (measured).`) : k === 'depth' ? T('Assez bas à chaque répétition (mesuré).', 'Deep enough on every rep (measured).') : A.kind === 'legext' ? T(`Jambe tendue jusqu’à ${A.rng.kn[1]}° au genou (mesuré).`, `Leg straightens to ${A.rng.kn[1]}° at the knee (measured).`) : T(`Bras allongés jusqu’à ${A.rng.el[1]}° au coude (mesuré).`, `Arms reach ${A.rng.el[1]}° at the elbow (measured).`); }
  if (A && R.securite && PoseRules.contra(A, R.securite)) R.securite = '';
  if (!A) return R; if (A.reps) R.reps = A.reps;
  for (const c of A.cands) { const same = R.corrections.find(x => x.repere === c.joint || x.titre === c.titre);
    if (same) { if (!same.direction) same.direction = c.dir; continue; } if (R.corrections.length >= 3) break;
    R.corrections.push({titre: c.titre, constat: c.constat, conseil: c.conseil, seconde: c.t, genre: 'plus', modele: hasM ? c.end : '', retourner: false, repere: c.joint, direction: c.dir, mes: 1});
    const pt = c.joint === 'epaule' ? 'buste' : 'amplitude', v = R.verifs.find(x => x.point === pt); if (v && v.etat === 'bien') { v.etat = 'moyen'; v.constat = c.constat; } }
  return R;
}
/* Photo de chaque correction : la vraie image, le squelette et la flèche partant de la vraie articulation */
async function formShots(F) {
  const A = F.frames && F.frames.ana; if (!A || !F.res) return;
  for (const x of F.res.corrections) try { const n = PoseRules.near(A, x.seconde), im = new Image(); im.src = A.G[n].u; await im.decode(); const cv = document.createElement('canvas'); cv.width = F.frames.w; cv.height = F.frames.h;
    /* 12.163.1 : le pied à corriger est souvent le pied caché ; la flèche irait sur le bon pied : on n'en met pas */
    const o = F.res.obs, hid = x.repere === 'cheville' && (/pied|foot|feet/i.test(x.titre + ' ' + x.constat) || x.repere === 'cheville') && o && o.pied_proche === 'appui_machine' && o.pied_loin !== 'appui_machine';
    x.arrow = PoseDraw.frame(cv, im, A, n, hid ? {} : {joint: x.repere, dir: x.direction}); x.img = cv.toDataURL('image/jpeg', .82); x.at = A.G[n].t; } catch (e) {}
}
/* Le mouvement rejoué au ralenti avec le squelette et le compte des répétitions (images gardées en mémoire le temps de l'écran seulement) */
let formPlayT = 0;
function formPlay() {
  clearInterval(formPlayT); const cv = $('#cfplay'), F = cForm, A = F && F.frames && F.frames.ana; if (!cv || !A) return;
  cv.width = F.frames.w; cv.height = F.frames.h; const IM = A.G.map(() => null), g = cv.getContext('2d'); let n = 0, stop = false; cv.onclick = () => { stop = !stop; };
  const step = () => { if (!cv.isConnected || cForm !== F) { clearInterval(formPlayT); return; } if (stop) return; if (!IM[n]) { IM[n] = new Image(); IM[n].src = A.G[n].u; }
    if (IM[n].complete && IM[n].naturalWidth) { PoseDraw.frame(cv, IM[n], A, n); const k = A.flex.filter(i => i <= n).length, tx = A.reps ? T(`Rép. ${Math.max(1, k)}/${A.reps}`, `Rep ${Math.max(1, k)}/${A.reps}`) : '', s = Math.round(cv.width / 18);
      if (tx) { g.font = `bold ${s}px sans-serif`; const w = g.measureText(tx).width; g.fillStyle = '#0b0d11cc'; g.fillRect(s * .5, s * .5, w + s, s * 1.7); g.fillStyle = '#fff'; g.fillText(tx, s, s * 1.7); } n = (n + 1) % A.G.length; } };
  step(); formPlayT = setInterval(step, 190);
}
function formRes(j, dur, hasM, t0) {
  const K = FORM_PTS().map(p => p[0]), tx = (v, n) => String(v || '').trim().slice(0, n), V = Array.isArray(j.verifications) ? j.verifications : [];
  return formFeet({obs: j.observations && typeof j.observations === 'object' ? j.observations : null, lisible: j.lisible !== false, raison: tx(j.raison, 200), reps: Math.max(0, Math.min(60, Math.round(+j.repetitions || 0))), securite: j.danger_visible === true ? (tx(j.securite, 400).match(/^.*?[.!?](?=\s|$)/) || [tx(j.securite, 200)])[0].slice(0, 200) : '' /* 12.161.1 : l'IA remplissait ce champ de conseils généraux */, evolution: tx(j.evolution, 240),
    verifs: K.map(k => V.find(x => x && x.point === k)).filter(x => x && ['bien', 'moyen', 'mauvais', 'pas_visible'].includes(x.etat)).map(x => ({point: x.point, etat: x.etat, constat: tx(x.constat, 160)})),
    corrections: (Array.isArray(j.corrections) ? j.corrections : []).filter(x => x && x.titre && (x.conseil || x.constat)).slice(0, 3).map(x => ({titre: tx(x.titre, 70), constat: tx(x.constat, 240), conseil: tx(x.conseil, 260), seconde: Math.max(0, Math.min(dur || 600, +x.seconde || 0)), genre: x.genre === 'corriger' ? 'corriger' : 'plus', modele: hasM && ['A', 'B'].includes(x.modele) ? x.modele : '', retourner: x.retourner === true, repere: PoseRules.JK[x.repere] ? x.repere : '', direction: ['avant', 'arriere', 'haut', 'bas'].includes(x.direction) ? x.direction : '', cert: x.certain !== false, vu: x.vu_sur == null ? 99 : Math.max(0, Math.round(+x.vu_sur || 0))})).sort((a, b) => (a.genre === 'corriger' ? 0 : 1) - (b.genre === 'corriger' ? 0 : 1))}, j.observations, t0, hasM);
}
async function coachFormFile(f) {
  const F = cForm; if (!F || F.busy) return; const nm = (($('#cfname') || {}).value || F.name || '').trim(); F.goal = (($('#cfgoal') || {}).value || '').trim().slice(0, 140); if (!nm) { F.err = T('Écris d’abord le nom de l’exercice.', 'Write the exercise name first.'); coachFormDraw(); return; } F.name = nm.slice(0, 60);
  if (!gemHas()) { gemSetup(() => coachFormDraw()); return; }
  F.err = ''; F.res = null; F.frames = null; F.model = null; F.busy = true; F.prog = {ph: 0}; coachFormDraw(); formProg(); const tick = setInterval(() => { if (cForm !== F || !F.busy) clearInterval(tick); else formProg(); }, 500);
  try { let media, how, dur = 0;
    let pose = null, kind = ''; try { const L = exerciseGuideEntry(F.name); kind = PoseRules.kindOf(L && !L.custom ? L.name : '', F.name); pose = await PoseKit.load(); } catch (e) {}
    if (cForm !== F) return;
    try { F.frames = await vidFrames(f, (i, n) => { F.prog = {ph: 1, i, n, pose: !!pose}; if (cForm === F) formProg(); }, pose, kind); media = F.frames.filter(x => x.s).map(x => x.s); dur = F.frames[F.frames.length - 1].t; const nz = F.frames.zooms.length; how = T(`les ${media.length} premières images, tirées d'une même vidéo, dans l'ordre (l'heure en secondes est écrite en haut de chacune), suivies de ${nz} agrandissements marqués ZOOM (les deux bouts du mouvement, chacun en deux moitiés)`, `the first ${media.length} images, taken from one video, in order (the time in seconds is written at the top of each), followed by ${nz} enlargements marked ZOOM (both ends of the movement, each in two halves)`); media = media.concat(F.frames.zooms);
      const A = F.frames.ana; if (A) how += T(`. MESURES faites par l'appli en suivant les articulations du côté visible (plus fiables que l'œil pour les angles et le compte ; ne les contredis pas sans raison claire à l'image, et prends ce nombre de répétitions) : ${A.facts.join(' ; ')}.${A.cands.length ? ` Constats mesurés, à reprendre dans tes corrections s'ils se voient : ${A.cands.map(c => `${c.constat} (à ${c.t.toFixed(1)} s, repère ${c.joint})`).join(' ')}` : ''}`, `. MEASURES taken by the app by tracking the joints on the visible side (more reliable than the eye for angles and counting; don't contradict them without a clear reason in the images, and use this rep count): ${A.facts.join('; ')}.${A.cands.length ? ` Measured findings, to include in your corrections if they show: ${A.cands.map(c => `${c.constat} (at ${c.t.toFixed(1)} s, joint ${c.joint})`).join(' ')}` : ''}`); }
    catch (e) { if (f.size > 12e6) throw e; F.frames = null; media = [await fileUrl(f)]; how = T('la vidéo', 'the video'); if (!/^data:video\//.test(media[0])) media = [media[0].replace(/^data:[^;]*;/, 'data:video/mp4;')]; } /* format que le téléphone ne sait pas lire : la vidéo entière */
    if (FORM_NOTORSO.includes(kind)) how += T('. Pour cet exercice, le buste ne travaille pas : aucune correction sur le buste, le dos, la nuque ou la tête, sauf un vrai danger visible', '. For this exercise the torso isn’t working: no correction about the torso, back, neck or head unless there is a real visible danger');
    if (cForm !== F) return; F.prog = {ph: 2, t2: Date.now()}; coachFormDraw(); formProg();
    const M = F.frames ? formModel(F.name) : null; if (M) try { media = media.concat(await Promise.all(['a', 'b'].map(k => formPic(`rd/pos/${M.s}-${k}.webp`)))); F.model = M; } catch (e) {}
    let steps = ''; try { const L = exerciseGuideEntry(F.name), TX = L && !L.custom ? await loadTxt() : null, i = TX ? EXOS.findIndex(x => x[0] === L.id) : -1; steps = (i >= 0 ? TX[i] : L && L.custom ? (isEN() ? L.en : L.fr) : []).join(' ').slice(0, 900); } catch (e) {}
    const old = ((S.formLog || {})[formKey(F.name)] || []).slice(-1)[0];
    const j = fdJ(await gemAsk(formPrompt(F, how, F.model, steps, old), {imgs: media, schema: FORM_SCH, temp: .1, best: 1, think: 'low'})); if (cForm !== F) return;
    try { const el = (Date.now() - F.prog.t2) / 1000, o = +localStorage.getItem('rl-formt'); localStorage.setItem('rl-formt', String(Math.round(o > 5 ? o * .6 + el * .4 : el))); } catch (e) {}
    if (!j) throw gemErr('empty');
    F.res = formPose(formRes(j, dur, !!F.model, F.frames && F.frames.ends[0]), F.frames && F.frames.ana, !!F.model, kind); await formShots(F); if (cForm !== F) return;
    if (F.res.lisible) { (S.formLog = S.formLog || {})[formKey(F.name)] = ((S.formLog || {})[formKey(F.name)] || []).concat({d: cToday(), n: F.name, l: formLv(F.res), c: F.res.corrections.map(x => x.titre.slice(0, 60))}).slice(-8); save(); coachRew(); } }
  catch (e) { if (cForm !== F) return; F.err = e && e.code ? gemMsg(e) : T('Vidéo illisible sur ce téléphone. Essaie une autre vidéo, plus courte.', 'Couldn’t read this video on this phone. Try another, shorter video.'); }
  F.busy = false; F.prog = null; coachFormDraw();
}
document.addEventListener('change', e => { if (typeof cur !== 'function') return; /* chargé avant index.html */ const t = e.target; if (!t || !t.dataset || !t.dataset.cform || !t.files || !t.files.length) return; const f = t.files[0]; t.value = ''; coachFormFile(f); });
const coachMealList = fr => FDM().slice(1).map(x => (fr ? x[0] : x[1]).toLowerCase()).join(', ');
function coachFoodP() {
  /* 12.193.0 : aliments prévus (pas encore mangés) d'aujourd'hui et des 7 jours suivants */
  const pl = [0, 1, 2, 3, 4, 5, 6, 7].map(i => fdShift(fdToday(), i)).filter(d => fdPlan(d).length).map(d => `${d} (${T('prévu, pas encore mangé', 'planned, not eaten yet')}) : ${Math.round(fdSum(fdPlan(d)).k)} kcal\n` + fdPlan(d).slice(0, 14).map(e => `  ${fdMN(e.m)} : ${e.n} (${Math.round(fdTot(e).k)} kcal)`).join('\n')).join('\n');
  const days7 = fdDays(14).filter(d => fdDay(d).length).slice(0, 7); if (!days7.length) return pl; const n = fdTarget();
  return (n ? T(`Objectif : ${n.kcal} kcal, ${n.prot} g de protéines, ${n.carb} g de glucides, ${n.fat} g de lipides.\n`, `Goal: ${n.kcal} kcal, ${n.prot} g protein, ${n.carb} g carbs, ${n.fat} g fat.\n`) : '') +
    days7.map(d => { const L = fdDay(d), s = fdSum(L); return `${d} : ${Math.round(s.k)} kcal, P ${Math.round(s.p)} g, G ${Math.round(s.c)} g, L ${Math.round(s.f)} g${s.fin ? `, ${T('fibres', 'fiber')} ${Math.round(s.fi)} g` : ''}\n` + L.slice(0, 14).map(e => `  ${fdMN(e.m)} : ${e.n} (${Math.round(fdTot(e).k)} kcal)`).join('\n'); }).join('\n') + (pl ? '\n' + pl : '');
}
/* 12.144.0 : le coach est ton familier (mode Aventure, familier éclos) : son nom, son image, sa façon de parler (COMP_VOICE) ; sinon un coach neutre */
function coachPer() { try { if (!GAME() || !compOn()) return null; const k = compOf(); return k && k.st >= 0 ? k : null; } catch (e) { return null; } }
const coachNm = () => { const p = coachPer(); return p ? p.name : T('Le coach', 'The coach'); };
const coachAv = (sz = 16) => { const p = coachPer(); return p ? `<span class="cbi cbav"><img src="${p.img}" alt="${esc(p.name)}" width="28" height="28"></span>` : `<span class="cbi">${ic('bot', sz)}</span>`; };
const coachTitle = () => { const p = coachPer(); return p ? p.name : T('Coach', 'Coach'); };
function coachPerTxt() {
  const p = coachPer(); if (!p) return '';
  /* 12.208.0 : caractère et façon de parler tirés de la fiche du familier (fam-voice.js), exemples de son stade actuel */
  let ex = [], fi = null; try { fi = FamVoice.persona(p); if (fi && fi.ex.length) ex = fi.ex; } catch (e) {}
  if (!ex.length) try { const V = COMP_VOICE[p.sp] || COMP_VOICE._; ex = (V.gen || []).slice(0, 4).map(x => T(x[0], x[1])); } catch (e) {}
  const car = fi ? T(` Ton caractère : ${fi.trait} ${fi.persona} Tu es ${['encore bébé : des phrases très courtes, un peu maladroites', 'jeune : ta personnalité s’affirme', 'adulte : plus posé, tu te souviens de votre route ensemble'][fi.stage]}.`, ` Your character: ${fi.trait} ${fi.persona} You are ${['still a baby: very short, slightly clumsy sentences', 'young: your personality is coming through', 'grown up: calmer, you remember your journey together'][fi.stage]}.`) : '';
  return T(`Tu es ${p.name}, le familier (${p.base}) de l'utilisateur dans le jeu de Runelift, et c'est toi son coach.${car} Parle à la première personne avec ta personnalité, comme dans ces phrases à toi : ${ex.map(x => '« ' + x + ' »').join(' ')} Mets ce ton dans quelques mots seulement (pas une phrase d’intro à chaque réponse : la plupart des réponses commencent directement par le fond) ; tes conseils restent clairs, exacts et prudents pour la santé.\n\n`,
    `You are ${p.name}, the user's familiar (${p.base}) in Runelift's game, and you are their coach.${car} Speak in the first person with your personality, like in these lines of yours: ${ex.map(x => '“' + x + '”').join(' ')} Put this tone in just a few words (no intro sentence in every answer: most answers start straight with the substance); your advice stays clear, accurate and careful about health.\n\n`);
}
/* Raccourcis « Demander au coach » posés dans l'appli : une question liée à l'écran, la réponse arrive dans le Coach */
const COACH_Q = {
  st: () => [T('Mes étirements sont-ils bons?', 'Are my stretches good?'), T(`Regarde mes routines d'étirement (${(S.stretches || []).map(r => r.n[0] + ' : ' + r.items.map(i => i.n[0]).join(', ')).join(' ; ') || 'aucune'}) et ce que j'ai fait ces 30 derniers jours (outil historique, type etirement). Dis-moi ce qui est bien, ce qui manque pour mes douleurs et mon entraînement, puis propose une amélioration (et demande avant de l'appliquer).`, `Look at my stretching routines (${(S.stretches || []).map(r => (r.n[1] || r.n[0]) + ': ' + r.items.map(i => i.n[1] || i.n[0]).join(', ')).join('; ') || 'none'}) and what I did in the last 30 days (history tool, type etirement). Tell me what's good, what's missing for my pain and my training, then suggest an improvement (and ask before applying it).`)],
  cd: () => [T('Mon cardio est-il bon?', 'Is my cardio good?'), T("Regarde mon cardio des 60 derniers jours (outil historique, type cardio) et mes plans cardio. Est-ce assez pour mon objectif et ma santé? Dis ce qui va bien et propose 1 ou 2 ajustements (demande avant de les appliquer).", 'Look at my cardio over the last 60 days (history tool, type cardio) and my cardio plans. Is it enough for my goal and my health? Say what’s good and suggest 1 or 2 changes (ask before applying them).')],
  rt: id => { const r = S.routines.find(x => x.id === id); return r ? [T(`Que penses-tu de « ${r.name} »?`, `What do you think of “${r.name}”?`), T(`Regarde ma routine « ${r.name} » : ${r.exercises.map(e => `${e.name} ${e.sets || (e.sl || []).length}×${e.reps || ''}`).join(', ')}. Tiens compte des jours où elle est planifiée et des séances voisines (bloc PROGRAMME PLANIFIÉ), de mon historique de ces exercices (outil historique) et de mes douleurs. Dis ce qui est bien, ce que tu changerais, chiffré, puis demande si je veux que tu l'appliques.`, `Look at my routine “${r.name}”: ${r.exercises.map(e => `${e.name} ${e.sets || (e.sl || []).length}×${e.reps || ''}`).join(', ')}. Take into account the days it's planned and the workouts around it (PLANNED PROGRAM block), my history of these exercises (history tool) and my pain. Say what's good, what you'd change, with numbers, then ask if I want you to apply it.`)] : null; },
  /* 12.193.0 : plan de repas d'une journée, en blocs PREVU à confirmer */
  fdpl: d => { const n = fdGoalFor(d) || fdTarget(), g = n ? T(`${n.kcal} kcal et ${n.prot} g de protéines`, `${n.kcal} kcal and ${n.prot} g of protein`) : T('mon objectif', 'my goal'), lb = fdLbl(d, true).toLowerCase(); return [T(`Prépare mon plan de repas pour ${lb}`, `Plan my meals for ${lb}`), T(`Prépare un plan de repas pour le ${d} : ${g} au total, avec ce qui est déjà noté ou prévu ce jour-là. Utilise surtout des aliments que je mange déjà (outil historique, type alimentation, et Mes aliments). Un bloc PREVU par repas (déjeuner, dîner, souper, collation), daté du ${d}, avec des quantités réalistes. Avant les blocs, 2 phrases au plus : le total du plan et pourquoi il convient.`, `Make a meal plan for ${d}: ${g} in total, counting what's already logged or planned that day. Mostly use foods I already eat (history tool, type alimentation, and My foods). One PREVU block per meal (breakfast, lunch, dinner, snack), dated ${d}, with realistic amounts. Before the blocks, 2 sentences at most: the plan's total and why it fits.`)]; },
  fd: d => [T('Que penses-tu de ma journée?', 'What do you think of my day?'), T(`Regarde ce que j'ai mangé le ${d} (outil historique, type alimentation) par rapport à mon objectif. Dis en 3 phrases ce qui va bien et ce que je pourrais ajouter ou changer pour le reste de la journée ou demain.`, `Look at what I ate on ${d} (history tool, type alimentation) against my goal. Say in 3 sentences what's good and what I could add or change for the rest of the day or tomorrow.`)],
  stats: () => [T('Explique mes progrès', 'Explain my progress'), T("Regarde mes 90 derniers jours (outil historique : muscu, poids) et explique simplement mes progrès : ce qui monte, ce qui stagne et pourquoi, puis 2 conseils.", 'Look at my last 90 days (history tool: muscu, weight) and simply explain my progress: what goes up, what stalls and why, then 2 tips.')]};
const coachQBtn = (k, id, cls = '') => { const q = COACH_Q[k] && COACH_Q[k](id); return q ? `<button class="btn sm ghost coachq ${cls}" data-act="coach-q" data-k="${k}"${id ? ` data-id="${esc(id)}"` : ''}>${coachAv(14)}<span>${esc(q[0])}</span></button>` : ''; };
/* 12.184.0 : suites proposées selon le sujet de la discussion (au lieu de « Explique plus simplement » partout) : [libellé, demande envoyée] */
const COACH_NEXT = () => ({
  analyse: [[T('Applique ces changements', 'Apply these changes'), T('Applique ces changements : donne seulement les routines modifiées, au complet, dans un bloc ROUTINE.', 'Apply these changes: give only the changed routines, complete, in a ROUTINE block.')], [T('Relance ce qui stagne', 'Fix what’s stalling'), T('Pour chaque exercice qui stagne, donne un plan précis sur 3 semaines pour le débloquer (charges, reps, technique), avec mes vrais chiffres.', 'For each stalled exercise, give a precise 3-week plan to get it moving (weights, reps, technique), with my real numbers.')]],
  improve: [[T('Moins d’exercices', 'Fewer exercises'), T('Allège : 5 exercices par séance au plus. Donne les routines au complet dans un bloc ROUTINE.', 'Make it lighter: 5 exercises per workout at most. Give the full routines in a ROUTINE block.')], [T('Garde mes exercices', 'Keep my exercises'), T('Garde mes exercices actuels ; change seulement les séries, les reps et les charges. Routines au complet dans un bloc ROUTINE.', 'Keep my current exercises; only change sets, reps and weights. Full routines in a ROUTINE block.')]],
  food: [[T('Mes repas de demain', 'My meals for tomorrow'), T('Propose mes repas de demain (déjeuner, dîner, souper, collation) qui respectent mon objectif, avec les quantités et les calories.', 'Suggest my meals for tomorrow (breakfast, lunch, dinner, snack) that fit my goal, with amounts and calories.')], [T('Plus de protéines', 'More protein'), T('Comment atteindre mon objectif de protéines avec des aliments que je mange déjà? Donne des quantités.', 'How do I reach my protein goal with foods I already eat? Give amounts.')]],
  week: [[T('Mon plan de la semaine', 'My plan for this week'), T('Donne-moi un plan simple pour cette semaine : quelles séances, quels jours, et une chose à surveiller.', 'Give me a simple plan for this week: which workouts, which days, and one thing to watch.')]]
});
const COACH_TOPICS = () => [
  {k: 'analyse', icn: 'chart', big: 1, q: T('Fais le bilan complet de mes 30 derniers jours', 'Full review of my last 30 days'), s: T('Bilan complet (30 jours)', 'Full review (30 days)'), p: () => S.history.length ? T(`BILAN COMPLET des 30 derniers jours d’entraînement. Réponds avec ces titres exacts :
1. Ce qui progresse : exercice par exercice, avec les vraies séries datées tirées des séances (ex. « 80×9, 10, 10 (26 oct.) → 95×10, 10, 10 (23 nov.) »).
2. Ce qui stagne (et pourquoi) : mêmes preuves chiffrées, avec la cause la plus probable (ordre dans la séance, plage de reps, fatigue, régularité…).
3. Trois changements concrets : précis et chiffrés (charge, séries, reps, exercice à ajouter ou à déplacer).
4. Plan et réalité : en une ou deux phrases, les séances de mon programme planifié faites ou manquées.
Tiens compte des séries par muscle, de la régularité (séances par semaine, durée) et de mon objectif. Si un changement touche une routine, mets les routines modifiées au complet dans un bloc ROUTINE à la fin. Pour ce bilan, tu peux écrire jusqu’à 700 mots, sans phrase d’introduction de personnage.`, `FULL REVIEW of the last 30 days of training. Answer with these exact headings:
1. What’s progressing: exercise by exercise, with the real dated sets from the workouts (e.g. “80×9, 10, 10 (Oct 26) → 95×10, 10, 10 (Nov 23)”).
2. What’s stalling (and why): same numbered evidence, with the most likely cause (order in the workout, rep range, fatigue, consistency…).
3. Three concrete changes: precise and with numbers (weight, sets, reps, exercise to add or move).
4. Plan vs reality: in one or two sentences, the workouts of my planned program done or missed.
Take into account sets per muscle, consistency (workouts per week, duration) and my goal. If a change affects a routine, put the full changed routines in a ROUTINE block at the end. For this review you may write up to 700 words, with no character intro sentence.`) : '', no: T('Fais d’abord une séance : le coach a besoin de ton historique.', 'Do a workout first: the coach needs your history.')},
  {k: 'improve', icn: 'wrench', big: 1, q: T('Améliore mon programme actuel', 'Improve my current program'), s: T('Améliorer mon programme', 'Improve my program'), p: () => S.routines.length ? T(`AMÉLIORER MON PROGRAMME PLANIFIÉ : analyse le bloc « PROGRAMME PLANIFIÉ » (ce que je compte faire chaque jour), pas la durée de mes séances passées. Réponds avec ces titres exacts :
1. Diagnostic du plan : 2 à 5 constats chiffrés tirés de ce plan, points forts compris : séries planifiées par muscle et par semaine (trop ou pas assez pour mon objectif), fréquence de chaque muscle, muscles travaillés deux jours de suite, durée prévue et nombre d’exercices de chaque séance, jours de repos.
2. Changements : pour chacun, ce qui change et pourquoi, en une ou deux lignes.
3. Routines : seulement les routines que tu modifies (jamais celles qui restent pareilles), au complet, toutes dans un seul bloc ROUTINE, avec les mêmes noms pour qu’elles remplacent les anciennes. Si mon programme est déjà bon, dis-le et ne propose que 0 à 2 petits ajustements facultatifs. Si les jours changent, ajoute un bloc HORAIRE.
Règles : mes séances passées servent seulement pour les charges de départ et pour repérer ce qui progresse ou stagne ; garde les exercices qui progressent ; 5 à 7 exercices par séance au plus (60 à 75 minutes) ; une plage de reps pour chaque exercice. 400 mots au plus hors des blocs, sans phrase d’introduction de personnage.`, `IMPROVE MY PLANNED PROGRAM: analyze the “PLANNED PROGRAM” block (what I plan to do each day), not the length of my past workouts. Answer with these exact headings:
1. Plan diagnosis: 2 to 5 observations with numbers from this plan, strengths included: planned sets per muscle per week (too many or too few for my goal), frequency of each muscle, muscles trained two days in a row, planned length and number of exercises of each workout, rest days.
2. Changes: for each, what changes and why, in one or two lines.
3. Routines: only the routines you change (never the ones that stay the same), complete, all in one ROUTINE block, with the same names so they replace the old ones. If my program is already good, say so and suggest only 0 to 2 small optional tweaks. If the days change, add a HORAIRE block.
Rules: my past workouts are only used for starting weights and to spot what’s progressing or stalling; keep the exercises that are progressing; 5 to 7 exercises per workout at most (60 to 75 minutes); a rep range for every exercise. 400 words at most outside the blocks, with no character intro sentence.`) : '', no: T('Tu n’as pas encore de routine à améliorer.', 'You have no routine to improve yet.')},
  {k: 'fresh', icn: 'spark', q: T('Crée-moi un nouveau programme', 'Create a new program for me'), s: T('Nouveau programme', 'New program'), ask: T('Avec plaisir. Dis-moi trois choses : combien de jours par semaine, ton objectif (muscle, force, perte de gras…) et la durée d’une séance.', 'Gladly. Tell me three things: how many days a week, your goal (muscle, strength, fat loss…) and how long a session lasts.'), big: 1, p: x => T(`NOUVEAU PROGRAMME de musculation à partir de zéro. Ce que je veux : ${x}\nRéponds avec : 1. Le plan en 2 ou 3 phrases (répartition sur la semaine et pourquoi). 2. Les routines au complet dans un bloc ROUTINE : 5 à 7 exercices par séance au plus, une plage de reps pour chacun, charges tirées de mes séances passées s’il y en a, sinon une estimation prudente. 3. Un bloc HORAIRE qui place les séances dans ma semaine. Sans phrase d’introduction de personnage.`, `NEW lifting PROGRAM from scratch. What I want: ${x}\nAnswer with: 1. The plan in 2 or 3 sentences (weekly split and why). 2. The full routines in a ROUTINE block: 5 to 7 exercises per workout at most, a rep range for each, weights from my past workouts if any, otherwise a careful estimate. 3. A HORAIRE block placing the workouts in my week. No character intro sentence.`)},
  {k: 'stretch', icn: 'leaf', q: T('Crée-moi une séance d’étirement', 'Create a stretching session for me'), s: T('Séance d’étirement', 'Stretching session'), ask: T('D’accord. Pour quelle zone du corps, et combien de minutes?', 'OK. For which body area, and how many minutes?'), p: x => T(`Crée-moi une séance d’étirement : ${x}\nChoisis les étirements selon mes séances récentes et mon matériel. Donne-la dans un bloc ETIREMENT (durée de chaque exercice, côtés), sans lien : l’appli trouve elle-même les images et les vidéos. Une ou deux phrases avant le bloc.`, `Create a stretching session for me: ${x}\nPick the stretches based on my recent workouts and my equipment. Give it in an ETIREMENT block (duration of each exercise, sides), with no link: the app finds the pictures and videos itself. One or two sentences before the block.`)},
  {k: 'cardio', icn: 'pulse', q: T('Crée-moi un plan cardio', 'Create a cardio plan for me'), s: T('Plan cardio', 'Cardio plan'), ask: T('Quelle activité (course, vélo, marche…), quel niveau, et combien de temps ou quelle distance?', 'Which activity (running, bike, walking…), what level, and how long or how far?'), p: x => T(`Crée-moi un plan cardio : ${x}\nTiens compte de mon cardio récent et de mes jours de musculation. Donne le plan dans un bloc CARDIO (échauffement, travail, retour au calme). Deux phrases au plus avant le bloc.`, `Create a cardio plan for me: ${x}\nTake into account my recent cardio and my lifting days. Give the plan in a CARDIO block (warm-up, work, cool-down). Two sentences at most before the block.`)},
  {k: 'meal', icn: 'camera', q: T('Note ce que je viens de manger', 'Log what I just ate'), s: T('Noter un repas', 'Log a meal'), ask: T('Décris ton repas, ou joins une photo avec les boutons photo en bas.', 'Describe your meal, or attach a photo with the photo buttons below.'), p: x => T('Note ce repas dans mon journal alimentaire : ', 'Log this meal in my food diary: ') + (x || T('(voir la photo)', '(see the photo)'))},
  {k: 'form', icn: 'film', q: T('Analyse ma technique en vidéo', 'Check my form on video'), s: T('Ma technique en vidéo', 'My form on video'), p: () => 'x'},
  {k: 'import', icn: 'login', q: T('Importe mes routines d’une autre appli', 'Import my routines from another app'), s: T('Importer mes routines', 'Import my routines'), p: () => 'x'},
  {k: 'food', icn: 'apple', big: 1, q: T('Analyse mon alimentation de la semaine', 'Analyze my eating this week'), s: T('Mon alimentation de la semaine', 'My eating this week'), p: () => coachFoodP() ? T(`ANALYSE DE MON ALIMENTATION récente (jours notés). Réponds avec ces titres exacts :
1. Les chiffres : moyennes par jour (calories, protéines, glucides, lipides) comparées à mon objectif, et nombre de jours dans la cible.
2. Ce qui va bien.
3. Ce qui manque, avec les repas ou aliments en cause.
4. Trois changements simples : aliments précis et quantités, en tenant compte de ce que je mange déjà.
300 mots au plus, sans phrase d’introduction de personnage.`, `ANALYSIS OF MY recent EATING (logged days). Answer with these exact headings:
1. The numbers: daily averages (calories, protein, carbs, fat) against my goal, and number of days on target.
2. What’s going well.
3. What’s missing, with the meals or foods responsible.
4. Three simple changes: specific foods and amounts, based on what I already eat.
300 words at most, with no character intro sentence.`) : '', no: T('Note d’abord quelques repas dans ton journal alimentaire.', 'Log a few meals in your food diary first.')}];
/* 12.186.0 : réponse arrêtée avant la fin : raison de fin autre que STOP, ou aucune raison et un texte qui finit au milieu d'un mot */
const coachCutOf = t => { const f = (gemLast || {}).fin; if (f) return !/STOP/i.test(f); const x = String(t || '').trim(); return x.length > 120 && /[A-Za-zÀ-ÿ0-9,]$/.test(x) && !/(CHOIX|CHOICES?)\s*:[^\n]*$/i.test(x); };
/* Sépare le texte des blocs « <<<TYPE … >>> » (et, par sécurité, des lignes ROUTINE écrites sans bloc) */
/* 12.189.0 : texte d'attente selon la question (avant : « analyse toutes tes séances… 20 à 40 secondes » partout, même pour l'alimentation) */
function coachWaitTxt(k) {
  const n = coachNm(), W = {food: ['analyse ton alimentation…', 'is going through your food…'], q_fd: ['analyse ton alimentation…', 'is going through your food…'], improve: ['regarde ton programme…', 'is looking at your program…'], q_rt: ['regarde ta routine…', 'is looking at your routine…'],
    fresh: ['prépare ton programme…', 'is building your program…'], analyse: ['fait le bilan de tes 30 derniers jours…', 'is reviewing your last 30 days…'], week: ['fait le bilan de ta semaine…', 'is reviewing your week…'], q_stats: ['regarde tes progrès…', 'is looking at your progress…'],
    stretch: ['prépare tes étirements…', 'is preparing your stretches…'], q_st: ['regarde tes étirements…', 'is looking at your stretching…'], cardio: ['prépare ton plan cardio…', 'is preparing your cardio plan…'], q_cd: ['regarde ton cardio…', 'is looking at your cardio…']}[k] || ['réfléchit…', 'is thinking…'];
  return T(`${n} ${W[0]}`, `${n} ${W[1]}`);
}
function coachParse(t, vid) {
  if (vid) return {prose: '', blocks: [{type: 'VIDEO', body: String(t || ''), kind: vid}], ch: []};
  const blocks = []; let s = String(t || '').replace(/```[a-z]*\n?/gi, '');
  s = s.replace(/<<<\s*([A-Za-zÉé]+)[^\n]*\n([\s\S]*?)(?:\n\s*>>>|$)/g, (m, ty, body) => { blocks.push({type: ty.toUpperCase().replace('É', 'E'), body: body.trim(), ...(/>>>\s*$/.test(m) ? {} : {cut: 1})}); return '\n'; }); /* 12.183.0 : bloc sans « >>> » = réponse coupée */
  if (!blocks.length) { const pr = [], rt = []; let inR = false;
    s.split(/\r?\n/).forEach(l => { const x = l.trim().replace(/^\*\*(.+)\*\*$/, '$1'); if (/^(DOSSIER|FOLDER|ROUTINE)\s*:/i.test(x)) { inR = true; rt.push(x); } else if (inR && /^[-•*]\s*.+\|/.test(x)) rt.push(x.replace(/^[•*]/, '-')); else if (inR && !x) rt.push(''); else { inR = false; pr.push(l); } });
    if (rt.join('').trim()) { blocks.push({type: 'ROUTINE', body: rt.join('\n').trim()}); s = pr.join('\n'); } }
  /* 12.135.0 : « CHOIX: a | b | c » = réponses en boutons */
  let ch = []; s = s.replace(/^\s*\**\s*(?:CHOIX|CHOICES?)\s*:\s*(.+)$/gim, (m, x) => { ch = x.split('|').map(y => y.replace(/\*\*/g, '').trim()).filter(Boolean).slice(0, 4).map(y => y.slice(0, 60)); return ''; });
  return {prose: s.replace(/>>>/g, '').replace(/\n{3,}/g, '\n\n').trim(), blocks, ch};
}
function coachCardio(body) {
  const L = body.split(/\r?\n/).map(x => x.trim()).filter(Boolean), hd = (L.find(x => /^CARDIO\s*:/i.test(x)) || '').replace(/^CARDIO\s*:/i, '').split('|').map(x => x.trim());
  const k = Object.keys(CL_NAMES).includes((hd[1] || '').toLowerCase()) ? hd[1].toLowerCase() : 'run', steps = []; let blk = null;
  const mk = c => { const ty = (c[0] || '').toLowerCase().replace(/[^a-z]/g, ''), by = /dist/i.test(c[1] || '') ? 'dist' : 'time', v = parseFloat(String(c[2] || '').replace(',', '.')); return ['warm', 'run', 'rest', 'cool'].includes(ty) && v > 0 ? cdpStep(ty, by, by === 'dist' ? Math.min(100, v) : Math.min(4 * 3600, Math.round(v))) : null; };
  L.forEach(l => { if (/^CARDIO\s*:/i.test(l)) return; const rp = l.match(/^-\s*x\s*(\d+)/i); if (rp) { blk = {x: Math.max(1, Math.min(50, +rp[1])), s: []}; steps.push(blk); return; }
    if (/^--/.test(l)) { const st = mk(l.replace(/^--\s*/, '').split('|').map(x => x.trim())); if (st && blk) blk.s.push(st); return; }
    if (/^-/.test(l)) { blk = null; const st = mk(l.replace(/^-\s*/, '').split('|').map(x => x.trim())); if (st) steps.push(st); } });
  const ok = steps.filter(x => !x.s || x.s.length); return ok.length ? {id: 'cp' + uid(), n: (hd[0] || T('Plan du coach', 'Coach plan')).slice(0, 40), k, gps: false, note: '', steps: ok} : null;
}
function coachSched(body) {
  const D = [/lun|mon/i, /mar|tue/i, /mer|wed/i, /jeu|thu/i, /ven|fri/i, /sam|sat/i, /dim|sun/i], out = Array(7).fill(null);
  body.split(/\r?\n/).forEach(l => { const c = l.replace(/^[-*•\s]+/, '').split('|').map(x => x.trim()); if (c.length < 2) return; const i = D.findIndex(r => r.test(c[0])); if (i < 0) return;
    if (/^(repos|rest|—|-)$/i.test(c[1])) { out[i] = {id: 'rest', n: T('Repos', 'Rest')}; return; } const r = S.routines.find(x => norm(x.name) === norm(c[1])) || S.routines.find(x => norm(x.name).includes(norm(c[1])) || norm(c[1]).includes(norm(x.name))); out[i] = r ? {id: r.id, n: r.name} : {id: '', n: c[1], miss: 1}; });
  return out.some(Boolean) ? out : null;
}
const coachFmt = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#+\s*(.+)$/gm, '<b>$1</b>').replace(/^\s*[*-]\s+/gm, '• ');
/* 12.188.0 : ce que change chaque routine proposée, lu avant d'ouvrir ; 12.189.0 : tous les changements (rtDiff d'index.html : exercices, séries, reps, charge, repos, échauffement, échec, ordre, notes) */
function coachRtDiff(body) {
  let R = []; try { R = parseText(String(body).replace(/^[\s#*]*(ROUTINE|DOSSIER|FOLDER)\s*:/gim, '$1:'), '') || []; } catch (e) {}
  return R.filter(r => r && r.name).map(r => { const o = S.routines.find(x => norm(x.name) === norm(r.name));
    if (!o) return {n: r.name, L: [T(`Nouvelle routine : ${r.exercises.length} exercice${r.exercises.length > 1 ? 's' : ''}`, `New routine: ${r.exercises.length} exercise${r.exercises.length > 1 ? 's' : ''}`)]};
    const L = rtDiffShort(rtDiff(o, r)); return {n: r.name, L: L.length ? L.slice(0, 8).concat(L.length > 8 ? [T(`et ${L.length - 8} autre(s)`, `and ${L.length - 8} more`)] : []) : [T('Aucun changement', 'No changes')]}; });
}
/* Carte d'un bloc : ce que le coach propose, en clair, avec le bouton pour confirmer */
function coachCard(b, i, j, done) {
  if (b.type === 'PROGRAMME') { try { return pgCard(b, i, j, done); } catch (e) { return ''; } } /* programme-objectif.js */
  const card = (title, sub, btn, extra = '') => `<div class="cbr"><b>${title}</b>${sub ? `<span class="small muted">${sub}</span>` : ''}${extra}${done ? `<span class="small" style="color:#22c55e">${ic('check', 14)} ${T('Fait', 'Done')}</span>` : btn ? `<button class="btn primary sm block" data-act="coach-do" data-i="${i}" data-j="${j}">${btn}</button><span class="small muted">${T('Rien ne change tant que tu n’as pas confirmé.', 'Nothing changes until you confirm.')}</span>` : ''}</div>`;
  try {
    if (b.type === 'ROUTINE') { const D = coachRtDiff(b.body); if (!D.length) return card(T('Routine de musculation', 'Lifting routine'), '', T('Voir et appliquer', 'Review and apply'));
      return card(D.length > 1 ? T(`${D.length} routines de musculation`, `${D.length} lifting routines`) : esc(D[0].n), D.length > 1 ? esc(D.map(x => x.n).join(' · ')) : '', T('Voir et appliquer', 'Review and apply'), `<span class="small">${D.map(x => `${D.length > 1 ? `<b>${esc(x.n)}</b><br>` : ''}${x.L.map(esc).join('<br>')}`).join('<br>')}</span>`); }
    if (b.type === 'ETIREMENT') { const rs = stParseAIAll(b.body); return rs.length ? card(T('Séance d’étirement', 'Stretching session'), rs.map(r => `${esc(r.n[0])} (${r.items.length} ${T('exercices', 'exercises')})`).join(' · '), T('Voir et ajouter', 'Review and add')) : ''; }
    if (b.type === 'REPAS') { const r = fdAiParse(b.body, 'meal').rows; if (!r.length) return ''; const m = coachMealOf(b.body), dd = coachDayOf(b.body), dl = dd === fdToday() ? '' : ' · ' + fdLbl(dd, true).toLowerCase(); return card(T(`Repas à noter : ${fdMN(m).toLowerCase()}${dl}`, `Meal to log: ${fdMN(m).toLowerCase()}${dl}`), `${Math.round(r.reduce((a, x) => a + x.k, 0))} kcal`, T('Ajouter à mon journal', 'Add to my diary'), `<span class="small">${r.slice(0, 8).map(x => `${esc(x.n)}${x.qty ? ' (' + esc(x.qty) + ')' : ''} · ${Math.round(x.k)} kcal${x.src ? ` · <span style="color:${x.src === 'p' ? '#22c55e' : '#f97316'}">${x.src === 'p' ? T('valeurs du produit', 'product values') : T('estimé', 'estimated')}</span>` : ''}`).join('<br>')}</span>`); }
    if (b.type === 'PREVU') { if (!fdPlOn()) return ''; const r = fdAiParse(b.body.replace(/^PREVU\s*:/im, 'REPAS:'), 'meal').rows; if (!r.length) return ''; const m = coachMealOf(b.body), dd = coachPlDayOf(b.body); return card(T(`Repas prévu : ${fdMN(m).toLowerCase()} · ${fdLbl(dd, true).toLowerCase()}`, `Planned meal: ${fdMN(m).toLowerCase()} · ${fdLbl(dd, true).toLowerCase()}`), `${Math.round(r.reduce((a, x) => a + x.k, 0))} kcal`, T('Ajouter à mon plan', 'Add to my plan'), `<span class="small">${r.slice(0, 8).map(x => esc(x.n) + (x.qty ? ' · ' + esc(x.qty) : '')).join('<br>')}</span>`); }
    if (b.type === 'MEMOIRE') { const L = b.body.split(/\r?\n/).map(x => x.replace(/^[-*•\s]+/, '').trim()).filter(Boolean).slice(0, 5); return L.length ? card(T('Garder en mémoire pour la suite?', 'Remember for later?'), '', T('Oui, garde-le en mémoire', 'Yes, remember it'), `<span class="small">${L.map(esc).join('<br>')}</span>`) : ''; }
    if (b.type === 'RECETTE') { const r = fdAiParse(b.body, 'rec'); return r.rows.length ? card(T('Recette', 'Recipe'), `${esc(r.name || T('Ma recette', 'My recipe'))} · ${T(`${r.rows.length} ingrédient(s)`, `${r.rows.length} ingredient(s)`)} · ${T(`${DN(r.srv)} portion(s)`, `${DN(r.srv)} serving(s)`)}`, T('Voir et enregistrer', 'Review and save')) : ''; }
    if (b.type === 'ALIMENT') { const o = fdLabParse(b.body); return o ? card(T('Aliment à créer', 'Food to create'), `${esc(o.n || T('Sans nom', 'No name'))}${o.b ? ' · ' + esc(o.b) : ''}`, T('Vérifier et créer', 'Check and create'), `<span class="small">${esc(o.l || T('1 portion', '1 serving'))}${o.w ? ` (${DN(o.w)} ${o.u})` : ''} · ${Math.round(o.k)} kcal · P ${DN(o.p || 0)} · ${T('G', 'C')} ${DN(o.c || 0)} · ${T('L', 'F')} ${DN(o.f || 0)}</span>`) : ''; }
    if (b.type === 'CARDIO') { const p = coachCardio(b.body); if (!p) return ''; const f = cdpFlat(p.steps), tm = f.reduce((a, x) => a + (x.by === 'time' ? x.v : 0), 0), km = f.reduce((a, x) => a + (x.by === 'dist' ? x.v : 0), 0); return card(T('Plan cardio', 'Cardio plan'), `${esc(p.n)} · ${T(`${f.length} étape(s)`, `${f.length} step(s)`)}${tm ? ' · ' + Math.round(tm / 60) + ' min' : ''}${km ? ' · ' + cdpKmTxt(km) : ''}`, T('Ajouter à mes plans cardio', 'Add to my cardio plans')); }
    if (b.type === 'HORAIRE') { const s = coachSched(b.body); if (!s) return ''; const dn = days(); return card(T('Horaire de la semaine', 'Weekly schedule'), '', s.some(x => x && x.miss) || cycleOn() ? '' : T('Appliquer cet horaire', 'Apply this schedule'), `<span class="small">${s.map((x, k) => x ? `${esc(dn[k])} : ${x.miss ? `<span style="color:#f97316">${esc(x.n)} ?</span>` : esc(x.n)}` : '').filter(Boolean).join('<br>')}</span>${cycleOn() ? `<span class="small muted">${T('Ton horaire est en mode cycle : règle-le dans Muscu › Mon horaire.', 'Your schedule is in cycle mode: set it in Lifting › My schedule.')}</span>` : s.some(x => x && x.miss) ? `<span class="small muted">${T('Une routine de cet horaire n’existe pas encore : crée-la d’abord.', 'A routine in this schedule doesn’t exist yet: create it first.')}</span>` : ''}`); }
    if (b.type === 'VIDEO') { const vd = vidParse(b.body, b.kind); return vd && vd.items && vd.items.length ? card(T('Exercices trouvés dans la vidéo', 'Exercises found in the video'), `${vd.items.length} ${T('exercices', 'exercises')}`, T('Voir et importer', 'Review and import')) : `<div class="cbt">${coachFmt(b.body)}</div>`; }
  } catch (e) {}
  return '';
}
const coachMealOf = body => { const h = ((body.match(/^(?:REPAS|PREVU)\s*:\s*(.+)$/im) || [])[1] || '').split('|')[0].trim(); const c = FDM().findIndex((x, i) => i >= 4 && (norm(x[0]) === norm(h) || norm(x[1]) === norm(h))); if (c >= 0) return c; const i = COACH_MEALS.findIndex(r => r.test(h)); return i >= 0 ? i : fdMealNow(); };
/* 12.132.0 : jour du repas écrit par le coach (« REPAS: souper | 2026-12-14 »), 30 jours au plus en arrière, jamais dans le futur */
/* 12.193.0 : jour d'un repas prévu : aujourd'hui à 14 jours */
const coachPlDayOf = body => { const m = ((body.match(/^PREVU\s*:\s*(.+)$/im) || [])[1] || '').match(/(\d{4}-\d{2}-\d{2})/), t = fdToday(); return m && m[1] >= t && m[1] <= fdShift(t, 14) ? m[1] : t; };
const coachDayOf = body => { const m = ((body.match(/^REPAS\s*:\s*(.+)$/im) || [])[1] || '').match(/(\d{4}-\d{2}-\d{2})/), t = fdToday(); return m && m[1] <= t && m[1] >= fdShift(t, -30) ? m[1] : t; };
function coachDo(i, j) {
  const m = coachS.msgs[i]; if (!m) return; const b = coachParse(m.t, m.vid).blocks[j]; if (!b) return; const mark = () => { m.done = {...(m.done || {}), [j]: 1}; coachKeep(); };
  if (b.type === 'ROUTINE') gemRoutines(b.body);
  else if (b.type === 'ETIREMENT') { mark(); if (!stAiAdd(b.body, 1)) { openStAiOld(); const a = $('#staita'); if (a) { a.value = b.body; stAiPv(); } } } /* 12.144.0 : ajoutée tout de suite, images et vidéos trouvées par l'appli */
  else if (b.type === 'REPAS') { fdAI = {k: 'meal', d: coachDayOf(b.body), m: coachMealOf(b.body), txt: '', img: ''}; mark(); fdAiOk(b.body); }
  else if (b.type === 'RECETTE') { fdAI = {k: 'rec', d: fdToday(), m: fdMealNow(), txt: '', img: ''}; mark(); fdAiOk(b.body); }
  else if (b.type === 'PREVU') { fdAI = {k: 'meal', d: coachPlDayOf(b.body), m: coachMealOf(b.body), txt: '', img: '', pl: 1}; mark(); fdAiOk(b.body.replace(/^PREVU\s*:/im, 'REPAS:')); }
  else if (b.type === 'ALIMENT') { const o = fdLabParse(b.body); if (o) fdMakeStart(true, o); }
  else if (b.type === 'CARDIO') { const p = coachCardio(b.body); if (!p) return; S.cplans = S.cplans || []; S.cplans.push(p); mark(); save(); render(); toast(T(`Plan ajouté : ${p.n}`, `Plan added: ${p.n}`)); }
  else if (b.type === 'HORAIRE') { const s = coachSched(b.body); if (!s || cycleOn()) return; s.forEach((x, k) => { if (x && !x.miss) S.schedule[k] = x.id; }); mark(); save(); render(); toast(T('Horaire appliqué', 'Schedule applied')); }
  else if (b.type === 'VIDEO') openVidImportOld(b.kind, b.body);
  else if (b.type === 'PROGRAMME') pgOpen(pgParse(b.body), {i, j});
  else if (b.type === 'MEMOIRE') { const n = coachMemAdd(b.body.split(/\r?\n/).slice(0, 5)); mark(); save(); render(); toast(n ? T('Le coach s’en souviendra', 'The coach will remember') : T('Déjà en mémoire', 'Already remembered')); }
}
/* 12.145.0 : le familier écrit lettre par lettre avec sa petite voix (son « talk » du Donjon, une syllabe toutes les 3 lettres, hauteur tirée de son nom).
   Seulement quand le coach est ton familier ; sans le jeu, comme avant. Toucher la bulle affiche tout. Voix coupable (S.settings.coachVoice) et muette si « Sons du jeu » est coupé. */
let CTW = null;
const coachVoiceOn = () => S.settings.coachVoice !== false;
function coachPitch() { const p = coachPer(); if (!p) return 1; try { return FamVoice.vo(p.sp)[0]; } catch (e) {} let h = 0; for (const c of String(p.name || '') + (p.sp || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return .82 + (h % 50) / 100; }
const coachTimbre = () => { const p = coachPer(); try { return p ? FamVoice.vo(p.sp)[1] : 0; } catch (e) { return 0; } }; /* 12.208.0 : la voix propre au familier, la même que pendant les séances */
function coachTwTarget() { if (!CTW) return ''; const C = coachS; if (CTW.i === 'live') return coachParse(C.live || '').prose || ''; const m = C.msgs[CTW.i]; return m ? coachParse(m.t, m.vid).prose || '' : ''; }
function coachTwStep() {
  if (!CTW) return; if (typeof cur !== 'function' || cur().v !== 'coach') { CTW = null; return; } const el = document.getElementById(CTW.i === 'live' ? 'cblive' : 'cbtw');
  const full = coachTwTarget(), now = performance.now(), dt = Math.min(100, now - (CTW.t || now)); CTW.t = now;
  if (el && full) {
    const back = full.length - CTW.n, speed = 75 + Math.max(0, back - 60) * 1.2; /* rapide, et plus vite encore s'il a beaucoup de retard */
    const n0 = Math.floor(CTW.n); CTW.n = Math.min(full.length, CTW.n + speed * dt / 1000); const n1 = Math.floor(CTW.n);
    if (n1 > n0) { el.innerHTML = coachFmt(full.slice(0, n1)) + (n1 < full.length ? '<span class="cbcur"></span>' : '');
      for (let k = n0; k < n1; k++) if (/[\p{L}\p{N}]/u.test(full[k]) && ++CTW.c % 3 === 0 && coachVoiceOn() && now - (CTW.v || 0) > 55) { CTW.v = now; try { RogueSfx.play('talk', CTW.p * (.96 + Math.random() * .08), CTW.w); } catch (e) {} }
      const sc = $('#coachsc'); if (sc) sc.scrollTop = sc.scrollHeight; }
  }
  if (CTW.i !== 'live' && full && CTW.n >= full.length) { CTW = null; if (cur().v === 'coach') render(); return; }
  if (CTW.i !== 'live' && !full) { CTW = null; return; }
  requestAnimationFrame(coachTwStep);
}
function coachTwStart(i) { const go = !CTW; if (!CTW) CTW = {n: 0, c: 0, p: coachPitch(), w: coachTimbre()}; CTW.i = i; CTW.t = performance.now(); if (go) requestAnimationFrame(coachTwStep); }
function coachTwSkip() { if (!CTW) return; if (CTW.i === 'live') { CTW.n = coachTwTarget().length; return; } CTW = null; render(); }
function vCoach() {
  const C = coachS, has = gemHas(), last = C.msgs[C.msgs.length - 1];
  const bub = (m, i) => { if (m.r === 'u') return `<div class="cbu"><div>${esc(m.t)}${m.im ? `<span class="cbim">${ic('camera', 13)} ${m.im}</span>` : ''}</div></div>` + (typeof crisisHit === 'function' && crisisHit(m.t) ? crisisCard() : ''); /* ressources de crise affichées par l'appli, sans attendre l'IA */
    const sp = coachParse(m.t, m.vid), cut = !CTW && i === C.msgs.length - 1 && !C.busy && (m.cut || sp.blocks.some(b => b.cut)), cards = sp.blocks.some(b => b.type === 'PLAN') ? coachPlanCard(sp.blocks, i, m.done && m.done.plan) : sp.blocks.map((b, j) => coachCard(b, i, j, m.done && m.done[j])).join('');
    if (CTW && CTW.i === i && sp.prose) return `<div class="cba">${coachAv()}<div><div class="cbt" id="cbtw" data-act="coach-tw">${coachFmt(sp.prose.slice(0, Math.floor(CTW.n)))}<span class="cbcur"></span></div></div></div>`; /* 12.145.0 : en train d'écrire : cartes et suite après */
    return `<div class="cba">${coachAv()}<div>${sp.prose ? `<div class="cbt">${coachFmt(sp.prose)}</div>` : ''}${cards}${!sp.prose && !cards ? `<div class="cbt muted">${T('Le coach n’a rien pu proposer. Reformule ta demande.', 'The coach couldn’t suggest anything. Rephrase your request.')}</div>` : ''}${cut ? `<div class="cbr"><span class="small">${sp.blocks.some(b => b.cut) ? T('La réponse a été coupée avant la fin : la routine est incomplète.', 'The answer was cut off before the end: the routine is incomplete.') : T('La réponse a été coupée avant la fin.', 'The answer was cut off before the end.')}</span><button class="btn sm primary" data-act="coach-redo">${ic('refresh', 14)} ${T('Générer une nouvelle réponse', 'Try another answer')}</button></div>` : ''}${m.loc ? '' : `<button class="cbrep" data-act="coach-rep" data-i="${i}"${m.rep ? ' disabled' : ''}>${ic('alert', 12)} ${m.rep ? T('Signalé', 'Reported') : T('Signaler', 'Report')}</button>`}</div></div>`; };
  const lastBlocks = last && last.r === 'a' ? coachParse(last.t, last.vid).blocks.length : 0;
  const lastU = [...C.msgs].reverse().find(x => x.r === 'u'), lift = lastU && /s[ée]ance|routine|programme|entra[iî]n|muscu|exercice|s[ée]rie|bilan|workout|program|training|lift|exercise|review/i.test((lastU.p || '') + ' ' + lastU.t) && !/repas|aliment|manger|mang[ée]|calorie|prot[ée]ine|nutrition|meal|food|eat|recipe|recette/i.test(lastU.t);
  const lch = last && last.r === 'a' && !last.loc ? coachParse(last.t, last.vid).ch || [] : [];
  const topic = (C.msgs.find(x => x.r === 'u' && x.k) || {}).k, nx = COACH_NEXT()[topic === 'fresh' ? 'improve' : topic] || [];
  const chips = !CTW && !C.busy && !C.err && !C.pend && last && last.r === 'a' && !last.loc ? lch.length ? lch.map((x, k) => ['pick' + k, x]) : nx.length ? nx.map((x, k) => ['nx' + k, x[0]]) : [...(S.routines.length && !lastBlocks && lift ? [['mod', T('Oui, modifie mes séances', 'Yes, change my workouts')]] : []), ['yes', T('Oui, vas-y', 'Yes, go ahead')], ['simple', T('Explique plus simplement', 'Explain more simply')]] : [];
  /* 12.144.0 : en-tête clair : « Ce qu'il sait de toi » en toutes lettres ; le compteur seulement quand il reste 5 demandes ou moins */
  const left = gemKeyHas() ? 99 : gemShLeft(), keyBtn = `<span class="row" style="gap:4px;flex:none;align-items:center">${coachPer() ? `<button class="btn sm ghost" data-act="coach-voice" aria-label="${coachVoiceOn() ? T(`Couper la voix de ${coachNm()}`, `Mute ${coachNm()}’s voice`) : T(`Remettre la voix de ${coachNm()}`, `Turn ${coachNm()}’s voice back on`)}">${ic(coachVoiceOn() ? 'vol' : 'volx', 16)}</button>` : ''}<button class="btn sm ghost" data-act="coach-mem" style="white-space:nowrap">${ic('bookmark', 15)} ${T('Ce qu’il sait de toi', 'What it knows')}</button>${left <= 5 ? `<button class="btn sm ghost" data-act="gem-key" style="white-space:nowrap;color:${left ? 'var(--muted)' : '#f97316'}">${T(`${left} demande${left > 1 ? 's' : ''} aujourd’hui`, `${left} left today`)}</button>` : ''}</span>`;
  /* 12.160.0 : boutons fixes au-dessus de la discussion ; écran de départ en deux colonnes, sans défiler */
  return `<div class="coachpg" id="coachpg"><div class="coachtop">${keyBtn}${C.msgs.length ? `<button class="btn sm ghost" data-act="coach-new" style="white-space:nowrap;margin-left:auto" aria-label="${T('Nouvelle conversation', 'New conversation')}">${ic('refresh', 16)}</button>` : ''}</div><div class="coachsc" id="coachsc">${C.msgs.length ? '' : `<div class="coachst"><b>${T('Demande ce que tu veux au coach', 'Ask the coach anything')}</b><p class="small muted">${T('Écris en bas, ou touche une question. Tu confirmes toujours avant qu’il change quelque chose.', 'Write below, or tap a question. You always confirm before it changes anything.')}</p>
      <div class="coachgr">${COACH_TOPICS().map(t => `<button data-act="coach-topic" data-k="${t.k}"><span class="cbi">${ic(t.icn, 16)}</span><b>${t.s || t.q}</b></button>`).join('')}</div></div>`}
    <div class="cbox">${C.msgs.map(bub).join('')}${C.busy ? `<div class="cba">${coachAv()}<div class="cbt" id="cblive"${CTW ? ' data-act="coach-tw"' : ''}>${CTW && CTW.n >= 1 ? coachFmt(coachTwTarget().slice(0, Math.floor(CTW.n))) + '<span class="cbcur"></span>' : C.live && !CTW ? coachFmt(coachParse(C.live).prose) : `<span class="cdots" role="status" aria-label="${T('Le coach réfléchit', 'The coach is thinking')}"><i></i><i></i><i></i></span><span class="muted">${(C.msgs[C.msgs.length - 1] || {}).big ? coachWaitTxt((C.msgs[C.msgs.length - 1] || {}).k) : T(`${coachNm()} réfléchit…`, `${coachNm()} is thinking…`)}</span><span class="muted small" id="cbsec" style="margin-left:6px">${C.t0 && Date.now() - C.t0 > 3000 ? Math.round((Date.now() - C.t0) / 1000) + ' s' : ''}</span>`}</div></div>` : ''}</div>
    ${C.err === 'age' || C.err === 'eu' ? `<div class="card"><p class="small" style="margin:0 0 8px">${esc(gemMsg({code: C.err}))}</p><button class="btn primary block" data-act="coach-alt">${ic('spark', 16)} ${T('Demander à Gemini (copier-coller)', 'Ask Gemini (copy-paste)')}</button></div>` : C.err ? `<div class="card"><p class="small" style="margin:0 0 8px">${C.err === 'nokey' ? T('Pour que le coach réponde ici, active-le une seule fois. C’est gratuit.', 'For the coach to answer here, turn on AI once. It’s free.') : esc(gemMsg({code: C.err}))}</p>
      ${C.err === 'reimg' ? '' : `<button class="btn primary block" data-act="${['nokey', 'badkey', 'shq', 'shfull'].includes(C.err) ? 'coach-on' : 'coach-retry'}">${['nokey', 'badkey', 'shq', 'shfull'].includes(C.err) ? T('Ajouter ma clé Gemini (gratuit)', 'Add my Gemini key (free)') : T('Réessayer', 'Try again')}</button>
      <button class="btn block ghost" data-act="coach-alt">`}${C.err === 'reimg' ? '' : `${T('Utiliser une autre IA (copier-coller)', 'Use another AI (copy-paste)')}</button>`}</div>` : ''}
    ${!C.busy && !C.err && last && last.r === 'a' ? gemRemCard() : ''}
    ${chips.length ? `<div class="chips" data-noswipe="1" style="margin:8px 0">${chips.map(([k, l]) => `<button class="chip" data-act="coach-chip" data-k="${k}">${l}</button>`).join('')}</div>` : ''}
    ${last && last.r === 'a' ? `<p class="muted" style="font-size:11.5px;margin:6px 2px 0">${T('Information générale, pas un avis médical.', 'General information, not medical advice.')}</p>` : ''}
    </div>
    <div class="coachin"><label class="btn" aria-label="${T('Prendre une photo', 'Take a photo')}">${ic('camera', 18)}<input type="file" accept="image/*" capture="environment" data-coachimg="1" hidden></label><label class="btn" aria-label="${T('Joindre une photo déjà prise', 'Attach an existing photo')}">${ic('image', 18)}${C.imgs.length ? `<i class="cbn">${C.imgs.length}</i>` : ''}<input type="file" accept="image/*" multiple data-coachimg="1" data-nopick="1" hidden></label><textarea id="coachtx" rows="1" maxlength="2000" placeholder="${C.pend ? T('Ta réponse…', 'Your answer…') : C.msgs.length ? T(`Réponds ${coachPer() ? 'à ' + coachNm() : 'au coach'}…`, `Reply to ${coachPer() ? coachNm() : 'the coach'}…`) : T('Écris ta question…', 'Write your question…')}">${esc(C.draft)}</textarea><button class="btn primary" data-act="coach-send" ${C.busy ? 'disabled' : ''} aria-label="${T('Envoyer', 'Send')}">${ic('send', 18)}</button></div></div>`;
}
/* L'écran du coach ne défile pas : la zone de discussion prend la place entre l'en-tête et la barre du bas, la saisie reste collée en bas */
function coachFit(c, keep) {
  const on = !!c && c.v === 'coach' && stack.length === 1; document.documentElement.classList.toggle('coach-on', on); if (!on) return;
  const s0 = $('#coachsc'), low = !s0 || s0.scrollHeight - s0.scrollTop - s0.clientHeight < 80; coachWatch();
  const fit = () => { const p = $('#coachpg'), nv = $('#nav'); if (!p || cur().v !== 'coach') return; window.scrollTo(0, 0); p.classList.remove('tight'); const top = p.getBoundingClientRect().top, nr = nv ? nv.getBoundingClientRect() : null, bot = nr && nr.height && nr.top > top ? nr.top : window.innerHeight; p.style.height = Math.max(220, Math.floor(wobFree(bot) - top - 6)) + 'px'; const sc = $('#coachsc'); if (sc && !coachS.msgs.length && sc.scrollHeight > sc.clientHeight + 2) p.classList.add('tight'); if (sc && coachS.msgs.length && !(keep && !low)) sc.scrollTop = sc.scrollHeight; };
  fit(); setTimeout(fit, 80); setTimeout(fit, 400);
}
try { if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { if (typeof cur === 'function' && cur().v === 'coach') coachFit(cur()); }); } catch (e) {}
/* Le minuteur de repos apparaît ou finit : la saisie remonte ou redescend, sans bouger la lecture */
let coachOb = null;
function coachWatch() { const t = $('#timer'); if (coachOb || !t || typeof MutationObserver !== 'function') return; let on = t.classList.contains('show'); coachOb = new MutationObserver(() => { const n = t.classList.contains('show'); if (n !== on) { on = n; if (cur().v === 'coach') coachFit(cur(), 1); } }); coachOb.observe(t, {attributes: true, attributeFilter: ['class']}); }
/* 12.159.0 : la barre de séance se cache pendant qu'on écrit ; la zone reprend sa place après */
addEventListener('focusout', e => { if (typeof cur !== 'function' || !e.target || !e.target.closest) return; if (e.target.closest('.coachin')) setTimeout(() => coachFit(cur(), 1), 120); else if (e.target.closest('.gchat')) setTimeout(gcFit, 120); });
const COACH_YT = /(https?:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\/\S+)/i;
/* Envoie le dernier message de l'utilisateur avec la discussion (12 derniers échanges) et tout ce que le coach doit savoir */
function coachVidSum(x) { let d = null; try { d = vidParse(x.t, x.vid); } catch (e) {} if (!d) return T('(Analyse de la vidéo : rien de lisible.)', '(Video analysis: nothing readable.)');
  const names = g => d.items.filter(y => d.groups ? y.g === g : true).map(y => `${y.name}${y.sets ? ' ' + y.sets + 'x' + (y.reps || (y.sec ? y.sec + 's' : '')) : ''}`).join(', ');
  return T('(Analyse de la vidéo, déjà montrée à l’utilisateur avec un bouton pour l’ajouter. ', '(Video analysis, already shown to the user with a button to add it. ') + (d.groups ? d.groups.map((n, g) => `${n} : ${names(g)}`).join(' | ') : `${d.title || ''} : ${names(0)}`) + ')'; }
async function coachRun() {
  const C = coachS, i = C.msgs.length - 1, m = C.msgs[i]; if (!m || m.r !== 'u' || C.busy) return;
  if (typeof aiGate === 'function' && !(await aiGate())) { C.err = aiWhy(); coachKeep(); render(); return; } /* moins de 18 ans : Gemini en externe */
  if (!gemHas()) { C.err = gemShSt().full ? 'shfull' : 'shq'; render(); return; }
  if (m.im && !m._imgs) { C.msgs.pop(); if (m.t && m.t !== T('(photo)', '(photo)')) C.draft = m.t; C.err = 'reimg'; coachKeep(); render(); return; } /* 12.132.0 : photo perdue à la fermeture de l'appli */
  C.busy = true; C.err = ''; C.t0 = Date.now(); render();
  /* 12.268.0 : temps écoulé sous « réfléchit… » (lenteur signalée), et durée de chaque réponse gardée sur l'appareil (localStorage rl-coachms, 20 dernières) */
  const secT = setInterval(() => { const el = document.getElementById('cbsec'); if (!C.busy || coachS !== C) { clearInterval(secT); return; } if (el) el.textContent = Math.round((Date.now() - C.t0) / 1000) + ' s'; }, 1000);
  try { const hist = C.msgs.slice(Math.max(0, i - 12), i).map(x => ({role: x.r === 'u' ? 'user' : 'model', text: x.vid ? coachVidSum(x) : x.p || x.t})); /* 12.270.0 : la réponse d'une vidéo reste dans la discussion (résumée), sinon « donne-moi ça » ne savait plus de quoi on parlait */ while (hist.length && hist[0].role !== 'user') hist.shift();
    const yt = (m.t.match(COACH_YT) || [])[1] || null, vk = yt ? (/[ée]tir|stretch|mobilit|yoga/i.test(m.t) ? 'stretch' : 'workout') : null;
    /* 12.135.0 : la réponse s'écrit au fur et à mesure ; le coach peut appeler les outils de l'appli (aliments réels, historique) */
    const live = t => { if (coachS !== C) return; C.live = t; if (coachPer() && !matchMedia('(prefers-reduced-motion: reduce)').matches) { if (coachParse(t).prose) coachTwStart('live'); return; } const el = document.getElementById('cblive'); if (!el) return; const sp = coachParse(t); el.innerHTML = sp.prose ? coachFmt(sp.prose) : `<span class="muted">${T(`${coachNm()} écrit…`, `${coachNm()} is writing…`)}</span>`; const sc = $('#coachsc'); if (sc) sc.scrollTop = sc.scrollHeight; };
    const tool = n => { const el = document.getElementById('cblive'); if (el && coachS === C) el.innerHTML = `<span class="muted">${n.includes('chercher_aliment') ? T('Le coach cherche le vrai produit…', 'The coach is looking up the real product…') : T('Le coach regarde ton historique…', 'The coach is checking your history…')}</span>`; };
    const t = yt ? await gemAsk(vidPrompt(vk) + '\n' + yt, {yt}) : await gemAsk(m.p || m.t, {hist, sys: coachSys(), imgs: m._imgs || [], web: !!m.web, ...(m.big || coachS.msgs.some(x => x.r === 'u' && x.big) ? {best: 1, think: 'low'} : {}), onText: live, onTool: tool, ...(m.web ? {} : {tools: COACH_TOOLS(), fns: cTool})});
    clearInterval(secT); try { const L = JSON.parse(localStorage.getItem('rl-coachms') || '[]'); L.push({d: Date.now(), ms: Date.now() - C.t0, m: gemLast && gemLast.model || ''}); localStorage.setItem('rl-coachms', JSON.stringify(L.slice(-20))); } catch (e) {}
    if (coachS !== C) return; C.msgs.push({r: 'a', t, ...(vk ? {vid: vk} : {}), ...(!vk && coachCutOf(t) ? {cut: 1} : {})}); delete m._imgs;
    if (coachPer() && !matchMedia('(prefers-reduced-motion: reduce)').matches && coachParse(t, vk).prose) coachTwStart(C.msgs.length - 1); else CTW = null; }
  catch (e) { clearInterval(secT); if (coachS !== C) return; C.err = e.code || 'net'; CTW = null; }
  C.busy = false; C.live = ''; coachKeep(); if (cur().v === 'coach') render();
}
function coachPush(t, p, o = {}) { const im = coachS.imgs.length; coachS.msgs.push({r: 'u', t: t || T('(photo)', '(photo)'), ...(p ? {p} : {}), ...(o.web ? {web: 1} : {}), ...(o.big ? {big: 1} : {}), ...(o.k ? {k: o.k} : {}), ...(im ? {im, _imgs: coachS.imgs.slice()} : {})}); coachS.imgs = []; coachS.draft = ''; coachS.err = ''; coachRun(); }
const coachShow = () => { closeAll(); if (stack[0].v !== 'coach' || stack.length > 1) { setRoot('coach'); render(); } };
/* Ouvre le coach sur une question précise : q = ce que l'utilisateur voit, p = ce qui part vraiment */
function coachAsk(q, p, o = {}) { if (!p) { toast(T('Rien à envoyer pour l’instant', 'Nothing to send yet')); return; } coachS = coachNew(); coachShow(); coachPush(q, p, o); }
function coachTopic(k) {
  const t = COACH_TOPICS().find(x => x.k === k); if (!t) return;
  if (k === 'import') { aiGuide('transfer'); return; } /* 12.144.0 : l'appli trouve elle-même images et vidéos des étirements : le coach répond dans la discussion */
  if (k === 'form') { coachFormOpen(''); return; } /* 12.139.0 */
  if (t.ask) { coachS = {...coachNew(), msgs: [{r: 'u', t: t.q}, {r: 'a', t: t.ask, loc: 1}], pend: k}; coachShow(); render(); return; }
  const p = t.p(); if (!p) { coachShow(); toast(t.no || ''); return; } coachAsk(t.q, p, {...(t.big ? {big: 1} : {}), k: t.k});
}
function coachSendTxt() {
  const C = coachS, x = (($('#coachtx') || {}).value || C.draft || '').trim(); if ((!x && !C.imgs.length) || C.busy) return;
  if (C.pend) { const t = COACH_TOPICS().find(y => y.k === C.pend); C.pend = null; coachPush(x, t ? t.p(x) : x, {web: t && t.web, big: t && t.big, k: t && t.k}); return; }
  coachPush(x);
}
/* 12.132.0 : « Utiliser une autre IA » du coach : la demande part dans l'application Gemini, sa réponse revient dans la discussion (cartes comprises) */
function coachAlt() {
  const C = coachS, m = [...C.msgs].reverse().find(x => x.r === 'u'); if (!m) return;
  gemDlg({ext: true, noInt: true, title: T('Demander à une autre IA', 'Ask another AI'), extra: null,
    hint: T('L’application Gemini (ou une autre IA) reçoit la même demande que le coach, avec tes données. Sa réponse revient ici, dans la discussion.', 'The Gemini app (or another AI) gets the same request as the coach, with your data. Its answer comes back here, in the chat.') + (m.im ? ' ' + T('Ton message avait une photo : joins-la aussi dans Gemini.', 'Your message had a photo: attach it in Gemini too.') : ''),
    prompt: () => coachSys() + '\n\n=== ' + T('MA DEMANDE', 'MY REQUEST') + ' ===\n' + (m.p || m.t),
    done: t => { if (coachS !== C) return; C.msgs.push({r: 'a', t}); C.err = ''; C.busy = false; coachKeep(); coachShow(); render(); }});
}
function coachAct(a, b) {
  switch (a) {
    case 'coach': coachShow(); break;
    case 'coach-topic': coachTopic(b.dataset.k); break;
    case 'coach-send': coachSendTxt(); break;
    case 'coach-new': coachS = coachNew(); coachKeep(); render(); break;
    case 'coach-retry': coachRun(); break;
    case 'coach-redo': { const C = coachS, L = C.msgs[C.msgs.length - 1]; if (!L || L.r !== 'a') break; C.msgs.pop(); const u = [...C.msgs].reverse().find(x => x.r === 'u'); if (u) u.big = 1; coachKeep(); coachRun(); break; } /* 12.183.0 : refaire avec Flash */
    case 'coach-on': gemSetup(() => { coachS.err = ''; render(); coachRun(); }); break;
    case 'coach-alt': coachAlt(); break;
    case 'coach-do': coachDo(+b.dataset.i, +b.dataset.j); break;
    case 'coach-mem': coachMemOpen(); break;
    case 'coach-tw': coachTwSkip(); break;
    case 'coach-rep': { const C = coachS, i = +b.dataset.i, m = C.msgs[i]; if (!m || m.r !== 'a') break; const q = (C.msgs.slice(0, i).reverse().find(x => x.r === 'u') || {}).t || ''; aiReport('coach', `Q : ${q}\nR : ${coachParse(m.t, m.vid).prose || m.t}`, () => { m.rep = 1; coachKeep(); render(); }); break; }
    case 'coach-voice': S.settings.coachVoice = !coachVoiceOn(); save(); render(); toast(coachVoiceOn() ? T(`Voix de ${coachNm()} activée`, `${coachNm()}’s voice on`) : T(`${coachNm()} écrit en silence`, `${coachNm()} writes silently`)); break;
    case 'coach-q': { const q = COACH_Q[b.dataset.k] && COACH_Q[b.dataset.k](b.dataset.id); if (q) { closeAll(); coachAsk(q[0], q[1], ['rt', 'stats', 'st', 'cd'].includes(b.dataset.k) ? {big: 1, k: 'q_' + b.dataset.k} : {}); } break; } /* 12.186.0 : analyses en Flash */
    case 'coach-mem-rm': { const m = (S.coachMem || []).find(x => x.id === b.dataset.id); if (m) { m.x = 1; save(); closeModal(); coachMemOpen(); } break; }
    case 'coach-mem-add': { const t = (($('#cmemt') || {}).value || '').trim(); if (!t) { toast(T('Écris d’abord l’info', 'Write the info first')); break; } coachMemAdd([t]); save(); closeModal(); coachMemOpen(); break; }
    case 'coach-wk': coachWkGo(); break;
    case 'coach-plan': coachPlanDo(+b.dataset.i); break;
    case 'coach-fu': coachFuDo(b.dataset.id, b.dataset.v); break;
    case 'coach-day-x': delete S.coachDay; save(); render(); break;
    case 'coach-tmp-x': delete S.coachTmp; save(); render(); toast(T('Ton horaire habituel est de retour', 'Your usual schedule is back')); break;
    case 'coach-eq': { const o = eqp(); S.settings.eqp = {...o, cur: b.dataset.k}; save(); closeModal(); coachMemOpen(); break; }
    case 'coach-eqi': { const o = JSON.parse(JSON.stringify(eqp())), it = o.list[o.cur].it = o.list[o.cur].it || [], k = b.dataset.k, i2 = it.indexOf(k); if (i2 >= 0) it.splice(i2, 1); else it.push(k); S.settings.eqp = o; save(); closeModal(); coachMemOpen(); break; }
    case 'coach-hz': if (cHurt) { cHurt.z = b.dataset.z; coachHurtDraw(); } break;
    case 'coach-hlv': if (cHurt) { cHurt.lv = +b.dataset.v; coachHurtDraw(); } break;
    case 'coach-hok': { const c = coachHurtSave(); if (!c) break; closeModal(); toast(T(`${hurtZN(c.z)} noté. Je te redemande dans 3 jours.`, `${hurtZN(c.z)} logged. I’ll ask again in 3 days.`)); setTimeout(() => { if (!S.active || !S.active.exercises[c.ei]) return; const x = document.createElement('button'); x.dataset.act = 'ex-replace'; x.dataset.e = c.ei; onClickAct({target: x}); }, 60); break; }
    case 'coach-hask': { const c = coachHurtSave(); if (!c) break; const e = S.active.exercises[c.ei]; closeAll(); coachAsk(T(`J’ai mal (${hurtZN(c.z).toLowerCase()}) pendant ${e.name}`, `It hurts (${hurtZN(c.z).toLowerCase()}) during ${e.name}`), T(`Pendant ma séance, « ${e.name} » me fait mal à ${hurtZN(c.z).toLowerCase()} (${HURT_LV[c.lv][0].toLowerCase()}, déjà noté dans l'appli). Que faire pour le reste de la séance? Puis propose d'adapter mes routines pour la suite.`, `During my workout, “${e.name}” hurts my ${hurtZN(c.z).toLowerCase()} (${HURT_LV[c.lv][1].toLowerCase()}, already logged in the app). What should I do for the rest of the workout? Then offer to adapt my routines going forward.`)); break; }
    case 'coach-why': coachWhy(+b.dataset.e); break;
    case 'coach-ad': coachAdGo(b.dataset.id, b.dataset.v === '1'); break;
    case 'coach-ad-x': S.coachAdX = cToday(); save(); render(); break;
    case 'coach-lite': if (b.dataset.v === '1') { S.coachDay = {d: cToday(), k: 'lite'}; coachRew(); toast(T('Séance allégée pour aujourd’hui', 'Lighter workout for today')); } else S.coachDayNo = cToday(); save(); render(); break;
    case 'coach-dl': { const wk = coachWkKey(); if (b.dataset.v === '1') { S.coachDl = wk; S.settings.deload = {pct: 10, until: fdShift(wk, 6)}; coachRew(); toast(T('Semaine légère : charges −10 % jusqu’à dimanche', 'Light week: weights −10% until Sunday')); } else S.coachDlNo = wk; save(); render(); break; }
    case 'coach-pg': { const p = progOn(); if (!p) break; p.end = 1; save(); if (b.dataset.v === 'bilan') coachAsk(T(`Bilan de mon programme « ${p.n} »`, `Review of my program “${p.n}”`), T(`J'ai fini mon programme « ${p.n} » de ${p.w} semaines (commencé le ${p.a}). Utilise l'outil historique pour comparer le début et la fin de mes exercices principaux, dis ce qui a progressé, puis propose la suite (et demande avant d'appliquer).`, `I finished my ${p.w}-week program “${p.n}” (started ${p.a}). Use the history tool to compare the start and end of my main exercises, say what improved, then suggest what’s next (and ask before applying).`)); else render(); break; }
    case 'coach-form': coachFormOpen(b.dataset.e != null && S.active && S.active.exercises[+b.dataset.e] ? S.active.exercises[+b.dataset.e].name : ''); break;
    case 'coach-form-new': if (cForm) { cForm.frames = null; cForm.res = null; cForm.err = ''; coachFormDraw(); } break;
    case 'coach-form-ask': { const F = cForm, R = F && F.res; if (!R) break; closeAll(); const L = R.corrections.map(x => x.titre + ' (' + x.constat + ' → ' + x.conseil + ')').join(' ; '), lv = FORM_LV()[formLv(R)]; coachAsk(T(`Ma technique au ${F.name}`, `My ${F.name} form`), L ? T(`Analyse vidéo de ma technique au ${F.name} : ${lv}. ${L}.${F.goal ? ` Ce que je cherche : ${F.goal}.` : ''} Donne-moi 2 ou 3 repères simples pour ma prochaine série. Propose un exercice d'aide seulement si c'est vraiment utile.`, `Video check of my ${F.name} form: ${lv}. ${L}.${F.goal ? ` What I'm after: ${F.goal}.` : ''} Give me 2 or 3 simple cues for my next set. Suggest a helper exercise only if it's really useful.`) : T(`Analyse vidéo de ma technique au ${F.name} : rien à corriger.${F.goal ? ` Ce que je cherche : ${F.goal}.` : ''} Comment progresser à partir de là?`, `Video check of my ${F.name} form: nothing to fix.${F.goal ? ` What I'm after: ${F.goal}.` : ''} How do I progress from here?`)); break; }
    case 'coach-notif': S.settings.coNotif = S.settings.coNotif === false; save(); try { remindSync(); } catch (e) {} closeModal(); coachMemOpen(); break;
    case 'coach-wk-x': S.settings.wkBil = coachWkKey(); save(); render(); break;
    case 'coach-chip': { const k = b.dataset.k;
      if (k === 'mod') coachPush(T('Oui, modifie mes séances', 'Yes, change my workouts'), T('Oui, modifie mes routines selon tes recommandations. Explique les changements en 2 ou 3 phrases, puis donne les routines modifiées au complet dans un bloc ROUTINE.', 'Yes, change my routines following your recommendations. Explain the changes in 2 or 3 sentences, then give the changed routines in full in a ROUTINE block.'));
      else if (/^pick\d$/.test(k)) { const L = coachS.msgs[coachS.msgs.length - 1], ch = L ? coachParse(L.t, L.vid).ch || [] : [], x = ch[+k.slice(4)]; if (x) coachPush(x); }
      else if (/^nx\d$/.test(k)) { const C = coachS, tp = (C.msgs.find(x => x.r === 'u' && x.k) || {}).k, x = (COACH_NEXT()[tp === 'fresh' ? 'improve' : tp] || [])[+k.slice(2)]; if (x) coachPush(x[0], x[1]); }
      else if (k === 'yes') coachPush(T('Oui, vas-y', 'Yes, go ahead')); else coachPush(T('Explique plus simplement', 'Explain more simply')); break; }
    default: return false;
  }
  return true;
}
document.addEventListener('input', e => { if (typeof cur !== 'function') return; /* chargé avant index.html */ const t = e.target; if (t && t.id === 'coachtx') { coachS.draft = t.value; t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; } });
document.addEventListener('change', async e => { if (typeof cur !== 'function') return; /* chargé avant index.html */ const t = e.target; if (!t || !t.dataset || !t.dataset.coachimg || !t.files || !t.files.length) return; const fs = [...t.files].slice(0, 4); t.value = ''; for (const f of fs) { try { coachS.imgs.push(await shrinkImg(f, 1280, .8)); } catch (er) {} } coachS.imgs = coachS.imgs.slice(-4); render(); });
function fdAct(a, b) {
  const D = b.dataset || {};
  switch (a) {
    case 'fd-add': closeAll(); fdAdd(D.d, D.m, null, D.pl ? 1 : 0); break;
    /* 12.193.0 : plan de repas (aliments prévus, cochés quand mangés) */
    case 'fd-plchk': { const c = cur(); fdPlEat(c.d || fdToday(), [D.id]); break; }
    case 'fd-plall': { const d = D.d || cur().d || fdToday(), m = D.m == null ? -1 : +D.m; fdPlEat(d, fdPlan(d).filter(e => m < 0 || e.m === m).map(e => e.id)); closeAll(); break; }
    case 'fd-plclr': (async () => { const d = D.d, m = +D.m, P = fdPlan(d), keep = P.filter(e => m >= 0 && e.m !== m); if (keep.length === P.length) return; if (!(await askConfirm(T('Retirer ces aliments prévus? Ce que tu as déjà coché reste dans ton journal.', 'Remove these planned foods? What you already checked off stays in your diary.'), T('Retirer', 'Remove')))) return; fdPlanSet(d, keep); save(); closeAll(); render(); })(); break;
    case 'fd-pled': { const d = cur().d || fdToday(), e = fdPlan(d).find(x => x.id === D.id); if (!e) break; fdCtx = {d, m: e.m, pl: 1}; const f = e.ref === 'q' ? {id: 'q', man: 1, n: e.n, per: e.per, srv: [{l: e.ul, g: e.ug}]} : fdMine(e.ref) || caById(e.ref) || {id: e.ref, n: e.n, b: e.b, per: e.per, srv: []}; fdPortion(f, e); break; }
    case 'fd-pl-eat': if (fdP) { fdP.eat = 1; fdSave(); } break;
    case 'fd-scan0': fdCtx = {d: D.d || fdToday(), m: fdMealNow()}; fdQ = ''; fdScan(); break;
    case 'fd-scan': closeAll(); fdScan(); break;
    case 'fd-man': closeAll(); fdMakeStart(false, fdQ ? {n: fdQ} : null); break;
    case 'fd-make': closeAll(); fdMakeStart(true); break;
    case 'fd-scan-skip': { const mk = fdScanMk || {}; closeAll(); fdScanMk = null; if (mk.fix) { const m = fdMine(mk.fix); if (m) fdManual(false, m.code || '', fdFixPre(m), m.id); } else fdManual(mk.make, '', mk.pre, mk.ed); break; }
    case 'fd-man-scan': { const pre = fdManGet(), make = fdMk, ed = fdMan.ed; closeAll(); fdScanMk = {make, pre, ed}; fdScan(); break; }
    case 'fd-fix': if (fdP) { const f = fdP.f; closeModal(); fdFixOpen(f); } break;
    case 'fd-fix-scan': if (fdP) { const f = fdP.f; closeModal(); fdFixScan(f); } break;
    case 'fd-rep': if (fdP && fdP.ed) { const e = fdP.ed, d = fdP.d, pl = !!fdP.pl, gr = e.qa || e.man ? 0 : (+e.q || 0) * (+e.ug || 0); fdP = null; closeAll(); fdAdd(d, e.m, null, pl); fdCtx.rep = {d, id: e.id, m: e.m, pl, gr}; fdQ = e.n || ''; const q = $('#fdq'); if (q) q.value = fdQ; fdDraw(); if (norm(fdQ).length >= 3) fdResto(); toast(T('Cherche ou scanne le bon produit : il remplacera celui-ci', 'Search or scan the right product: it will replace this one')); } break; /* 12.274.0 */
    case 'fd-man-ok': fdManOk(); break;
    case 'fd-code': fdByCode(($('#fdcode') || {}).value); break;
    case 'fd-tab': fdTab = D.t; fdDraw(); break;
    case 'fd-off': fdOnline(); break;
    case 'fd-ca-more': caN += 20; fdDraw(); break;
    case 'fd-ai-chk': fdAiChkOk(); break;
    case 'fd-ai-back': if (fdAI) { fdAI.chk = null; fdAiDraw(); } break;
    case 'fd-ai-rm': if (fdAI && fdAI.chk) { fdAI.chk.rows.splice(+D.i, 1); fdAiDraw(); } break;
    case 'fd-ai-lnk': if (fdAI) { fdAI.chk = null; fdAiDraw(); const t = $('#fdaitx'); if (t) { t.placeholder = T('Colle ici le lien de la page nutritionnelle du restaurant', 'Paste the restaurant nutrition page link here'); t.focus(); } } break;
    case 'fd-ai-q': if (fdAI && fdAI.q) { if (+D.i < 0) { const rows = fdAI.rows; fdAI.q = null; fdAiOk(rows.map(fdAiRowL).join('\n')); } else fdAiPick(+D.i); } break;
    case 'fd-pick': { const f = fdRes[+D.i]; if (f) { closeAll(); fdPortion(f); } break; }
    case 'fd-bk': { const f = fdRes[+D.i]; if (!f) break; if (fdBk.has(f.id)) fdBk.delete(f.id); else fdBk.set(f.id, f); fdDraw(); break; }
    case 'fd-bk-go': fdBkGo(); break;
    case 'fd-fi-ok': fdFiOk(); break;
    case 'fd-fi-undo': fdFiUndo(!b.closest('#fdfir')); break;
    case 'fd-fi-see': closeAll(); go('foodh'); break;
    case 'fd-fi-set': fdFiSet(D.k, D.v); break;
    case 'fd-imp-cap': { const d = (fdFi && fdFi.d) || fdToday(); fdFi = null; closeAll(); fdImpOpen(d); break; }
    case 'fd-imp': closeAll(); fdFiOpen(D.d || ((cur().v === 'food' || cur().v === 'foodm') && cur().d) || fdToday()); break;
    case 'fd-imp-go': fdImpGo(); break;
    case 'fd-imp-rm': if (fdIm && !fdIm.busy) { fdIm.imgs.splice(+D.i, 1); fdImpDraw(); } break;
    case 'fd-imp-tog': if (fdIm && fdIm.rows && fdIm.rows[+D.i]) { fdIm.rows[+D.i].on = !fdIm.rows[+D.i].on; fdImpDraw(); } break;
    case 'fd-imp-ok': fdImpOk(!!D.log); break;
    case 'fd-rz': { const dd = D.d, g = fdGoalFor(dd), a = g && g.fx ? (g.fx.nd || g.fx.wk || 0) : 0;
      askConfirm(T(`Repartir à zéro pour ${fdLbl(dd, true).toLowerCase()}? L’objectif revient à ton objectif normal (${a > 0 ? '−' : '+'}${Math.abs(a)} kcal), et les jours suivants comparent à partir de lui. Tu pourras annuler.`, `Reset ${fdLbl(dd, true).toLowerCase()}? The goal goes back to your normal goal (${a > 0 ? '−' : '+'}${Math.abs(a)} kcal), and the next days compare from it. You can undo.`), T('Repartir à zéro', 'Reset')).then(ok => { if (!ok) return; const f = FD(), rz = f.rz = {...(f.rz || {})}, lim = fdShift(fdToday(), -60); Object.keys(rz).forEach(k => { if (k < lim) delete rz[k]; }); rz[dd] = 1; save(); render(); toast(T('Report remis à zéro', 'Carry-over reset')); }); break; }
    case 'fd-rz-off': { const f = FD(); if (f.rz) { delete f.rz[D.d]; f.rz = {...f.rz}; } save(); render(); break; }
    case 'fd-rs-rep': if (fdP && fdP.f.id) restoShReport(fdP.f.id.slice(2)); break;
    case 'fd-sh-rep': if (fdP && fdP.f.code) fdShReport(fdP.f.code); break;
    case 'fd-fav': if (fdP) { fdFavTog(fdP.f); fdPDraw(); } break;
    case 'fd-favi': { const f = fdMine(D.id); if (f) { fdFavTog(f); render(); } break; }
    case 'fd-mfav': { const L = fdDay(D.d).filter(e => e.m === +D.m); L.forEach(e => { let f = fdMine(e.ref); if (!f && e.ref && e.ref !== 'q' && !e.ref.startsWith('c:')) { fdRemember({id: e.ref, n: e.n, b: e.b, per: e.per, srv: e.ug > 1 ? [{l: e.ul, g: e.ug}] : []}); f = fdMine(e.ref); } if (f) f.fav = 1; }); save(); closeAll(); toast(T('Ajoutés aux favoris', 'Added to favorites')); break; }
    case 'fd-fe': fdFoodEdit(D.id); break;
    case 'fd-fe-ok': fdFoodEditOk(); break;
    case 'fd-fe-del': (async () => { const f = fdMine(fdFE); if (f && await askConfirm(T(`Retirer « ${f.n} » de Mes aliments? Les journées déjà notées ne changent pas.`, `Remove “${f.n}” from My foods? Days already logged don’t change.`), T('Retirer', 'Remove'))) { FD().mine = FD().mine.filter(x => x !== f); save(); closeAll(); render(); } })(); break;
    case 'fd-meal': { if (!modals.some(x => x.querySelector('#fdadd'))) fdCtx = {d: fdToday(), m: fdMealNow()}; closeAll(); fdMealOpen(D.id); break; }
    case 'fd-meal-m': fdMO.m = +D.i; fdMealDraw(); break;
    case 'fd-meal-add': fdMealAdd(); break;
    case 'fd-meal-del': (async () => { const r = fdMeals().find(x => x.id === fdMO.id); if (r && await askConfirm(T(`Supprimer le repas « ${r.n} »? Les journées déjà notées ne changent pas.`, `Delete the meal “${r.n}”? Days already logged don’t change.`), T('Supprimer', 'Delete'))) { FD().meals = fdMeals().filter(x => x.id !== r.id); save(); closeAll(); render(); toast(T('Repas supprimé', 'Meal deleted')); } })(); break;
    case 'fd-meal-save': fdMealSaveOk(); break;
    case 'fd-quick': { const c = cur(); if (!modals.some(x => x.querySelector('#fdadd'))) { fdCtx = {d: D.d || ((c.v === 'food' || c.v === 'foodm') && c.d) || fdToday(), m: D.m != null ? +D.m : c.v === 'foodm' ? +c.m || 0 : fdMealNow()}; if (fdCtx.d > fdToday()) fdCtx.pl = 1; } closeAll(); fdQuick(); break; }
    case 'fd-q-m': fdCtx.m = +D.i; document.querySelectorAll('#fdqm .chip').forEach((x, i) => x.classList.toggle('on', i === fdCtx.m)); break;
    case 'fd-q-ok': fdQuickOk(); break;
    case 'fd-w': { const d = D.d, W = FD().wm = FD().wm || {}, v = Math.max(0, Math.min(10000, fdWml(d) + +D.v * fdWc().ml)); if (FD().w) delete FD().w[d]; if (v) W[d] = v; else delete W[d]; save(); render(); break; }
    case 'fd-wset': closeAll(); fdWSet(); break;
    case 'fd-wml': { const W = FD().wc = {...fdWc()}; W.ml = +D.v; document.querySelectorAll('#fdwset [data-act="fd-wml"]').forEach(x => x.classList.toggle('on', +x.dataset.v === W.ml)); break; }
    case 'fd-w-ok': { const W = FD().wc = {...fdWc()}, v = parseFloat((($('#fdwg') || {}).value || '').replace(',', '.')); W.goal = v > 0 ? Math.round(Math.min(10, v) * 1000) : 0; save(); closeAll(); render(); break; }
    case 'fd-goal': closeAll(); fdGoalOpen(); break;
    case 'fd-g-on': fdG.on = +D.v; fdGoalDraw(); break;
    case 'fd-g-mode': { if (fdG.mode === D.v) break; const k = +fdG.kcal || 2000; if (D.v === '%') { fdG.p = Math.round((+fdG.p || 0) * 4 / k * 100); fdG.c = Math.round((+fdG.c || 0) * 4 / k * 100); fdG.f = 100 - fdG.p - fdG.c; } else { fdG.p = Math.round(k * (+fdG.p || 0) / 100 / 4); fdG.c = Math.round(k * (+fdG.c || 0) / 100 / 4); fdG.f = Math.round(k * (+fdG.f || 0) / 100 / 9); } fdG.mode = D.v; fdGoalDraw(); break; }
    case 'fd-g-ok': fdGoalOk(); break;
    case 'fd-rem': closeAll(); fdRemOpen(); break;
    case 'fd-rem-on': fdRemOn = +D.v; document.querySelectorAll('#fdrem [data-act="fd-rem-on"]').forEach(x => x.classList.toggle('on', +x.dataset.v === fdRemOn)); break;
    case 'fd-rem-ok': fdRemOk(); break;
    case 'fd-csv': closeAll(); fdCsv(); break;
    case 'fd-dmenu': fdDayMenu(D.d); break;
    case 'fd-mmenu': fdMealMenu(D.d, +D.m); break;
    case 'fd-mopen': go('foodm', {d: D.d, m: +D.m}); break;
    case 'fd-mtab': { const c = cur(); c.m = +D.m; render(); break; }
    case 'fd-clr': fdClear(D.d, +D.m); break;
    case 'fd-undo': fdUndoGo(); break;
    case 'fd-cp-day': closeAll(); fdCopyTo(fdDay(D.d), D.d); break;
    case 'fd-cp-meal': closeAll(); fdCopyTo(fdDay(D.d).filter(e => e.m === +D.m), D.d); break;
    case 'fd-mv-meal': closeAll(); fdMoveAsk(fdDay(D.d).filter(e => e.m === +D.m).map(e => e.id), D.d); break;
    case 'fd-cp-m': fdCp.m = +D.i; fdCpDraw(); break;
    case 'fd-cp-d': { const i = fdCp.days.indexOf(D.d); if (i >= 0) fdCp.days.splice(i, 1); else fdCp.days.push(D.d); fdCpDraw(); break; }
    case 'fd-cp-go': fdCpGo(); break;
    case 'fd-sv-day': closeAll(); fdSaveMeal(fdDay(D.d), fdLbl(D.d, true)); break;
    case 'fd-sv-meal': closeAll(); fdSaveMeal(fdDay(D.d).filter(e => e.m === +D.m), fdMN(+D.m)); break;
    case 'fd-mrec': closeAll(); fdRecNew(fdDay(D.d).filter(e => e.m === +D.m), '', {d: D.d, m: +D.m}); break;
    case 'fd-sel-rec': { const c = fdSelOf(); if (c && !fdSelPl(c.d || fdToday(), c.sel).length) fdRecFromSel(); break; }
    case 'fd-rec-later': { const r = fdRecs().find(x => x.id === D.id), s = fdRecSrcOf(D.id); if (r) { r.keep = 1; if (s) fdRecSwap(s, []); save(); closeAll(); render(); toast(T(`Recette enregistrée : ${r.n}`, `Recipe saved: ${r.n}`)); } break; }
    case 'fd-rec-cook': { const r = fdRecs().find(x => x.id === D.id); if (r) { fdRecCook(r); save(); fdRecDraw(r.id); } break; }
    case 'fd-rec-nob': { const r = fdRecs().find(x => x.id === D.id); if (r) { delete r.b; delete r.bo; save(); fdRecDraw(r.id); } break; }
    case 'fd-rec-new': closeAll(); fdRecNew([], ''); break;
    case 'fd-rec-open': fdRecOpen(D.id); break;
    case 'fd-rec-st': fdRecSt(D.id); break;
    case 'fd-rec-phdel': fdRecPhDel(D.id); break;
    case 'fd-rec-sh': fdShRec(D.id); break;
    case 'fd-meal-sh': { const r = fdMeals().find(x => x.id === D.id); if (r) fdShMeal(r.n, r.it); break; }
    case 'fd-msh': fdShMeal(fdMN(+D.m), fdDay(D.d).filter(e => e.m === +D.m)); break;
    case 'fd-rx-p': fdRxP(+D.v); break;
    case 'fd-rx-st': if (fdRx) fdRxP(fdRx.p + .5 * +D.v > 0 ? fdRx.p + .5 * +D.v : fdRx.p); break;
    case 'fd-rx-m': if (fdRx) { fdRx.m = +D.i; fdRxDraw(); } break;
    case 'fd-rx-keep': fdRxKeep(); break;
    case 'fd-rx-log': fdRxLog(); break;
    case 'fd-rec-add': { const id = D.id, r = fdRecs().find(x => x.id === id); if (r && r.it.length) r.keep = 1; fdAdd(fdToday(), fdMealNow(), id); break; }
    case 'fd-rec-rm': { const r = fdRecs().find(x => x.id === D.id); if (r) { r.it.splice(+D.i, 1); r.keep = 1; save(); fdRecDraw(r.id); } break; }
    case 'fd-rec-del': (async () => { const r = fdRecs().find(x => x.id === D.id); if (r && await askConfirm(T(`Supprimer la recette « ${r.n} »? Les journées déjà notées ne changent pas.`, `Delete the recipe “${r.n}”? Days already logged don’t change.`), T('Supprimer', 'Delete'))) { FD().rec = fdRecs().filter(x => x !== r); fdPhGone(r.ph); save(); closeAll(); render(); } })(); break;
    case 'fd-rec-use': { const r = fdRecs().find(x => x.id === D.id); if (!r || !r.it.length) { toast(T('Ajoute d’abord des ingrédients', 'Add ingredients first')); break; } r.keep = 1; r.last = Date.now(); const c = cur(), src = fdRecSrcOf(r.id); fdCtx = src ? {d: src.d, m: src.m, src} : {d: ((c.v === 'food' || c.v === 'foodm') && c.d) || fdToday(), m: c.v === 'foodm' ? +c.m || 0 : fdMealNow()}; save(); closeAll(); fdPortion(fdRecFood(r)); break; }
    case 'fd-mine-t': { const c = cur(); c.t = D.t; render(); break; }
    case 'fd-mt-add': fdAsk(T('Nouveau type de repas', 'New meal type'), '', n => { const M = FD().mt = FD().mt || []; if (M.length < 6) M.push(n); }); break;
    case 'fd-mt-ren': { const i = +D.i; fdAsk(T('Renommer', 'Rename'), (FD().mt || [])[i], n => { FD().mt[i] = n; }); break; }
    case 'fd-mt-del': fdMtDel(+D.i); break;
    case 'fd-ask-ok': { const v = (($('#fdaskv') || {}).value || '').trim().slice(0, 30); if (!v) { toast(T('Écris un nom', 'Enter a name')); break; } const cb = fdAskCb; fdAskCb = null; if (cb) cb(v); save(); closeAll(); render(); break; }
    case 'fd-phv': fdPhotoView(D.d, +D.m, D.id); break;
    case 'fd-phdel': fdPhotoDel(D.d, +D.m, D.id); break;
    case 'fd-sel-on': { closeAll(); const c = cur(); c.sel = []; render(); break; }
    case 'fd-sel-end': fdSelEnd(); render(); break;
    case 'fd-sel': { const c = fdSelOf(); if (!c) break; const i = c.sel.indexOf(D.id); if (i >= 0) c.sel.splice(i, 1); else c.sel.push(D.id); render(); break; }
    case 'fd-sel-all': { const c = fdSelOf(); if (!c) break; const L = fdSelScope(c); c.sel = c.sel.length === L.length ? [] : L.map(e => e.id); render(); break; }
    case 'fd-sel-cp': { const c = fdSelOf(); if (c) fdCopyTo(fdSelList(), c.d || fdToday(), fdSelPl(c.d || fdToday(), c.sel)); break; }
    case 'fd-sel-mv': { const c = fdSelOf(); if (c) fdMoveAsk(c.sel.slice(), c.d || fdToday()); break; }
    case 'fd-mv-m': if (fdCp) { fdCp.m = +D.i; fdMvDraw(); } break;
    case 'fd-mv-d': if (fdCp) { fdCp.to = D.d; fdMvDraw(); } break;
    case 'fd-mv-go': fdMvGo(); break;
    case 'fd-sel-save': fdSaveMeal(fdSelList(), ''); break;
    case 'fd-sel-del': (async () => { const c = fdSelOf(); if (!c) return; const d = c.d || fdToday(), L = fdDay(d), P = fdPlan(d), n = c.sel.length;
      if (!(await askConfirm(T(`Retirer ${n} aliment${n > 1 ? 's' : ''}?`, `Remove ${n} food${n > 1 ? 's' : ''}?`), T('Retirer', 'Remove')))) return;
      fdUndo = {d, old: L.slice(), pl: fdPlOn() ? P.slice() : null}; FD().log[d] = L.filter(e => !c.sel.includes(e.id)); if (P.some(e => c.sel.includes(e.id))) fdPlanSet(d, P.filter(e => !c.sel.includes(e.id))); /* 27 déc. 2026 : le prévu se retire avec le reste, et « Annuler » le remet */
      fdSelEnd(); fdSync(d); save(); render(); toast(T('Retiré. Touche « Annuler » pour revenir.', 'Removed. Tap “Undo” to go back.')); })(); break;
    case 'fd-pm': fdP.m = +D.i; fdPDraw(); break;
    case 'fd-ok': fdSave(); break;
    case 'fd-del': if (fdP && fdP.pl) { const d = fdP.d; fdPlanSet(d, fdPlan(d).filter(x => x.id !== fdP.ed.id)); fdP = null; save(); closeAll(); render(); break; } { const d = fdP.d, L = FD().log[d] || []; fdUndo = {d, old: L.slice()}; FD().log[d] = L.filter(x => x.id !== fdP.ed.id); fdSync(d); save(); closeAll(); render(); fdP = null; break; }
    case 'fd-ed': { if (fdSelOf()) break; fdEdOpen(cur().d || fdToday(), D.id); break; }
    case 'fd-open': { const c = cur(), p = stack[stack.length - 2]; if (c.v === 'foodm' && p && p.v === 'food') { stack.pop(); p.d = D.d; render(); } else go('food', {d: D.d}); break; }
    case 'fd-day': { const c = cur(); c.d = D.d; delete c.sel; render(); break; }
    case 'fd-more': { const c = cur(); c.more = (c.more || 60) + 60; render(); break; }
    case 'fd-copy': fdCopy(D.d, +D.m); break;
    case 'fd-optm': closeAll(); fdOptOpen(); break;
    case 'fd-opt': { const o = S.settings.fdOpt = {...(S.settings.fdOpt || {})}; o[D.k] = fdO(D.k) ? 0 : 1; if (o[D.k] && D.k === 'nd' && fdO('wk')) { o.wk = 0; toast(T('Budget de la semaine désactivé : un seul report à la fois', 'Weekly budget turned off: one carry-over at a time')); } if (o[D.k] && D.k === 'wk' && fdO('nd')) { o.nd = 0; toast(T('Report au lendemain désactivé : un seul report à la fois', 'Next-day carry-over turned off: one carry-over at a time')); } save(); fdOptDraw(); break; }
    case 'fd-mg': fdMgOpen(); break;
    case 'fd-mg-ok': { const g = {}; let tot = 0; document.querySelectorAll('[data-fdmg]').forEach(i => { const v = Math.max(0, Math.round(parseFloat(i.value.replace(',', '.')) || 0)); g[i.dataset.fdmg] = v; tot += v; }); if (tot !== 100) { toast(T(`Le total est de ${tot} %. Il doit être de 100 %.`, `The total is ${tot}%. It must be 100%.`)); break; } S.settings.fdMg = g; save(); closeModal(); render(); break; }
    case 'fd-nut': fdNutOpen(D.d, D.m == null ? -1 : +D.m); break;
    case 'fd-sug': fdSugOpen(D.d); break;
    case 'fd-sg-m': case 'fd-sg-f': case 'fd-sg-xo': case 'fd-sg-x': case 'fd-sg-more': case 'fd-sg-add': fdSugAct(a, D); break;
    case 'fd-ai': { const c = cur(), inAdd = modals.some(x => x.querySelector('#fdadd')), d = inAdd ? fdCtx.d : D.d || ((c.v === 'food' || c.v === 'foodm') && c.d) || fdToday(), m = inAdd ? fdCtx.m : c.v === 'foodm' ? +c.m || 0 : fdMealNow(); closeAll(); fdAiOpen(D.k || 'meal', d, m); break; }
    case 'fd-ai-k': fdAI.k = D.k; fdAiDraw(); break;
    case 'fd-ai-m': if (fdAI) { fdAI.m = +D.i; document.querySelectorAll('#fdaim .chip').forEach((x, i) => { x.classList.toggle('on', i === fdAI.m); x.setAttribute('aria-pressed', i === fdAI.m); }); } break; /* sans redessiner : la dictée en cours et le message du coach restent en place */
    case 'fd-ai-copy': copy(fdAiPrompt()); break;
    case 'fd-ai-ok': fdAiOk(); break;
    case 'fd-ai-go': fdAiGo(); break;
    case 'fd-ai-on': gemSetup(() => fdAiDraw()); break;
    case 'fd-shop-add': { const i = $('#fdshn'), v = ((i || {}).value || '').trim().slice(0, 60); if (!v) break; fdShop().unshift({id: 's' + uid(), n: v}); save(); render(); const j = $('#fdshn'); if (j) j.focus(); break; } /* 12.166.0 : on peut enchaîner les articles */
    case 'fd-shop-tog': { const x = fdShop().find(y => y.id === D.id); if (x) { if (x.done) delete x.done; else x.done = 1; save(); render(); } break; }
    case 'fd-shop-gen': fdShopGen(); break;
    case 'fd-shop-clr': closeAll(); fdShDel(fdShop().filter(x => x.done).map(x => x.id), T('Articles cochés retirés', 'Checked items removed')); break;
    case 'fd-shop-all': closeAll(); fdShDel(fdShop().map(x => x.id), T('Liste vidée', 'List cleared')); break;
    case 'fd-shop-undo': fdShUndoGo(); break;
    case 'fd-tp': { const c = stack[stack.length - 1]; if (c) { c.tp = +b.dataset.v; render(); } break; }
    case 'fd-shop-menu': fdShMenu(); break;
    case 'fd-shop-ed': fdShEd(D.id); break;
    case 'fd-shop-r': { const w = $('#fdshed'); if (w) w.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b)); break; }
    case 'fd-shop-ok': fdShEdOk(); break;
    case 'fd-shop-del': { const w = $('#fdshed'), x = w && fdShop().find(y => y.id === w.dataset.id); closeModal(); if (x) fdShDel([x.id], T(`« ${x.n} » supprimé`, `“${x.n}” deleted`)); break; }
    case 'fd-shop-copy': closeAll(); try { navigator.clipboard.writeText(fdShTxt()).then(() => toast(T('Liste copiée', 'List copied')), () => toast(T('Copie impossible', 'Can’t copy'))); } catch (e) { toast(T('Copie impossible', 'Can’t copy')); } break;
    case 'fd-shop-send': closeAll(); { const t = fdShTxt(); if (navigator.share) navigator.share({text: t}).catch(() => {}); else try { navigator.clipboard.writeText(t).then(() => toast(T('Liste copiée : colle-la dans ton message', 'List copied: paste it in your message'))); } catch (e) {} } break;
    case 'fd-fast-p': fdFast().p = +D.v; save(); render(); break;
    case 'fd-fast-go': fdFast().t0 = Date.now(); save(); render(); toast(T('Jeûne commencé', 'Fast started')); break;
    case 'fd-fast-end': { const F = fdFast(), e = Date.now(); F.log = [{s: F.t0, e}, ...(F.log || [])].slice(0, 60); const ms = e - F.t0; delete F.t0; save(); render(); toast(T(`Jeûne terminé : ${fdHm(ms)}`, `Fast ended: ${fdHm(ms)}`)); break; }
    default: return false;
  }
  return true;
}
function nutriCard(full) {
  const n = nutriPlan(), OBJ = {fat: T('perte de gras', 'fat loss'), muscle: T('prise de muscle', 'muscle gain'), force: T('force', 'strength'), fit: T('rester en forme', 'staying fit'), recomp: T('recomposition', 'recomposition')};
  if (n.miss) return `<div class="card nutri"><b>${T('Mon plan nutrition', 'My nutrition plan')}</b><p class="small muted" style="margin:6px 0 10px">${T(`Il manque ${n.miss.join(', ')} pour calculer tes calories et tes macros.`, `Missing ${n.miss.join(', ')} to work out your calories and macros.`)}</p><button class="btn sm" data-act="${n.miss.length === 1 && /poids|weight/.test(n.miss[0]) ? 'go" data-v="measures' : 'ob-edit'}">${T('Compléter', 'Complete')}</button></div>`;
  const bar = (v, c) => `<i style="flex:${v};background:${c}"></i>`, kp = n.prot * 4, kc = n.carb * 4, kf = n.fat * 9;
  return `<div class="card nutri"><div class="row between"><b>${T('Mon plan nutrition', 'My nutrition plan')}</b><span class="small muted">${OBJ[n.obj] || ''}${n.gp ? ` · ${fmtPace(n.gp.kgWk * (U() === 'kg' ? 1 : 2.20462), n.gp.dir)}` : ''}</span></div>
    ${n.chk && !S.settings.nckSeen ? `<div class="nchk"><b>${T('Bilan de la semaine', 'Weekly check-in')}</b><span class="small">${T(`Ton objectif passe de ${n.chk.from.toLocaleString(LOC())} à ${n.chk.to.toLocaleString(LOC())} kcal, d'après ton poids tendance${n.tdSrc === 'r' ? ' et ce que tu as mangé' : ''}.`, `Your target goes from ${n.chk.from.toLocaleString(LOC())} to ${n.chk.to.toLocaleString(LOC())} kcal, based on your trend weight${n.tdSrc === 'r' ? ' and what you ate' : ''}.`)}</span><button class="btn sm" data-act="nck-ok">OK</button></div>` : ''}
    <div class="nkcal"><b>${n.kcal.toLocaleString(LOC())}</b> <span class="muted">kcal / ${T('jour', 'day')}</span></div>${(() => { try { if (ojPause()) return `<div class="small muted" style="margin:-4px 0 8px">${T(`Semaine de maintien jusqu’au ${ojD(ojS().pz.b)} : tes calories sont à ta dépense, puis ton plan reprend.`, `Maintenance week until ${ojD(ojS().pz.b)}: your calories are at your expenditure, then your plan resumes.`)}</div>`; } catch (e) {} return ''; })() || (S.settings.kAdj && S.settings.kAdj.v ? `<div class="small muted" style="margin:-4px 0 8px">${(() => { try { return ojOn('poids') || ojOn('maint'); } catch (e) { return false; } })() ? T(`Ajusté de ${S.settings.kAdj.v > 0 ? '+' : ''}${S.settings.kAdj.v} kcal avec ton coach, à tes bilans de la semaine.`, `Adjusted by ${S.settings.kAdj.v > 0 ? '+' : ''}${S.settings.kAdj.v} kcal with your coach, at your weekly check-ins.`) : T(`Ajusté de ${S.settings.kAdj.v > 0 ? '+' : ''}${S.settings.kAdj.v} kcal d'après ton poids moyen des 2 dernières semaines.`, `Adjusted by ${S.settings.kAdj.v > 0 ? '+' : ''}${S.settings.kAdj.v} kcal from your average weight over the last 2 weeks.`)}</div>` : '')}
    <div class="nbar">${bar(kp, '#60a5fa')}${bar(kc, '#facc15')}${bar(kf, '#fb7185')}</div>
    <div class="nmac"><span><i style="background:#60a5fa"></i>${T('Protéines', 'Protein')}<b>${n.prot} g</b></span><span><i style="background:#facc15"></i>${T('Glucides', 'Carbs')}<b>${n.carb} g</b></span><span><i style="background:#fb7185"></i>${T('Lipides', 'Fat')}<b>${n.fat} g</b></span></div>
    ${nToday(n)}
    ${full ? `<p class="small muted" style="margin:10px 0 0">${T(`Ta dépense estimée : ${n.tdee.toLocaleString(LOC())} kcal par jour avec ${n.days} séance${n.days > 1 ? 's' : ''} par semaine. ${n.adj < 0 ? 'Un déficit d\'environ 20 % aide à perdre du gras en conservant le muscle, surtout avec assez de protéines.' : n.adj > 0 ? 'Un petit surplus suffit pour construire du muscle sans trop de gras.' : 'Tu manges autant que tu dépenses.'} Eau : environ ${dec1(n.water)} L par jour, plus pendant l'entraînement. Pèse-toi chaque semaine : si ton poids ne bouge pas comme prévu après 2 à 3 semaines, ajuste de 100 à 200 kcal.`, `Your estimated expenditure: ${n.tdee.toLocaleString(LOC())} kcal a day with ${n.days} workout${n.days > 1 ? 's' : ''} a week. ${n.adj < 0 ? 'A deficit of about 20% helps you lose fat while keeping muscle, especially with enough protein.' : n.adj > 0 ? 'A small surplus is enough to build muscle without much fat.' : 'You eat as much as you burn.'} Water: about ${dec1(n.water)} L a day, more when training. Weigh yourself weekly: if your weight doesn't move as planned after 2 to 3 weeks, adjust by 100 to 200 kcal.`)}</p>
      ${n.frag ? `<p class="small" style="margin:8px 0 0;color:var(--warm)">${nFragTxt()}</p>` : ''}
      <p class="small muted" style="margin:8px 0 0">${T('Ce sont des points de départ, pas un avis médical. En cas de grossesse, de maladie ou de trouble alimentaire, parles-en à un professionnel.', 'These are starting points, not medical advice. If you’re pregnant, ill or have an eating disorder, talk to a professional.')}</p>` : `<button class="linkbtn small" data-act="nutri-info" style="margin-top:8px">${T('Comment c\'est calculé', 'How it\'s calculated')}</button>`}</div>`;
}
