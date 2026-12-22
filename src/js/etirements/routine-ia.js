/* ----- Routine écrite par une IA (Markdown ou texte libre, même collée sur une seule ligne) ----- */
function stVol(v) {
  const t = norm(v), num = '(\\d+)(?:\\s*(?:a|-|–|to)\\s*(\\d+))?', o = {sides: /par cote|chaque cote|de chaque|per side|each side|par jambe|per leg|par bras|per arm/.test(t)};
  const ms = t.match(new RegExp(num + '\\s*(?:series?|sets?|tours?|rounds?)')), mr = t.match(new RegExp(num + '\\s*(?:repetitions?|reps?|fois|times)')), mm = t.match(/(\d+)\s*min/), mt = t.match(new RegExp(num + '\\s*(?:s|sec|secondes?|seconds?)\\b'));
  const sec = mm ? +mm[1] * 60 : mt ? +(mt[2] || mt[1]) : 0;
  if (mr && sec && new RegExp(num + '\\s*(?:repetitions?|reps?|fois|times)\\s+de\\s+\\d').test(t)) return {...o, k: 'hold', sets: Math.min(10, +mr[1]), sec};
  if (mr) return {...o, k: 'reps', sets: ms ? Math.min(10, +ms[1]) : 1, reps: mr[2] ? mr[1] + '-' + mr[2] : mr[1], hold: Math.min(60, sec)};
  if (sec) return {...o, k: 'hold', sets: ms ? Math.min(10, +ms[1]) : 1, sec: Math.min(600, sec)};
  return {...o, k: 'hold', sets: ms ? Math.min(10, +ms[1]) : 1, sec: 30};
}
function stParseAI(txt) {
  const t = String(txt || '').replace(/\r/g, '');
  const clean = x => String(x || '').replace(/\[([^\]]*)\]\((https?:[^)]*)\)/g, '$1').replace(/[*_`#>]+/g, ' ').replace(/\s+/g, ' ').replace(/^[\s:•·-]+|[\s•·-]+$/g, '').trim();
  const tm = t.match(/(?:^|\n)\s*#(?!#)\s*([^\n]+?)(?=\s*(?:\*\*|---|\n|#|$))/);
  const blocks = [...t.matchAll(/(?:#{2,4}\s*|(?:^|\n)\s*)(\d{1,2})\s*[.)]\s+([\s\S]*?)(?=#{2,4}\s*\d{1,2}\s*[.)]|#{2,4}\s*[^\d\s#]|(?:\n)\s*\d{1,2}\s*[.)]\s+\S|\n\s*-{3,}\s*\n\s*#|$)/g)];
  const field = (b, re) => { const m = b.match(new RegExp('(?:\\*\\*)?\\s*(?:' + re + ')[^:\\n*]{0,20}:\\s*(?:\\*\\*)?\\s*([\\s\\S]*?)(?=\\s[*-]\\s+\\*\\*|\\n\\s*[*-]\\s|\\*\\*\\s*[A-ZÀ-Ü][^:*]{1,25}:\\s*\\*\\*|$)', 'i')); return m ? m[1] : ''; };
  const items = blocks.map(m => {
    const b = m[2].replace(/\s*-{3,}\s*$/, ''), name = clean(b.split(/\s\*\s|\*\*|\n/)[0]).slice(0, 80);
    if (!name || name.length < 2) return null;
    const vol = field(b, 'Volume|Dosage|Séries|Series|Durée|Duration|Reps|Répétitions'), how = field(b, 'Consignes|Instructions|Exécution|Execution|Comment|How');
    /* 12.103.0 : « Image : » (photo ou GIF de l'exercice) et « Vidéo : » séparés ; sinon la 1re adresse d'image et la 1re vidéo */
    const urls = [...b.matchAll(/https?:\/\/[^\s)\]"'<>]+/g)].map(x => x[0]), imgF = field(b, 'Image|Photo|GIF|Illustration');
    const img = imgOk((imgF.match(/https?:\/\/[^\s)\]"'<>]+/) || [''])[0]) || urls.map(imgOk).find(Boolean) || ''; /* 12.107.0 : liens qui ne sont pas des images ignorés */
    const vidF = field(b, 'Vidéo|Video|Vidéos|Videos'), inImg = u => imgF.includes(u); /* 12.107.0 : la vidéo vient de sa ligne ; une adresse de la ligne Image n'est jamais prise pour la vidéo */
    const url = [(vidF.match(/https?:\/\/[^\s)\]"'<>]+/) || [''])[0]].find(u => u && ytOk(u)) || urls.find(u => !inImg(u) && u.replace(/^http:/, 'https:') !== img && ytOk(u)) || '';
    const v = stVol(vol || b), en = clean(field(b, 'Nom anglais|English name|Anglais|English|Name')).replace(/https?:\S+/g, '').trim().slice(0, 60), L = libFind(en); /* 12.109.0 : nom anglais standard → image de la bibliothèque */
    return {n: [name, name], ...v, ...(clean(how) ? {note: clean(how).slice(0, 400)} : {}), ...(url ? {yt: url.replace(/^http:/, 'https:')} : {}), ...(img ? {img} : {}), ...(en ? {en} : {}), ...(L ? {lib: L.name} : {})};
  }).filter(Boolean).slice(0, 30);
  return items.length ? {id: 's' + uid(), n: [clean(tm ? tm[1] : '').slice(0, 60) || T('Ma routine de mobilité', 'My mobility routine'), ''], items} : null;
}
/* 12.105.0 : « Compléter avec l'IA » : pour une routine déjà là, l'IA cherche une image (GIF de préférence) et une vidéo explicative par exercice ;
   on colle sa réponse et les exercices gardent tout le reste (nom, durée, consignes). Associés par numéro, sinon par nom. */
let stFillId = '';
/* 12.107.0 : l'appli Gemini enlève les liens cliquables quand on copie sa réponse, et donne souvent des pages de recherche au lieu d'images :
   on exige donc des adresses écrites en entier, en texte brut, et l'adresse directe du fichier image (sinon « aucune »). */
const AI_LINK_FR = `\n\nRÈGLES POUR LES LIENS (très important, sinon mon appli ne peut pas les lire) :\n- Écris chaque adresse EN ENTIER, en texte brut, qui commence par https:// (jamais un lien cliquable, jamais juste un titre).\n- Image : l'adresse directe du FICHIER image (celle qu'on obtient avec « Copier l'adresse de l'image »), qui finit par .gif, .jpg, .png ou .webp, ou une image de upload.wikimedia.org. CHERCHE vraiment sur le web une image pour CHAQUE exercice (un GIF animé du mouvement de préférence, sinon une photo), par exemple sur un site d'exercices ou de fitness : je veux une image par exercice, ne réponds pas « aucune » sans avoir cherché. L'adresse doit venir de ta recherche et montrer CET exercice : ne la devine pas, ne la fabrique pas, et jamais giphy.com ni tenor.com. Jamais une page de recherche, une page YouTube ou une page web. Seulement si ta recherche ne donne vraiment rien, écris : aucune.\n- Vidéo : l'adresse d'une vraie vidéo YouTube précise (https://www.youtube.com/watch?v=…) qui explique l'exercice, pas une recherche.`;
const AI_LINK_EN = `\n\nLINK RULES (very important, otherwise my app can't read them):\n- Write each address IN FULL, as plain text, starting with https:// (never a clickable link, never just a title).\n- Picture: the direct address of the picture FILE (what you get with “Copy image address”), ending in .gif, .jpg, .png or .webp, or a picture from upload.wikimedia.org. Really SEARCH the web for a picture for EACH exercise (an animated GIF of the movement if possible, otherwise a photo), for example on an exercise or fitness site: I want one picture per exercise, don't answer “none” without searching. The address must come from your search and show THIS exercise: don't guess it, don't make it up, and never giphy.com or tenor.com. Never a search page, a YouTube page or a web page. Only if your search really finds nothing, write: none.\n- Video: the address of a real, specific YouTube video (https://www.youtube.com/watch?v=…) explaining the exercise, not a search.`;
function stFillPrompt(rt) {
  const L = rt.items.map((it, i) => `${i + 1}. ${stName(it)}`).join('\n');
  return T(`Voici les exercices de ma routine d'étirements « ${rt.n[0]} » :\n${L}\n\nPour CHAQUE exercice, cherche sur Internet une image (un GIF animé qui montre le mouvement, sinon une photo) et une courte vidéo YouTube qui explique l'exercice.${AI_LINK_FR}\n\nRéponds dans EXACTEMENT ce format, avec les mêmes numéros :\n### 1. Nom de l'exercice\n* **Nom anglais :** nom standard de l'exercice en anglais (ex. Pigeon Pose)\n* **Image :** https://…\n* **Vidéo :** https://www.youtube.com/watch?v=…`,
    `Here are the exercises of my stretching routine “${rt.n[1] || rt.n[0]}”:\n${L}\n\nFor EACH exercise, search the internet for a picture (an animated GIF showing the movement, otherwise a photo) and a short YouTube video explaining the exercise.${AI_LINK_EN}\n\nReply in EXACTLY this format, with the same numbers:\n### 1. Exercise name\n* **English name:** standard English name of the exercise (e.g. Pigeon Pose)\n* **Image:** https://…\n* **Video:** https://www.youtube.com/watch?v=…`);
}
function stFillOpen(id) {
  const rt = (S.stretches || []).find(x => x.id === id); if (!rt) return;
  gemDlg({title: T('Compléter avec le coach', 'Complete with the coach'), hint: T('Le coach cherche une image et une vidéo pour chaque exercice. Tes exercices gardent leur nom, leur durée et leurs consignes.', 'The coach looks for a picture and a video for each exercise. Your exercises keep their name, duration and instructions.'), ext: true, web: true, needWeb: true, prompt: () => stFillPrompt(rt),
    done: t => { stFillOpenOld(id); const a = $('#stfillta'); if (a) { a.value = t; stFillApply(); } }, fallback: () => stFillOpenOld(id)});
}
function stFillOpenOld(id) {
  const rt = (S.stretches || []).find(x => x.id === id); if (!rt) return; stFillId = id;
  modal(`${shHead(T('Compléter avec le coach', 'Complete with the coach'))}<div class="sbd"><p class="muted small" style="margin-top:0">${T('1. Copie la demande et colle-la dans Gemini (ou une autre IA qui peut chercher sur le web). 2. Copie sa réponse au complet et colle-la ici. Tes exercices gardent leur nom, leur durée et leurs consignes : on ajoute seulement les images et les vidéos.', '1. Copy the request and paste it into Gemini (or another AI that can search the web). 2. Copy its whole answer and paste it here. Your exercises keep their name, length and instructions: only pictures and videos are added.')}</p>
    <button class="btn block" data-act="st-fill-copy">${ic('copy', 16)} ${T('Copier la demande', 'Copy the request')}</button>
    <label>${T('Réponse de l’IA', 'AI answer')}</label><textarea id="stfillta" rows="8" placeholder="${T('Colle la réponse ici', 'Paste the answer here')}"></textarea></div>
    <div class="sft"><button class="btn primary block" data-act="st-fill-go">${T('Ajouter les images et les vidéos', 'Add the pictures and videos')}</button></div>`, {fs: true, id: 'stfill'});
}
function stFillApply() {
  const rt = (S.stretches || []).find(x => x.id === stFillId), txt = ($('#stfillta') || {}).value || ''; if (!rt) return;
  const r = stParseAI(/^\s*#(?!#)/m.test(txt) ? txt : '# x\n' + txt); if (!r || !r.items.length) { toast(T('Aucun exercice reconnu dans la réponse', 'No exercise recognized in the answer')); return; }
  const nums = [...txt.matchAll(/(?:^|\n)\s*(?:#{2,4}\s*)?(\d{1,2})\s*[.)]\s+/g)].map(m => +m[1]);
  let ni = 0, nv = 0; const news = [];
  r.items.forEach((x, k) => {
    let it = nums.length === r.items.length ? rt.items[nums[k] - 1] : null;
    if (!it) it = rt.items.find(y => norm(stName(y)) === norm(x.n[0])) || rt.items[k];
    if (!it) return;
    if (x.img && imgOk(x.img)) { news.push([it, imgOk(x.img)]); ni++; } else if (it.img && !imgOk(it.img)) delete it.img; /* 12.121.2 : une nouvelle image ne remplace l'ancienne qu'après vérification */
    if (x.en) it.en = x.en;
    if (x.lib && !it.lib) { it.lib = x.lib; if (!x.img) ni++; }
    if (x.yt) { it.yt = x.yt; delete it.ts; nv++; }
  });
  rt.vchk = 0; rt.wgk = 1; save(); closeAll(); render();
  toast(T(`${ni} image${ni > 1 ? 's' : ''} et ${nv} vidéo${nv > 1 ? 's' : ''} reçue${ni + nv > 1 ? 's' : ''} : vérification…`, `${ni} picture${ni > 1 ? 's' : ''} and ${nv} video${nv > 1 ? 's' : ''} received: checking…`));
  (async () => { let bad = 0, ok = 0;
    if (navigator.onLine) await Promise.all(news.map(async ([it, u]) => { if (await imgCheck(u)) { it.img = u; ok++; } else bad++; })); else news.forEach(([it, u]) => { it.img = u; ok++; });
    await imgFix(rt.items); save(); await stWgFill(rt); const miss = rt.items.filter(it => !stItImg(it)).length; try { render(); } catch (e) {}
    if (bad || miss) toast((bad ? T(`${bad} image${bad > 1 ? 's' : ''} sur ${news.length} inventée${bad > 1 ? 's' : ''} par l’IA, non ajoutée${bad > 1 ? 's' : ''}. `, `${bad} of ${news.length} picture${bad > 1 ? 's' : ''} made up by the AI, not added. `) : '') + (miss ? T(`${miss} exercice${miss > 1 ? 's' : ''} sans image. `, `${miss} exercise${miss > 1 ? 's' : ''} without a picture. `) : '') + T('Essaie avec l’application Gemini (copier-coller).', 'Try with the Gemini app (copy-paste).') + gemWebNote());
    else if (ok) toast(T(`${ok} image${ok > 1 ? 's' : ''} vérifiée${ok > 1 ? 's' : ''} et ajoutée${ok > 1 ? 's' : ''}`, `${ok} picture${ok > 1 ? 's' : ''} checked and added`) + gemWebNote()); })();
  vidFix(rt.items, 'yt', it => stName(it) + T(' étirement', ' stretch')).then(n => { if (n) { save(); render(); } });
}
/* 12.92 : un plan de plusieurs jours (« # Séance A », « ## Jour 2 », « **Séance B** »…) devient une routine par séance au lieu d'une seule */
function stParseAIAll(txt) {
  const t = String(txt || '').replace(/\r/g, ''), L = t.split('\n'), cuts = [];
  const head = l => /^\s*#{1,2}(?!#)\s*(?!\d{1,2}\s*[.)])\S/.test(l) || /^\s*(?:\*\*|__)?\s*(?:s[ée]ance|jour|day|session|workout|routine)\s*[\wÀ-ÿ]{0,3}\s*[:\-–—]/i.test(l);
  L.forEach((l, i) => { if (head(l)) cuts.push(i); });
  const out = [];
  if (cuts.length > 1) cuts.forEach((c, k) => {
    let part = L.slice(c, k + 1 < cuts.length ? cuts[k + 1] : L.length).join('\n');
    if (!/^\s*#(?!#)/.test(part)) part = '# ' + part.replace(/^\s*(?:#{1,2}|\*\*|__)\s*/, '').replace(/^([^\n]*?)(?:\*\*|__)/, '$1');
    const r = stParseAI(part); if (r) out.push(r);
  });
  if (out.length > 1) return out.slice(0, 14);
  const one = stParseAI(t); return one ? [one] : [];
}
/* 12.92 : vérifie qu'une vidéo YouTube existe (sa miniature : 120 px de large = vidéo introuvable) ; sinon on la remplace par une recherche YouTube */
const ytThumb = u => { const id = ytId(u); return id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : ''; };
const ytSearch = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
function ytCheck(u) {
  const src = ytThumb(u); if (!src) return Promise.resolve(true);
  return new Promise(res => { const im = new Image(); let done = false; const end = v => { if (!done) { done = true; res(v); } };
    im.onload = () => end(im.naturalWidth > 121); im.onerror = () => end(false); setTimeout(() => end(true), 8000); im.src = src; });
}
async function vidFix(items, key, q) {
  let n = 0; await Promise.all(items.map(async it => { const u = it[key]; if (!u || !ytId(u)) return; if (!(await ytCheck(u))) { it[key] = ytSearch(q(it)); if ('ts' in it) delete it.ts; if ('vt' in it) delete it.vt; n++; } }));
  return n;
}
/* 12.142.0 : matériel pour les étirements, réglé une fois (S.settings.stEq : 'mat' tapis seulement, 'home' tapis + objets de maison, 'band' tapis + élastique ; rien = tout) ; toutes les demandes d'étirement à l'IA le respectent */
const ST_EQ = () => [['mat', T('Tapis seulement', 'Mat only')], ['home', T('Tapis + maison', 'Mat + home items')], ['band', T('Tapis + élastique', 'Mat + band')], ['', T('Tout', 'Anything')]];
function stEqTxt() {
  const k = S.settings.stEq || '';
  return k === 'mat' ? T(' Je fais TOUT sur un tapis, sans aucun équipement : pas de banc, de chaise, de mur, de table, d’élastique, de serviette ni de rouleau. Chaque exercice se fait au sol ou debout, sans appui.', ' I do EVERYTHING on a mat, with no equipment at all: no bench, chair, wall, table, band, towel or roller. Every exercise is done on the floor or standing, with no support.')
    : k === 'home' ? T(' Je fais tout sur un tapis ; au besoin seulement un mur, une chaise ou une serviette. Pas de banc, d’élastique ni de rouleau.', ' I do everything on a mat; if needed only a wall, a chair or a towel. No bench, band or roller.')
    : k === 'band' ? T(' Je fais tout sur un tapis avec, au besoin, une bande élastique. Rien d’autre : pas de banc, de chaise, de mur ni de rouleau.', ' I do everything on a mat with, if needed, a resistance band. Nothing else: no bench, chair, wall or roller.') : '';
}
const stEqChips = act => `<div class="small muted" style="margin:0 0 4px">${T('Mon matériel pour les étirements', 'My stretching equipment')}</div><div class="chips" style="flex-wrap:wrap;margin-bottom:8px">${ST_EQ().map(([k, l]) => `<button class="chip${(S.settings.stEq || '') === k ? ' on' : ''}" data-act="${act}" data-k="${k}">${l}</button>`).join('')}</div>`;
/* « Adapter à mon matériel » : l'IA remplace seulement les exercices qui demandent autre chose ; on montre les changements, on confirme */
let stEqA = null;
const ST_EQ_SCH = {type: 'object', properties: {changements: {type: 'array', items: {type: 'object', properties: {numero: {type: 'integer'}, nouveau_nom: {type: 'string'}, consignes: {type: 'string'}, nom_anglais: {type: 'string'}}, required: ['numero', 'nouveau_nom', 'consignes']}}}, required: ['changements']};
function stEqOpen(id) {
  const rt = (S.stretches || []).find(x => x.id === id); if (!rt) return; stEqA = {id, busy: false, ch: null, err: ''};
  modal(`${shHead(T('Adapter à mon matériel', 'Fit to my equipment'))}<div class="sbd" id="steqb"></div>`, {fs: true, id: 'steqsheet'}); stEqDraw();
}
function stEqDraw() {
  const b = $('#steqb'), A = stEqA; if (!b || !A) return; const rt = (S.stretches || []).find(x => x.id === A.id); if (!rt) return;
  if (A.ch) { b.innerHTML = A.ch.length ? `<p class="small muted" style="margin:0 0 8px">${T('Seuls ces exercices changent ; les autres se font déjà avec ton matériel. Durées et séries gardées.', 'Only these exercises change; the others already fit your equipment. Durations and sets kept.')}</p>
      ${A.ch.map((c, i) => `<label class="row" style="gap:8px;align-items:flex-start;margin:8px 0"><input type="checkbox" data-steqi="${i}" checked style="width:18px;height:18px;flex:none;margin-top:2px"><span><span class="small muted">${esc(stName(rt.items[c.i]))} →</span><br><b>${esc(c.n)}</b><br><span class="small">${esc(c.how)}</span></span></label>`).join('')}
      <button class="btn primary block" data-act="st-eq-ok" style="margin-top:8px">${ic('check', 15)} ${T('Appliquer', 'Apply')}</button>`
    : `<p>${T('Toute ta routine se fait déjà avec ton matériel. Rien à changer.', 'Your whole routine already fits your equipment. Nothing to change.')}</p><button class="btn block" data-act="close">OK</button>`; try { iconize(b); } catch (e) {} return; }
  b.innerHTML = `${stEqChips('st-eq-k')}<p class="small muted" style="margin:0 0 10px">${T(`« ${esc(rt.n[0])} » : ${rt.items.length} exercice(s). Le coach cherche ceux qui demandent autre chose (banc, chaise, mur…) et propose une variante qui travaille la même zone.`, `“${esc(rt.n[1] || rt.n[0])}”: ${rt.items.length} exercise(s). The coach finds the ones that need something else (bench, chair, wall…) and suggests a variation for the same area.`)}</p>
    ${A.err ? `<p class="small" style="color:#f97316">${esc(A.err)}</p>` : ''}
    <button class="btn primary block" data-act="st-eq-go" ${A.busy || !S.settings.stEq ? 'disabled' : ''}>${ic('sparkles', 15)} ${A.busy ? T('Le coach regarde ta routine…', 'The coach is checking your routine…') : !S.settings.stEq ? T('Avec « Tout », rien à adapter : choisis ce que tu as', 'With “Anything” there’s nothing to adapt: pick what you have') : T('Trouver les exercices à adapter', 'Find the exercises to adapt')}</button>`;
  try { iconize(b); } catch (e) {}
}
async function stEqGo() {
  const A = stEqA; if (!A || A.busy) return; const rt = (S.stretches || []).find(x => x.id === A.id); if (!rt) return; if (!gemHas()) { gemSetup(() => stEqDraw()); return; }
  A.busy = true; A.err = ''; stEqDraw();
  const L = rt.items.map((it, i) => `${i + 1}. ${stName(it)}${it.note ? ' : ' + String(it.note).slice(0, 160) : ''}`).join('\n');
  try { const j = fdJ(await gemAsk(T(`Voici ma routine d'étirements :\n${L}\n\nMon matériel :${stEqTxt()}\nPour CHAQUE exercice qui demande autre chose que ce matériel (banc, chaise, mur, élastique, rouleau…), propose une variante faisable avec mon matériel, qui étire la même zone, avec des consignes courtes. N'inclus pas les exercices qui sont déjà faisables. Réponds en JSON.${stHurtTxt()}`, `Here is my stretching routine:\n${L}\n\nMy equipment:${stEqTxt()}\nFor EACH exercise that needs anything else (bench, chair, wall, band, roller…), suggest a variation doable with my equipment, stretching the same area, with short instructions. Don't include exercises that are already doable. Answer in JSON.${stHurtTxt()}`), {schema: ST_EQ_SCH}));
    if (stEqA !== A) return; if (!j) throw gemErr('empty');
    A.ch = (j.changements || []).map(c => ({i: (+c.numero || 0) - 1, n: String(c.nouveau_nom || '').slice(0, 80), how: String(c.consignes || '').slice(0, 400), en: String(c.nom_anglais || '').slice(0, 60)})).filter(c => c.n && rt.items[c.i]); }
  catch (e) { if (stEqA !== A) return; A.err = e && e.code ? gemMsg(e) : T('Réessaie dans un moment.', 'Try again in a moment.'); }
  A.busy = false; stEqDraw();
}
function stEqOk() {
  const A = stEqA; if (!A || !A.ch) return; const rt = (S.stretches || []).find(x => x.id === A.id); if (!rt) return;
  const on = new Set([...document.querySelectorAll('input[data-steqi]')].filter(x => x.checked).map(x => +x.dataset.steqi)); let n = 0;
  A.ch.forEach((c, k) => { if (!on.has(k)) return; const it = rt.items[c.i]; if (!it) return; it.n = [c.n, c.n]; it.note = c.how; ['img', 'yt', 'wg', 'lib', 'en', 'ts'].forEach(x => delete it[x]); if (c.en) { it.en = c.en; const Lb = libFind(c.en); if (Lb) it.lib = Lb.name; } n++; });
  save(); closeAll(); render(); toast(T(`${n} exercice(s) adapté(s) à ton matériel`, `${n} exercise(s) fitted to your equipment`));
  rt.wgk = 1; imgFix(rt.items).then(bad => { if (bad) save(); return stWgFill(rt); }).then(() => { try { render(); } catch (e) {} }).catch(() => {});
  vidFix(rt.items, 'yt', it => stName(it) + T(' étirement', ' stretch')).then(k => { if (k) { save(); try { render(); } catch (e) {} } }).catch(() => {});
}
function stHurtTxt() {
  if (!hurtOn()) return ''; const H = hurtMap();
  const parts = HURT_Z.filter(([z]) => +H[z] > 0).map(([z, n]) => `${T(n[0], n[1]).toLowerCase()} (${T(HURT_LV[+H[z]][0], HURT_LV[+H[z]][1]).toLowerCase()})`), note = String(S.settings.hurtNote || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  return T(` J'ai des douleurs à respecter : ${parts.join(', ')}.${note ? ' Précisions : ' + note + '.' : ''} Choisis des exercices doux et sûrs pour ces zones (mobilité, rééducation), rien qui fait mal.`, ` I have pain to respect: ${parts.join(', ')}.${note ? ' Details: ' + note + '.' : ''} Choose gentle, safe exercises for these areas (mobility, rehab), nothing painful.`);
}
function stAiPrompt() {
  return T(`Crée-moi une routine d'étirements et de mobilité.${stEqTxt()}${stHurtTxt()} Réponds dans EXACTEMENT ce format pour que mon appli Runelift l'importe :\n# Nom de la routine\n### 1. Nom de l'exercice\n* **Volume :** 2 séries de 10 répétitions • 5 sec de maintien (ou : 30 sec par côté)\n* **Consignes :** comment le faire, en 1 à 3 phrases\n* **Nom anglais :** nom standard de l'exercice en anglais (ex. Pigeon Pose, Standing Calf Stretch)\n* **Image :** https://… (GIF animé du mouvement, sinon une photo)\n* **Vidéo :** https://www.youtube.com/watch?v=… (courte vidéo qui explique l'exercice)\n\nCherche sur Internet une vraie image et une vraie vidéo explicative pour CHAQUE exercice.${AI_LINK_FR}\n\n Si tu fais un plan de plusieurs jours ou de plusieurs séances, fais une section par séance, chacune avec son propre titre « # Séance A : … », « # Séance B : … », pour que chaque séance devienne sa propre routine. Ne mets que des liens YouTube de vidéos qui existent vraiment (ne les invente pas) ; si tu n'es pas sûr d'un lien, mets plutôt un lien de recherche YouTube (https://www.youtube.com/results?search_query=nom+de+l'exercice). Utilise des noms d'exercices courants.\n\nMa demande (objectif, durée, nombre de jours…) : `,
    `Create a stretching and mobility routine for me.${stEqTxt()}${stHurtTxt()} Reply in EXACTLY this format so my Runelift app can import it:\n# Routine name\n### 1. Exercise name\n* **Volume:** 2 sets of 10 reps • 5 sec hold (or: 30 sec per side)\n* **Instructions:** how to do it, in 1 to 3 sentences\n* **English name:** standard English name of the exercise (e.g. Pigeon Pose, Standing Calf Stretch)\n* **Image:** https://… (animated GIF of the movement, otherwise a photo)\n* **Video:** https://www.youtube.com/watch?v=… (short video explaining the exercise)\n\nSearch the internet for a real picture and a real explanatory video for EACH exercise.${AI_LINK_EN}\n\n If you make a plan over several days or sessions, make one section per session, each with its own heading “# Session A: …”, “# Session B: …”, so each session becomes its own routine. Only give YouTube links to videos that really exist (don't make them up); if you're not sure about a link, give a YouTube search link instead (https://www.youtube.com/results?search_query=exercise+name). Use common exercise names.\n\nMy request (goal, duration, days…): `);
}
function openStAi() {
  gemDlg({title: T('Routine d’étirement par le coach', 'Stretch routine by the coach'), extra: T('ex. 15 minutes pour le bas du dos et les hanches (facultatif)', 'e.g. 15 minutes for the lower back and hips (optional)'), ext: true, hint0: T('L’application Gemini cherche de vraies vidéos et images pour chaque exercice.', 'The Gemini app finds real videos and pictures for each exercise.'), hint: stEqChips('st-eq-k') + T('L’application Gemini cherche de vraies vidéos et images pour chaque exercice.', 'The Gemini app finds real videos and pictures for each exercise.'), web: true, prompt: x => gemX(stAiPrompt(), x),
    done: t => { openStAiOld(); const a = $('#staita'); if (a) { a.value = t; stAiPv(); } }, fallback: openStAiOld});
}
function openStAiOld() {
  modal(`<div class="row between"><h2>${T('Routine faite par une IA', 'Routine made by an AI')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="small muted" style="margin:0 0 8px">1. ${T('Copie la demande et colle-la dans ChatGPT, Gemini ou Claude (tes douleurs sont incluses).', 'Copy the request and paste it into ChatGPT, Gemini or Claude (your pain areas are included).')}</p>
    <button class="btn block" data-act="st-ai-copy">${T('Copier la demande', 'Copy the request')}</button>
    <p class="small muted" style="margin:14px 0 8px">2. ${T('Colle sa réponse ici, au complet. N\'importe quelle routine écrite par une IA marche aussi.', 'Paste its whole answer here. Any routine written by an AI works too.')}</p>
    <textarea id="staita" class="short" style="min-height:140px"></textarea><div id="staipv" class="small muted" style="margin-top:6px"></div>
    <div class="row" style="margin-top:10px"><button class="btn" data-act="st-ai-clip">${T('Coller', 'Paste')}</button><button class="btn primary" style="flex:1" data-act="st-ai-ok">${T('Ajouter', 'Add')}</button></div>`);
  $('#staita').addEventListener('input', stAiPv);
}
function stAiPv() { const rs = stParseAIAll(($('#staita') || {}).value), b = $('#staipv'); if (b) b.innerHTML = rs.map(r => `<b style="color:var(--accent)">${esc(r.n[0])}</b> · ${r.items.length} ${T('exercices', 'exercises')} : ${r.items.map(x => esc(x.n[0])).join(', ')}`).join('<br>'); }
function stAiAdd(txt, stay) {
  const rs = stParseAIAll(txt); if (!rs.length) { toast(T('Aucun exercice reconnu', 'No exercise recognized')); return false; }
  S.stretches = S.stretches || []; rs.forEach(r => { r.n[1] = r.n[0]; S.stretches.push(r); }); save(); if (!stay) { closeAll(); setRoot('stretch'); } render(); /* 12.144.0 : depuis le Coach, on reste dans la discussion */
  const n = rs.reduce((t, r) => t + r.items.length, 0);
  toast(rs.length > 1 ? T(`${rs.length} routines ajoutées (une par séance) : ${n} exercices`, `${rs.length} routines added (one per session): ${n} exercises`) : T(`Routine « ${rs[0].n[0]} » ajoutée : ${n} exercices`, `Routine “${rs[0].n[0]}” added: ${n} exercises`));
  rs.forEach(r => { r.wgk = 1; imgFix(r.items).then(bad => { if (bad) save(); return stWgFill(r); }).then(() => { try { render(); } catch (e) {} }); }); /* 12.109.0, images vérifiées en 12.121.1 */
  Promise.all(rs.map(r => vidFix(r.items, 'yt', it => stName(it) + T(' étirement', ' stretch')))).then(ns => { const k = ns.reduce((a, b) => a + b, 0); if (k) { save(); if (typeof render === 'function') render(); toast(T(`${k} lien${k > 1 ? 's' : ''} vidéo introuvable${k > 1 ? 's' : ''} remplacé${k > 1 ? 's' : ''} par une recherche YouTube`, `${k} missing video link${k > 1 ? 's' : ''} replaced with a YouTube search`)); } });
  return true;
}
