/* ---------- Commentaires ---------- */
function frComments(owner, sid) {
  const fr = FRS(), out = [];
  (fr.cm || []).forEach(x => { if (x.to === owner && x.s === sid) out.push({n: T('Toi', 'You'), t: x.t, d: x.d, r: x.r, me: 1, av: S.settings.avatar}); });
  fr.list.forEach(f => { if (isBlk(f.c)) return; const d = frData[f.c] && frData[f.c].d; (d && d.cm || []).forEach(x => { if (x.to === owner && x.s === sid) out.push({n: d.name, t: wMask(x.t, false), d: x.d, r: x.r, av: d.av, c: f.c}); }); });
  return out.sort((a, b) => (a.d || '').localeCompare(b.d || ''));
}
function frCmRow(f, s) {
  const owner = f.me ? FRS().file : f.c, cs = frComments(owner, s.id), sh = cs.slice(-2); if (!cs.length) return '';
  return `<div class="frcms tap" data-act="fr-cm" data-c="${owner}" data-s="${esc(s.id)}">${cs.length > 2 ? `<div class="muted small">${T(`Voir les ${cs.length} commentaires`, `See all ${cs.length} comments`)}</div>` : ''}${sh.map(c => `<div class="small"><b>${esc(c.n)}</b> ${c.r ? `<span class="muted">@${esc(c.r)}</span> ` : ''}${esc(c.t)}</div>`).join('')}</div>`;
}
const cmAv = c => c.av ? `<img class="frav sm" src="${esc(c.av)}" alt="">` : `<span class="frav sm">${esc((String(c.n).replace(/^@/, '') || '?')[0].toUpperCase())}</span>`;
function frCmOpen(owner, sid, reply) {
  const cs = frComments(owner, sid);
  modal(`${shHead(T('Commentaires', 'Comments'))}
    <div class="frcml">${cs.length ? cs.map(c => `<div class="frcmi">${cmAv(c)}<div style="flex:1;min-width:0"><div class="small"><b>${esc(c.n)}</b> <span class="muted">· ${c.d ? frAgo(c.d) : ''}</span></div><div>${c.r ? `<span class="muted">@${esc(c.r)}</span> ` : ''}${esc(c.t)}</div>
      <div class="frcma">${c.me ? `<button class="linkbtn small" data-act="fr-cm-del" data-c="${owner}" data-s="${esc(sid)}" data-d="${esc(c.d || '')}">${T('Supprimer', 'Delete')}</button>` : `<button class="linkbtn small" data-act="fr-cm-rep" data-c="${owner}" data-s="${esc(sid)}" data-n="${esc(c.n)}">${T('Répondre', 'Reply')}</button> <button class="linkbtn small muted" data-act="usr-rep" data-u="${esc(String(c.c || '').replace(/^fb:/, ''))}" data-n="${esc(c.n)}" data-x="comment" data-t="${esc(c.t)}">${T('Signaler', 'Report')}</button>`}</div></div></div>`).join('') : `<p class="muted small">${T('Pas encore de commentaire. Sois le premier!', 'No comments yet. Be the first!')}</p>`}</div>
    ${reply ? `<div class="small muted" style="margin-bottom:4px">${T('Réponse à', 'Replying to')} <b>${esc(reply)}</b> · <button class="linkbtn small" data-act="fr-cm" data-c="${owner}" data-s="${esc(sid)}">${T('Annuler', 'Cancel')}</button></div>` : ''}
    <div class="frcmin"><textarea id="cmin" maxlength="200" rows="1" placeholder="${reply ? T(`Répondre à ${esc(reply)}…`, `Reply to ${esc(reply)}…`) : T('Écris un commentaire…', 'Write a comment…')}" data-noic></textarea>
    <button class="btn primary" data-act="fr-cm-send" data-c="${owner}" data-s="${esc(sid)}" data-r="${esc(reply || '')}" aria-label="${T('Envoyer', 'Send')}">${ic('send', 18)}</button></div>`, {id: 'cmsheet'});
  setTimeout(() => { const t = $('#cmin'); if (t) t.focus(); const l = document.querySelector('.frcml'); if (l) l.scrollTop = l.scrollHeight; }, 80);
}
function frLikersOpen(owner, sid) {
  const r = frReacts(owner, sid), who = [...new Set(Object.values(r).flat())];
  modal(`<div class="row between"><h2 style="margin:0">${T('Encouragements', 'Cheers')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <div style="margin-top:10px">${who.map(n => `<div class="frcmi" style="align-items:center">${cmAv({n})}<b style="flex:1">${esc(n)}</b>${ic('flame', 16)}</div>`).join('')}</div>`);
}
function frCmReceived() {
  const fr = FRS(), out = []; if (!fr.file) return out;
  fr.list.forEach(f => { const d = frData[f.c] && frData[f.c].d; (d && d.cm || []).forEach(x => { if (x.to === fr.file) out.push({n: d.name, t: x.t, d: x.d}); }); });
  return out.sort((a, b) => (b.d || '').localeCompare(a.d || '')).slice(0, 4);
}
/* ---------- Ce que ma carte publie en plus ---------- */
function frSocial() {
  const fr = FRS(), now = new Date(), m = monKey(now), wk = calendarWeekKey(now), pw = calendarWeekKey(new Date(+new Date(wk + 'T12:00:00') - 3 * 864e5)), cp = {};
  chList().forEach(c => { if (+new Date(c.until) > Date.now() - 14 * 864e5) cp[c.id] = chMine(c); });
  const o = {cm: (fr.cm || []).slice(-100), ch: (fr.ch || []).filter(c => +new Date(c.until) > Date.now() - 14 * 864e5), ca: Object.fromEntries(Object.entries(fr.chOk || {}).filter(([, t]) => Date.now() - new Date(t) < 21 * 864e5)), cb: Object.fromEntries(Object.entries(fr.chB || {}).filter(([k]) => (fr.chOk || {})[k] && Date.now() - new Date(fr.chOk[k]) < 21 * 864e5)), cpf: chList().filter(c => c.st === 'on' && Date.now() >= +new Date(c.until) && Date.now() - +new Date(c.until) < 14 * 864e5).map(c => c.id), cn: (fr.chNo || []).slice(-30), cp, gg: Object.fromEntries(Object.entries(S.gage || {}).filter(([k]) => chList().some(c => c.id === k))), gv: Object.keys(S.gage || {}).filter(k => { const c = chList().find(x => x.id === k); return c && S.gage[k] === 1 && ggOf(c) && +(S.gageCam || {})[k] >= GG[ggOf(c)][1]; }), /* 12.209.0 : gages faits au complet devant la caméra */ rd: {wk, r: raDmg(wk), a: raPub(wk)}, rdp: {wk: pw, r: raDmg(pw)}};
  const A = S.active; if (A && !A.cl && !invisNow() && (A.exercises || []).length) o.lw = {st: A.start, n: String(A.routineName || '').slice(0, 80), ex: A.exercises.slice(0, 25).map(e => { const ws = (e.sets || []).filter(x => x.t !== 'W'), c = ws.some(x => x.u === 'c'); return {n: e.name, ns: Math.max(1, ws.length), r: c ? (+(ws[0] || {}).r || 0) : +((e.target && String(e.target.reps || '').split('-').pop()) || (ws[0] || {}).ph || (ws[0] || {}).r || 0) || 0, ...(c ? {k: 'c'} : rgOf(e.target) ? {rg: rgOf(e.target)} : {})}; })};
  if (GAME()) { o.sx = {m, xp: seasonXp(m)}; o.sxp = {m: prevMon(m), xp: seasonXp(prevMon(m))}; o.cw = Object.keys(S.seasonWon || {}).filter(k => S.seasonWon[k]); }
  return o;
}
function socialCheck() { try { raidTacRefund(); } catch (e) {} try { eggTick(); } catch (e) {} try { if (GAME()) medGold(); } catch (e) {} try { seasonCheck(); chCheck(); } catch (e) {} try { ggCheck(); ggSendPending(); ggScan(); betCheck(); chLeadCheck(); } catch (e) {} raNotif(); try { notifRestorePending(); notifScan(); } catch (e) {} }
