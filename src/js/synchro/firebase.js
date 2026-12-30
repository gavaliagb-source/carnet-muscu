/* ===================== Sauvegarde automatique Firebase (sans fenêtre Google) ===================== */
const CB = () => (S.cb = S.cb || {});
const cbOn = () => !!(S.cb && S.cb.on);
let cbBusy = false, cbT = null, cbPullT = 0, cbDeferred = false, cbConflictLater = '';
let CB_CHUNK = 700000; /* let : les tests le réduisent */
const cbRevision = m => m?.n ? (m.h || m.t || '') : '';
function cbParts(body) {
  const bytes = new TextEncoder(), parts = [];
  for (let start = 0; start < body.length;) {
    let end = Math.min(body.length, start + CB_CHUNK);
    while (bytes.encode(body.slice(start, end)).length > CB_CHUNK)
      end = start + Math.floor((end - start) / 2);
    if (end < body.length && body.charCodeAt(end) >= 0xdc00 && body.charCodeAt(end) <= 0xdfff) end--;
    parts.push(body.slice(start, end));
    start = end;
  }
  return parts;
}
const CB_DEVICE_SETTINGS = ['restCompanion', 'hc', 'hcLast', 'hcType', 'hcW', 'hcxAuto', 'hcxOff', 'hcNut', 'push', 'notif', 'notifStart', 'iosHintOff', 'lab', 'seenVer', 'newsDay'];
const CB_DEVICE_FIELDS = ['pushTopics', 'use', 'useId', 'useQ', 'hcX', 'hcx', 'hcNs', 'hcNsDay', 'notifInit', 'appMessages', 'ntfV'];
const CB_CHAT_FIELDS = ['gcm', 'gcr', 'gcmOk', 'gcrOk'];
function accountSnapshot(state = S) {
  const {active, cb, cloud, gd, syncWorkout, ...data} = state;
  const settings = {...data.settings};
  CB_DEVICE_SETTINGS.forEach(k => delete settings[k]);
  [...CB_DEVICE_FIELDS, ...CB_CHAT_FIELDS].forEach(k => delete data[k]);
  if (data.guild?.mem) {
    data.guild = {...data.guild, mem: data.guild.mem.map(({cm, cr, ...member}) => member)};
  }
  if (data.side) data.side = Object.fromEntries(sideSettings(state));
  return {...data, syncVersion: 1, settings, active: null, ...(active || syncWorkout ? {syncWorkout: active || syncWorkout} : {})};
}
/* Audit du 2026-12-25 (B1, P1) : la sauvegarde renvoyait tout le carnet à chaque changement. Maintenant seuls les morceaux qui ont changé partent (cbSum).
   Pour que ça serve, le texte commence par ce qui ne bouge presque jamais (séances passées, journal alimentaire…) et finit par ce qui change souvent
   (réglages, compteurs, séance en cours) : un changement ne touche alors que les derniers morceaux. L'ordre des clés ne change rien pour qui relit. */
const CB_FIRST = ['history', 'food', 'body', 'stretchLog', 'medLog', 'custom', 'routines', 'timers', 'stretches', 'exNotes', 'links', 'photos'];
const CB_LAST = ['settings', 'notifs', 'syncStretch', 'syncInterval', 'syncChrono', 'syncWorkout'];
function accountBody() {
  const a = accountSnapshot(), o = {};
  CB_FIRST.forEach(k => { if (k in a) o[k] = a[k]; });
  Object.keys(a).forEach(k => { if (!CB_FIRST.includes(k) && !CB_LAST.includes(k)) o[k] = a[k]; });
  CB_LAST.forEach(k => { if (k in a) o[k] = a[k]; });
  return JSON.stringify(o);
}
/* Carnet identique à ce qui a été envoyé ? c.hash peut dater d'une version d'avant (ancien ordre du texte) : tant qu'aucun envoi n'a eu lieu depuis (c.ps absent), on compare aussi l'ancien ordre. */
function cbClean(c, body) { if (!c.hash) return false; return strHash(body || accountBody()) === c.hash || (!c.ps && strHash(JSON.stringify(accountSnapshot())) === c.hash); }
/* Empreinte d'un morceau : sa longueur et deux hachages différents (un seul hachage de 32 bits finirait par confondre deux morceaux) */
function cbSum(p) { let a = 5381, b = 52711; for (let i = 0; i < p.length; i++) { const ch = p.charCodeAt(i); a = ((a << 5) + a + ch) | 0; b = (Math.imul(b, 33) ^ ch) | 0; } return p.length + ':' + a + ':' + b; }
let CB_TX_MAX = 13; /* let (tests) ; une transaction Firestore porte 10 Mio au plus : 13 morceaux de 700 Ko */
let cbSentAt = 0; /* dernier envoi réussi (espacement pendant une séance) */
const cbBaseKey = uid => 'account-base:' + uid;
const dataObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
function sameData(a, b) {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-7;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => sameData(v, b[i]));
  if (!dataObject(a) || !dataObject(b)) return false;
  const ak = Object.keys(a), bk = Object.keys(b);
  return ak.length === bk.length && ak.every(k => Object.hasOwn(b, k) && sameData(a[k], b[k]));
}
const CB_LIST_KEYS = {
  history: x => x.id, routines: x => x.id, timers: x => x.id, stretches: x => x.id,
  body: x => x.id || x.d, photos: x => x.id, chests: x => x.id,
  stretchLog: x => x.id || x.date, medLog: x => x.id || x.date, custom: x => x.k || norm(x.name), coachMem: x => x.id, coachSw: x => x.id, coachFu: x => x.id,
  xpb: x => x.k + '|' + x.id, folders: x => x, hDel: x => x, 'settings.fr.list': x => x.c,
  'settings.fr.hide': x => x, 'settings.fr.re': x => x.to + '|' + x.s, powWeeks: x => x, notifs: x => x.key || x.id, medG: x => x,
  'suivi.ci': x => x.w, 'suivi.h': x => x.id /* suivi d'objectif : bilans par semaine, objectifs passés */
};
const CB_BALANCES = /^(?:forceN|inv\.[^.]+|pots\.[^.]+|comp\.own\.[^.]+\.h|mats\.[^.]+|gfam\.(?:fd|at)\.[^.]+|familiars\.list\.[^.]+\.xp)$/;
const CB_HIGHEST = /^(?:chn|village\.[^.]+|inv\.weapons\.[^.]+\.lv|food\.w\.[^.]+|food\.wm\.[^.]+)$/; /* Runelift 2.0 : un niveau de bâtiment ou d'arme ne redescend jamais */
/* 12.111.0 : journal alimentaire fusionné aliment par aliment (jours, Mes aliments, repas enregistrés) : rien ne se perd entre deux appareils */
function cbListKey(path) { if (Object.hasOwn(CB_LIST_KEYS, path)) return CB_LIST_KEYS[path]; if (/^food\.ph\.[^.]+\.[^.]+$/.test(path)) return x => x; return /^food\.(?:log\.[^.]+|plan\.[^.]+|mine|meals|rec|shop)$/.test(path) ? x => x.id : null; }
function mergeSnapshotValue(base, here, there, path = '') {
  if (sameData(here, base)) return there;
  if (sameData(there, base) || sameData(here, there)) return here;
  if (here === undefined || there === undefined) return base === undefined ? here ?? there : undefined;
  if (typeof here === 'number' && typeof there === 'number' && typeof base === 'number' && CB_BALANCES.test(path))
    return Math.max(0, here + there - base);
  if (typeof here === 'number' && typeof there === 'number' && CB_HIGHEST.test(path)) return Math.max(here, there);
  if (path === 'xpbOld') return xpOldMerge(here, there); /* 12.128.0 */
  if (path === 'syncStretch' || path === 'syncInterval' || path === 'syncChrono') {
    if (!here || !there) { const live = here || there; return base?.t0 === live?.t0 ? null : live; }
    return (+there.updatedAt || 0) > (+here.updatedAt || 0) ? there : here;
  }
  if (dataObject(here) && dataObject(there)) {
    if (path === 'syncWorkout' && here.syncId !== there.syncId) return here;
    if (path === 'attr' && (here.pp !== there.pp || here.cls !== there.cls)) {
      if ((+there.pp || 0) !== (+here.pp || 0)) return (+there.pp || 0) > (+here.pp || 0) ? there : here;
      if ((+there.updatedAt || 0) !== (+here.updatedAt || 0)) return (+there.updatedAt || 0) > (+here.updatedAt || 0) ? there : here;
    }
    return Object.fromEntries([...new Set([...Object.keys(here), ...Object.keys(there)])].flatMap(k => {
      const value = mergeSnapshotValue(base?.[k], here[k], there[k], path ? path + '.' + k : k);
      return value === undefined ? [] : [[k, value]];
    }));
  }
  if (!Array.isArray(here) || !Array.isArray(there)) return here;
  const key = cbListKey(path);
  if (key && [...here, ...there].every(v => v != null && key(v) != null)) {
    const index = rows => new Map((Array.isArray(rows) ? rows : []).map(v => [key(v), v]));
    const a = index(base), b = index(here), c = index(there);
    return [...new Set([...b.keys(), ...c.keys()])].flatMap(id => {
      const l = b.get(id), r = c.get(id);
      if (path === 'history' && l && r && (+l.editedAt || 0) !== (+r.editedAt || 0))
        return [(+l.editedAt || 0) > (+r.editedAt || 0) ? l : r];
      return [mergeSnapshotValue(a.get(id), l, r, path + '.*')].filter(v => v !== undefined);
    });
  }
  const aligned = Array.isArray(base) && here.length === base.length && there.length === base.length;
  if (aligned && (path === 'schedule' || path.startsWith('syncWorkout.'))) {
    if (path.endsWith('.exercises') && here.some((e, i) => e.name !== base[i].name || there[i].name !== base[i].name)) return here;
    return here.map((v, i) => mergeSnapshotValue(base[i], v, there[i], path + '.*'));
  }
  return here;
}
/* Conflit de synchro : la même donnée a changé sur cet appareil ET dans le cloud depuis la dernière synchro commune.
   Avant, l'appareil qui synchronisait gagnait sans rien dire, même avec une version plus vieille. Maintenant on demande.
   Ces chemins se règlent seuls sans perte : soldes additionnés, séances (la plus récente modification gagne),
   séance ou minuteur en cours, données que l'appli génère toute seule (quêtes du jour, semaine vue). */
const CB_AUTO = /^(?:gold|fshop(?:\..*)?|gpas(?:\..*)?|aiq(?:\..*)?|suivi(?:\..*)?|coachProg(?:\..*)?|coachDl|coachDlNo|coachDayNo|coachAdX|formLog(?:\..*)?|coachMem(?:\..*)?|coachSw(?:\..*)?|coachFu(?:\..*)?|coachDay(?:\..*)?|coachTmp(?:\..*)?|gk(?:\..*)?|act(?:\..*)?|v2(?:\..*)?|xpb(?:\..*)?|xpbOld(?:\..*)?|familiars\.active|hDel|syncWorkout(?:\..*)?|syncStretch|syncInterval|syncChrono|syncVersion|settings\.wkSeen|notifs(?:\..*)?|notifSeen(?:\..*)?|(?:qPick|qPickR|dgR)\.[^.]+)$/;
function conflictPaths(base, here, there, path = '', out = [], item = '') {
  if (out.length >= 40 || sameData(here, base) || sameData(there, base) || sameData(here, there)) return out;
  if (CB_AUTO.test(path) || CB_BALANCES.test(path) || CB_HIGHEST.test(path)) return out;
  if (path === 'attr' && dataObject(here) && dataObject(there) &&
      ((+here.pp || 0) !== (+there.pp || 0) || (+here.updatedAt || 0) !== (+there.updatedAt || 0))) return out;
  if (dataObject(here) && dataObject(there)) {
    for (const k of new Set([...Object.keys(here), ...Object.keys(there)]))
      conflictPaths(dataObject(base) ? base[k] : undefined, here[k], there[k], path ? path + '.' + k : k, out, item);
    return out;
  }
  const key = cbListKey(path);
  if (key && Array.isArray(here) && Array.isArray(there) && [...here, ...there].every(v => v != null && key(v) != null)) {
    const index = rows => new Map((Array.isArray(rows) ? rows : []).filter(v => v != null && key(v) != null).map(v => [key(v), v]));
    const a = index(base), b = index(here), c = index(there);
    for (const id of new Set([...b.keys(), ...c.keys()])) {
      const l = b.get(id), r = c.get(id);
      if (path === 'history' && l && r && (+l.editedAt || 0) !== (+r.editedAt || 0)) continue;
      const row = l || r, name = dataObject(row) ? row.name || row.routineName || row.n || '' : '';
      conflictPaths(a.get(id), l, r, path + '.*', out, item || String(name));
    }
    return out;
  }
  if (path === 'schedule' && Array.isArray(base) && Array.isArray(here) && Array.isArray(there) &&
      here.length === base.length && there.length === base.length) {
    here.forEach((v, i) => conflictPaths(base[i], v, there[i], path + '.*', out, item));
    return out;
  }
  out.push({path, item});
  return out;
}
/* Mêmes unités que la fusion, pour ne pas voir un faux conflit sur chaque charge quand un appareil est en kg. */
function accountConflicts(base, here, there) {
  const unit = (base ? mergeSnapshotValue(base.settings?.unit, here.settings?.unit, there.settings?.unit) : here.settings?.unit) || 'lb', dist = (base ? mergeSnapshotValue(base.settings?.dist, here.settings?.dist, there.settings?.dist) : here.settings?.dist) || 'km';
  const [b, h, t] = [base, here, there].map(v => { if (!v) return v; const copy = clone(v); scaleState(copy, unit, dist); return copy; });
  return conflictPaths(b || undefined, h, t);
}
function reconcileAccount(base, here, there) {
  if (!base) {
    const copy = clone(here);
    const unit = copy.settings.unit || 'lb', dist = copy.settings.dist || 'km';
    const incoming = clone(there);
    scaleState(incoming, unit, dist);
    mergeData(copy, incoming);
    return mergeSnapshotValue(undefined, copy, incoming);
  }
  const unit = mergeSnapshotValue(base.settings.unit, here.settings.unit, there.settings.unit) || 'lb', dist = mergeSnapshotValue(base.settings.dist, here.settings.dist, there.settings.dist) || 'km';
  const versions = [base, here, there].map(v => { const copy = clone(v); scaleState(copy, unit, dist); return copy; });
  const result = mergeSnapshotValue(...versions);
  const dead = new Set(result.hDel || []);
  result.history = (result.history || []).filter(h => !dead.has(h.id)).sort((a, b) => new Date(a.date) - new Date(b.date));
  if (typeof base.gold === 'number' && typeof here.gold === 'number' && typeof there.gold === 'number') {
    /* Une récompense identique peut avoir été encaissée hors ligne sur les deux appareils. */
    const old = base.gk || {}, local = here.gk || {}, remote = there.gk || {};
    if (!sameData(here.gold, there.gold) || !sameData(local, remote)) {
      const duplicate = Object.keys(local).reduce((sum, k) =>
        sum + (!Object.hasOwn(old, k) && Object.hasOwn(remote, k) ? Math.max(0, Math.min(+local[k] || 0, +remote[k] || 0)) : 0), 0);
      /* Médaille payée par les deux appareils (12.285.0) : une seule fois. */
      const paid = x => Array.isArray(x.medG) ? x.medG : [], twice = paid(here).filter(k => paid(there).includes(k) && !paid(base).includes(k)).length;
      /* 12.288.0 : même gain daté (défi gagné, podium, parrainage : giveGold) reçu par les deux appareils : gardé une fois dans xpb, donc payé une fois */
      const gains = x => new Map((Array.isArray(x.xpb) ? x.xpb : []).filter(e => e && +e.g > 0).map(e => [e.k + '|' + e.id, +e.g])), gb = gains(base), gt = gains(there);
      const same = [...gains(here)].reduce((sum, [k, g]) => sum + (!gb.has(k) && gt.has(k) ? Math.min(g, gt.get(k)) : 0), 0);
      result.gold = Math.max(0, here.gold + there.gold - base.gold - duplicate - same - (twice ? twice * GOLD2.med : 0));
    }
  }
  return result;
}
function applyAccount(data) {
  const previous = S.active, {syncWorkout, ...next} = clone(data);
  const stretchChanged = !sameData(S.syncStretch, next.syncStretch);
  const reactionsChanged = !sameData(S.settings.fr?.re || [], next.settings.fr?.re || []);
  if (next.guild && next.guild.id === S.guild?.id) {
    const cached = new Map((S.guild.mem || []).map(m => [m.uid, m]));
    next.guild.mem = (next.guild.mem || []).map(m => {
      const old = cached.get(m.uid);
      return old ? {...m, cm: old.cm, cr: old.cr} : m;
    });
  }
  const active = syncWorkout && !(next.history || []).some(h => h.id === syncWorkout.syncId) &&
    !(next.hDel || []).includes(syncWorkout.syncId) ? syncWorkout : null;
  CB_DEVICE_SETTINGS.forEach(k => { if (Object.hasOwn(S.settings, k)) next.settings[k] = S.settings[k]; });
  CB_DEVICE_FIELDS.forEach(k => { if (Object.hasOwn(S, k)) next[k] = S[k]; });
  S = migrate({...next, active, cb: S.cb, cloud: S.cloud, gd: S.gd});
  PC = {}; prcMemo = null; bwMemo.clear(); autoMemo.clear();
  if (reactionsChanged && frOn()) frQueue(true);
  if (S.syncChrono) chr = clone(S.syncChrono);
  if (!sameData(previous?.setStopwatch, active?.setStopwatch)) sw = active?.setStopwatch || null;
  if (stretchChanged && stp) {
    stopStretch(false);
    if (cur().v === 'stplay') {
      if (S.syncStretch) stRestore(S.syncStretch);
      else setRoot('stretch');
    }
  }
  if (previous && !active) {
    sw = null; clStop(); stopTimer();
    if (['workout', 'clive'].includes(cur().v)) setRoot('train');
  } else if (!sameData(previous?.restState, active?.restState)) {
    if (active?.restState?.e > Date.now() + 500) restResume();
    else stopTimer();
  }
}
async function cbReadData(base, meta, out) {
  const parts = await Promise.all(Array.from({length: meta.n}, (_, i) =>
    base.collection('b').doc(String(i)).get({source: 'server'})));
  const body = parts.map(d => d.exists ? d.data().d : '').join('');
  if (parts.some(d => !d.exists) || (meta.h && strHash(body) !== meta.h)) throw new Error('backup-changed');
  if (out) out.ps = parts.map(d => cbSum(String(d.data().d || ''))); /* les morceaux du serveur à cette révision : le prochain envoi ne renverra que ceux qui diffèrent */
  return JSON.parse(body);
}
/* Pendant une séance, chaque série cochée change le carnet : un envoi toutes les 5 minutes suffit (tout est déjà enregistré dans le téléphone),
   plus un à la fin de la séance. Sauf si un autre de tes appareils est ouvert : là, l'envoi part tout de suite (direct.js). */
const CB_WORKOUT_GAP = 300000;
const cbSlow = () => !!S.active && !cbFast() && Date.now() - cbSentAt < CB_WORKOUT_GAP;
function cbQueue(delay) {
  if (!cbOn()) return;
  if (delay == null) delay = cbFast() ? 1200 : S.active ? Math.max(8000, CB_WORKOUT_GAP - (Date.now() - cbSentAt)) : 8000;
  clearTimeout(cbT);
  cbT = setTimeout(() => cbPush(false), delay);
}
function cbResumeDeferred() {
  if (!cbDeferred || modals.length) return;
  cbDeferred = false;
  setTimeout(() => cbAutoPull(), 0);
}
document.addEventListener('focusout', event => {
  if (!event.relatedTarget?.matches?.('input,textarea,select,[contenteditable="true"]')) cbResumeDeferred();
});
async function cbSyncBackup(force, pullOnly) {
  if (!cbOn() || cbBusy || !navigator.onLine) return false;
  if (!pullOnly && typeof hconsOk === 'function' && !hconsOk()) { hconsAsk(!force); return false; } /* données de santé : rien ne part sans accord (consentement-sante.js) */
  const c = CB();
  if (!force && !pullOnly && cbClean(c)) return false;
  cbBusy = true;
  let merged = false;
  try {
    const u = await fbSignIn(false);
    if (fbNetP) await fbNetP; /* connexion Firestore en train d'être rouverte au retour dans l'appli */
    if (!u || !cbOn() || CB() !== c) return false;
    const linked = S.settings.fr?.fbPtr;
    if ((c.uid && c.uid !== u.uid) || (linked?.startsWith('fb:') && linked.slice(3) !== u.uid)) {
      c.err = T('Reconnecte-toi avec le compte Google lié à ce carnet.', 'Sign back in with the Google account linked to this log.');
      return false;
    }
    c.uid = u.uid;
    const db = fbDb(), base = db.collection('private').doc(u.uid);
    const snap = await base.get({source: 'server'}), meta = snap.exists ? snap.data() : null;
    const revision = cbRevision(meta);
    cbPullT = Date.now();
    if (revision && revision !== c.hash && revision !== c.rh) {
      const got = {}, remote = await cbReadData(base, meta, got);
      const checkpoint = await phGet(cbBaseKey(u.uid)).catch(() => null);
      if (!cbOn() || CB() !== c) return false;
      const mine = JSON.parse(accountBody()), theirs = accountSnapshot(remote);
      /* Le repère (dernière version commune) doit être celui que CE carnet connaît (c.br). Il peut être plus récent : appli ouverte dans deux onglets,
         ou fermée par le téléphone juste avant d'enregistrer. S'en servir ferait passer notre vieux carnet pour une modification, et effacerait les séances de l'autre. */
      const known = checkpoint && (c.br ? [c.br] : [c.rh, c.hash]).includes(checkpoint.revision), clean = cbClean(c, JSON.stringify(mine));
      const baseData = known ? checkpoint.data : clean ? mine : undefined; /* rien changé ici depuis le dernier envoi : ce carnet est lui-même le repère */
      if (!remote.syncVersion && baseData) {
        for (const key of ['syncWorkout', 'syncStretch', 'syncInterval', 'syncChrono']) {
          if (!Object.hasOwn(remote, key) && baseData[key]) theirs[key] = baseData[key];
        }
      }
      if (mine.syncWorkout && theirs.syncWorkout && mine.syncWorkout.syncId !== theirs.syncWorkout.syncId &&
          !theirs.history?.some(h => h.id === mine.syncWorkout.syncId)) {
        c.err = T('Une autre séance est en cours sur ton compte. Termine ou abandonne cette séance pour synchroniser.', 'Another workout is in progress on your account. Finish or discard this workout to sync.');
        return false;
      }
      if (modals.length || document.activeElement?.matches('input,textarea,select,[contenteditable="true"]')) {
        cbDeferred = true;
        return false;
      }
      const dirty = !cbClean(c, JSON.stringify(mine));
      /* Appareil neuf (jamais synchronisé, aucune séance) : le cloud passe devant ses réglages par défaut. */
      const fresh = !c.hash && !c.rh && !(mine.history || []).length;
      const pick = c.pick?.rev === revision ? c.pick.keep : '';
      if (dirty && !fresh && !pick) {
        const clash = accountConflicts(baseData || null, mine, theirs);
        if (clash.length) {
          if (c.conflict?.rev !== revision) notice(T('Conflit de synchronisation : choisis la version à garder dans Réglages, Sauvegarde.', 'Sync conflict: choose which version to keep in Settings, Backup.'));
          c.conflict = {rev: revision, cloud: meta.t || '', local: +c.lt || 0, items: clash.slice(0, 12)};
          c.err = '';
          if (cbConflictLater !== revision) setTimeout(cbConflictAsk, 0);
          return false;
        }
      }
      delete c.conflict; delete c.pick;
      const cloudFirst = pick === 'there' || (!baseData && (!dirty || fresh));
      const next = cloudFirst ? reconcileAccount(baseData || null, theirs, mine) : reconcileAccount(baseData || null, mine, theirs);
      /* 12.15.6 : le cloud ne contient souvent que ce que cet appareil a lui-même envoyé (repère perdu à la fermeture).
         Pas de message dans ce cas, seulement quand une donnée change vraiment ici. */
      const changed = !sameData(mine, JSON.parse(JSON.stringify(next)));
      applyAccount(next);
      await phPut(cbBaseKey(u.uid), {revision, data: theirs}).catch(() => {});
      c.rh = revision; c.br = revision; c.ps = got.ps ? {r: revision, s: got.ps} : null; c.multi = Date.now(); /* ce compte sert sur un autre appareil : synchro en direct (direct.js) */
      c.last = meta.t || new Date().toISOString();
      c.err = '';
      if (sameData(accountSnapshot(), theirs)) c.hash = strHash(accountBody());
      merged = true;
      RC = {}; DV++; PC = {}; saveLocal(true); applyTheme(); render();
      if (S.guild) gldSync(false); /* au plus une fois par minute : avec la synchro en direct, une fusion arrive à chaque série */
      if (changed && cbLiveToast()) toast(T('Synchronisé depuis ton autre appareil', 'Synced from your other device'));
    }
    if (meta?.phs?.length) cpPull(false, meta.phs);
    if (!cbOn() || CB() !== c) return false;
    const body = accountBody(), hash = strHash(body);
    if ((pullOnly && !merged) || (!force && hash === c.hash)) return merged;
    const parts = cbParts(body), sums = parts.map(cbSum);
    /* Empreintes des morceaux tels qu'ils sont sur le serveur à cette révision : notre dernier envoi, ou notre dernière lecture. Inconnues : tout part. */
    let prev = c.ps && c.ps.r === revision && Array.isArray(c.ps.s) ? c.ps.s : [];
    if (!prev.length && revision && parts.length > CB_TX_MAX) { try { const got = {}; await cbReadData(base, meta, got); prev = got.ps || []; } catch (e) {} } /* gros carnet : on regarde d'abord ce que le serveur a déjà */
    const todo = parts.map((p, i) => i).filter(i => sums[i] !== prev[i]);
    if (todo.length > CB_TX_MAX) throw new Error(T('Sauvegarde trop grosse pour un seul envoi. Exporte tes données (Réglages) et écris à runelift.app@gmail.com', 'Backup too large for one upload. Export your data (Settings) and write to runelift.app@gmail.com'));
    const saved = {n: parts.length, t: new Date().toISOString(), size: body.length, h: hash, sess: S.history.length, rout: S.routines.length, ...(cbMulti() ? cbLiveStamp() : {})};
    await db.runTransaction(async tx => {
      const latest = await tx.get(base);
      if (cbRevision(latest.exists ? latest.data() : null) !== revision) throw new Error('backup-changed');
      todo.forEach(i => tx.set(base.collection('b').doc(String(i)), {d: parts[i]}));
      tx.set(base, saved, {merge: true});
    });
    Object.assign(c, {hash, rh: hash, br: hash, ps: {r: hash, s: sums}, last: saved.t, err: ''}); cbSentAt = Date.now();
    saveLocal(true); /* tout de suite : l'envoi part souvent à la mise en veille, un délai de 400 ms n'était jamais écrit */
    await phPut(cbBaseKey(u.uid), {revision: hash, data: JSON.parse(body)}).catch(() => {});
    if (strHash(accountBody()) !== hash) cbQueue();
    return true;
  } catch (e) {
    if (e.message === 'backup-changed') {
      c.rh = '';
      if (force || merged || !cbClean(c)) cbQueue(8000);
      return false;
    }
    fbErr(e, 'sauvegarde');
    c.err = e.code === 'permission-denied' ? T('accès refusé (règles Firebase)', 'access denied (Firebase rules)') : (e.message || String(e));
    return false;
  } finally {
    cbBusy = false; saveLocal(true); try { cbLiveWatch(); } catch (e) {}
    if (onSet()) render();
  }
}
const cbPush = force => cbSyncBackup(force, false);
const cbAutoPull = () => cbSyncBackup(false, true);
/* Fenêtre de conflit : les deux dates, ce qui diffère, et le choix. Rien n'est écrit avant la réponse. */
const cbWhen = v => {
  const d = new Date(v);
  if (!v || isNaN(d)) return T('date inconnue', 'unknown date');
  try { return new Intl.DateTimeFormat(LOC(), {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'}).format(d); }
  catch (e) { return d.toLocaleString(); }
};
const CB_AREAS = {
  routines: ['Routines', 'Routines'], folders: ['Dossiers de routines', 'Routine folders'], history: ['Séances', 'Workouts'],
  settings: ['Réglages', 'Settings'], body: ['Mesures du corps', 'Body measurements'], photos: ['Photos de progrès', 'Progress photos'],
  custom: ['Exercices personnels', 'Custom exercises'], links: ['Exercices personnels', 'Custom exercises'], exYt: ['Vidéos d’exercice', 'Exercise videos'],
  exerciseMedia: ['Photos d’exercice', 'Exercise photos'], exNotes: ['Notes d’exercice', 'Exercise notes'],
  side: ['Charges par côté', 'Per-side weights'], incs: ['Paliers de charge', 'Weight steps'], timers: ['Minuteurs', 'Timers'],
  stretches: ['Étirements', 'Stretches'], stretchLog: ['Étirements', 'Stretches'], medLog: ['Méditation', 'Meditation'], schedule: ['Horaire de la semaine', 'Weekly schedule'],
  attr: ['Héros', 'Hero'], comp: ['Compagnon', 'Companion'], rogue: ['Donjon', 'Dungeon'], guild: ['Guilde', 'Guild']
};
function cbConflictList(items) {
  const seen = new Map();
  for (const {path, item} of items || []) {
    const top = String(path).split('.')[0], area = CB_AREAS[top] ? T(...CB_AREAS[top]) : T('Autres données', 'Other data');
    const L = seen.get(area) || new Set(); if (item) L.add(item); seen.set(area, L);
  }
  return [...seen].map(([area, names]) => `<li>${esc(area)}${names.size ? T(' : ', ': ') + [...names].slice(0, 3).map(esc).join(', ') : ''}</li>`).join('');
}
function cbConflictAsk() {
  const k = CB().conflict;
  if (!k || modals.length) return;
  const local = +k.local || 0, cloud = Date.parse(k.cloud) || 0;
  const newer = local && cloud ? (local > cloud ? 'here' : 'there') : '';
  const tag = side => newer === side ? ` <span class="chip" style="font-size:11px;padding:2px 8px;margin-left:6px;color:var(--accent);border-color:var(--accent)">${T('plus récent', 'newer')}</span>` : '';
  modal(`<h2>${T('Conflit de synchronisation', 'Sync conflict')}</h2>
    <p class="small" style="margin:6px 0 10px">${T('Les mêmes données ont changé sur cet appareil et dans le cloud. <b>Rien n’a été écrasé.</b> Choisis la version à garder.', 'The same data changed on this device and in the cloud. <b>Nothing was overwritten.</b> Choose which version to keep.')}</p>
    <div class="card cbcf" data-side="here"><b>${T('Cet appareil', 'This device')}</b>${tag('here')}<br><span class="small">${T('Modifié le ', 'Changed ')}${esc(cbWhen(local))}</span></div>
    <div class="card cbcf" data-side="there"><b>${T('Cloud (ton autre appareil)', 'Cloud (your other device)')}</b>${tag('there')}<br><span class="small">${T('Sauvegardé le ', 'Saved ')}${esc(cbWhen(k.cloud))}</span></div>
    <p class="small muted" style="margin:10px 0 4px">${T('Ce qui diffère :', 'What differs:')}</p><ul class="small" style="margin:0 0 10px;padding-left:20px">${cbConflictList(k.items)}</ul>
    <p class="small muted" style="margin:0 0 12px">${T('Tout ce qui n’a changé que d’un seul côté est gardé dans les deux cas.', 'Anything that changed on only one side is kept either way.')}</p>
    <button class="btn${newer !== 'there' ? ' primary' : ''} block" data-act="cb-keep" data-v="here">${T('Garder cet appareil', 'Keep this device')}</button>
    <button class="btn${newer === 'there' ? ' primary' : ''} block" data-act="cb-keep" data-v="there" style="margin-top:8px">${T('Garder le cloud', 'Keep the cloud')}</button>
    <button class="btn ghost block" data-act="cb-later" style="margin-top:8px">${T('Décider plus tard', 'Decide later')}</button>`,
  {onclose: () => { if (CB().conflict) cbConflictLater = CB().conflict.rev; }});
}
function cbConflictPick(keep) {
  const c = CB();
  if (!c.conflict) return Promise.resolve(false);
  c.pick = {rev: c.conflict.rev, keep: keep === 'there' ? 'there' : 'here'};
  cbConflictLater = '';
  return cbPush(true);
}
/* Préférences de charge : associer les anciennes clés FR/EN, garder le dernier choix explicite. */
function sideSettings(state) {
  const entries = new Map();
  for (const [key, value] of Object.entries(state.side || {})) {
    if (![true, false, 0, 1].includes(value?.on)) continue;
    const id = key.startsWith('lib:') ? canonicalExId(key.slice(4)) : null;
    const canonical = id ? 'lib:' + id : exerciseKey(key, state);
    const old = entries.get(canonical);
    const t = +value.updatedAt || 0, oldT = +old?.updatedAt || 0;
    if (!old || t > oldT || (t === oldT && key === canonical)) entries.set(canonical, value);
  }
  return entries;
}
function mergeAccountChoices(B, R, unit, incomingUnit) {
  const here = B.attr, other = R.attr;
  const prestige = (B.prestige || []).length, incomingPrestige = (R.prestige || []).length;
  if (incomingPrestige > prestige) B.prestige = clone(R.prestige);
  const hereClass = here?.v2 && PCL[here.cls], otherClass = other?.v2 && PCL[other.cls];
  const newerHero = (+other?.updatedAt || 0) > (+here?.updatedAt || 0);
  const evolved = hereClass && otherClass && here.cls.length === 1 && other.from === here.cls && other.cls.length === 2;
  if (other && (incomingPrestige > prestige || (incomingPrestige === prestige && otherClass &&
      (!hereClass || newerHero || (evolved && !here.updatedAt && !other.updatedAt))))) {
    const attr = B.attr = clone(other);
  }
  if (R.shopIntro || R.shopSeen) B.shopIntro = 1;
  if (R.shopSeen && (!B.shopSeen || R.shopSeen > B.shopSeen)) B.shopSeen = R.shopSeen;
  if (!R.side) return;
  const sides = sideSettings(B);
  for (const [key, incoming] of sideSettings(R)) {
    const local = sides.get(key);
    if (local && (+local.updatedAt || 0) >= (+incoming.updatedAt || 0)) continue;
    const value = {...incoming, on: !!incoming.on};
    if (unit !== incomingUnit) scaleAmount(value, 'bar', unit === 'kg' ? 1 / KG : KG);
    sides.set(key, value);
  }
  B.side = Object.fromEntries(sides);
}
/* Fusion entre appareils : séances, étirements, raid, XP bonus, quêtes et préférences. */
const hTomb = ids => { const T0 = S.hDel = S.hDel || []; ids.forEach(id => { if (id && !T0.includes(id)) T0.push(id); }); if (T0.length > 400) S.hDel = T0.slice(-400); };
function mergeData(B, R) {
  if (!R || typeof R !== 'object') return B;
  const del = new Set([...(B.hDel || []), ...(R.hDel || [])]); B.hDel = [...del].slice(-400);
  const uni = (a, b, key) => { const m = new Map(); (a || []).forEach(x => x && m.set(key(x), x)); (b || []).forEach(x => { if (x && !m.has(key(x))) m.set(key(x), x); }); return [...m.values()]; };
  const unit = B.settings?.unit || 'lb', incomingUnit = R.settings?.unit || 'lb';
  mergeAccountChoices(B, R, unit, incomingUnit);
  const byId = new Map((B.history || []).map(h => [h.id, h]));
  for (const h of R.history || []) {
    const local = byId.get(h.id);
    if (local && (+local.editedAt || 0) >= (+h.editedAt || 0)) continue;
    const incoming = unit !== incomingUnit ? clone(h) : h;
    if (incoming !== h) scaleWorkoutWeights(incoming, unit === 'kg' ? 1 / KG : KG);
    byId.set(h.id, incoming);
  }
  B.history = [...byId.values()].filter(x => !del.has(x.id)).sort((a, b) => new Date(a.date) - new Date(b.date));
  if (B === S) prcMemo = null;
  B.stretchLog = uni(B.stretchLog, R.stretchLog, x => x.id || x.date);
  B.medLog = uni(B.medLog, R.medLog, x => x.id || x.date);
  B.xpb = uni(B.xpb, R.xpb, x => x.k + '|' + x.id);
  { const o = xpOldMerge(B.xpbOld, R.xpbOld); if (o) B.xpbOld = o; } try { xpCompact(B); } catch (e) {} /* 12.128.0 : mois regroupés, sans recompter une entrée revenue */
  ['dgPick', 'qPick', 'qLog', 'qFail', 'qSafe', 'bossLog', 'raidLoot', 'raidChestLoot'].forEach(k => { const r = R[k]; if (!r || typeof r !== 'object' || Array.isArray(r)) return; const b = B[k] = B[k] && typeof B[k] === 'object' ? B[k] : {}; Object.keys(r).forEach(x => { if (!(x in b)) b[x] = r[x]; }); });
  raceMerge(B, R); /* 12.300.0 : courses devant la caméra */
  if (R.bossX && typeof R.bossX === 'object') { const X = B.bossX = B.bossX && typeof B.bossX === 'object' ? B.bossX : {}; Object.entries(R.bossX).forEach(([k, r]) => { if (!r || typeof r !== 'object') return; const b = X[k]; if (!b) { X[k] = r; return; } const o = r.s && (!b.s || r.s < b.s) ? r : b; X[k] = {...r, ...b, ...(o.hp ? {s: o.s, n: o.n, hp: o.hp} : {})}; }); } /* 12.294.0 : boss du mois, victoires et récompenses réunies ; le départ le plus tôt gagne */
  if (R.raidLoot && B.raidLoot) B.raidLoot.mvp = Math.max(+B.raidLoot.mvp || 0, +R.raidLoot.mvp || 0) || undefined;
  if (R.gfam && typeof R.gfam === 'object') { if (!B.gfam || !B.gfam.v) B.gfam = clone(R.gfam); else ['fd', 'at'].forEach(z => { const b = B.gfam[z] = B.gfam[z] || {}; Object.entries(R.gfam[z] || {}).forEach(([k, n]) => { b[k] = Math.max(+b[k] || 0, +n || 0); }); }); } /* nourriture de la Garde (nourriture.js) : le plus haut des deux */
  if (R.gpas) B.gpas = gpasMerge(B.gpas, R.gpas); /* passe de saison de la Garde (passe-garde.js) : points au plus haut, récompenses touchées réunies */
  B.powWeeks = [...new Set([...(B.powWeeks || []), ...(R.powWeeks || [])])].slice(-20);
  ['coachMem', 'coachSw', 'coachFu'].forEach(k => { const m = new Map(); [...(B[k] || []), ...(R[k] || [])].forEach(x => { if (!x || !x.id) return; const o = m.get(x.id); m.set(x.id, o ? {...o, ...(x.x ? {x: 1} : {}), ...(x.u && (!o.u || x.u < o.u) ? {u: x.u} : {})} : x); }); if (m.size) B[k] = [...m.values()]; }); /* 12.135.0 : mémoire du coach, un retrait gagne */
  if (R.aiq && R.aiq.d && (!B.aiq || R.aiq.d > B.aiq.d || (R.aiq.d === B.aiq.d && (+R.aiq.n || 0) > (+B.aiq.n || 0)))) B.aiq = {d: R.aiq.d, n: +R.aiq.n || 0}; /* 12.132.0 : demandes à l'IA partagée du jour, la plus haute gagne */
  const G = B.gRaid = B.gRaid || {}; Object.entries(R.gRaid || {}).forEach(([g, L]) => { G[g] = [...new Set([...(G[g] || []), ...(L || [])])]; });
  const St = B.story = B.story || {}; Object.entries(R.story || {}).forEach(([k, v]) => { if (!St[k] || (+v.ch || 0) > (+St[k].ch || 0)) St[k] = v; });
  if (R.lg && (!B.lg || R.lg.wk > B.lg.wk || (R.lg.wk === B.lg.wk && R.lg.gw === R.lg.wk && B.lg.gw !== B.lg.wk))) B.lg = R.lg;
  if (R.pow && (!B.pow || R.pow.wk > B.pow.wk || (R.pow.wk === B.pow.wk && ((R.pow.used && !B.pow.used) || (R.pow.second && !B.pow.second))))) B.pow = R.pow;
  return B;
}
async function cbMeta(uid) { const m = await fbDb().collection('private').doc(uid).get(); return m.exists && m.data().n ? m.data() : null; }
async function cbRestore(ask = true) {
  let u; try { u = await fbSignIn(true, cbRestore.popup); } catch (e) { if (e.message === 'needpopup') { modal(`<h2>☁️ ${T('Connexion', 'Sign in')}</h2><p>${T('Connecte-toi avec Google pour retrouver ta sauvegarde.', 'Sign in with Google to get your backup back.')}</p><button class="btn primary block" data-act="cb-popup-restore">${T('Se connecter avec Google', 'Sign in with Google')}</button>`); } else toast('⚠️ ' + e.message); return; }
  if (!u) return;
  try {
    const m = await cbMeta(u.uid); if (!m) { toast(T('Aucune sauvegarde dans le cloud', 'No cloud backup yet')); return; }
    const lt = S.cb?.lt ? cbWhen(S.cb.lt) : '';
    if (ask && !await askConfirm(T(`Remplacer les données de ce téléphone${lt ? ` (dernier changement : ${lt})` : ''} par la sauvegarde du cloud du ${cbWhen(m.t)} (${m.sess} séances)?`, `Replace this phone's data${lt ? ` (last change: ${lt})` : ''} with the cloud backup from ${cbWhen(m.t)} (${m.sess} workouts)?`))) return;
    const base = fbDb().collection('private').doc(u.uid), data = accountSnapshot(await cbReadData(base, m)), cb = CB();
    applyAccount(data); S.cb = cb; S.cb.on = true; S.cb.uid = u.uid; S.cb.hash = strHash(accountBody()); S.cb.rh = S.cb.br = cbRevision(m);
    await phPut(cbBaseKey(u.uid), {revision: cb.rh, data}).catch(() => {});
    saveLocal(); applyTheme(); setRoot('train'); closeAll(); render();
    setTimeout(() => cpPull().then(n => { if (!n && gdOn()) gdPullPhotos(); }), 400);
    toast(T(`✅ ${S.history.length} séances et ${S.routines.length} routines restaurées`, `✅ ${S.history.length} workouts and ${S.routines.length} routines restored`));
  } catch (e) { toast('⚠️ ' + (e.code === 'permission-denied' ? T('accès refusé (règles Firebase)', 'access denied') : e.message)); }
}
async function cbEnable() {
  let u; try { u = await fbSignIn(true, cbEnable.popup); } catch (e) { if (e.message === 'needpopup') { modal(`<h2>☁️ ${T('Dernière étape', 'Last step')}</h2><p>${T('Connecte-toi avec Google une seule fois. Ensuite, tout est sauvegardé automatiquement, sans fenêtre.', 'Sign in with Google once. After that, everything backs up automatically, with no window.')}</p><button class="btn primary block" data-act="cb-popup-on">${T('Se connecter avec Google', 'Sign in with Google')}</button>`); } else toast('⚠️ ' + e.message); return; }
  if (!u) return;
  if (typeof hconsAsk === 'function' && !(await hconsAsk(false))) return; /* accord pour les données de santé avant d'activer */
  CB().on = true; save();
  try { const m = await cbMeta(u.uid); if (m && m.sess > S.history.length && await askConfirm(T(`Une sauvegarde plus complète existe (${m.sess} séances, ${dateFr(m.t)}). La restaurer sur ce téléphone?`, `A more complete backup exists (${m.sess} workouts). Restore it on this phone?`))) { await cbRestore(false); return; } } catch (e) {}
  await cbPush(true); render(); toast(T('☁️ Sauvegarde automatique activée', '☁️ Automatic backup on'));
}
function cbCard() {
  const c = S.cb || {};
  if (!cbOn()) return `<div class="card" style="border-color:var(--accent)"><h3>☁️ ${T('Sauvegarde automatique', 'Automatic backup')}</h3>
    <p class="small" style="margin:6px 0">${T('Tout est sauvegardé automatiquement, en privé.', 'Everything backs up automatically and privately.')}${ib(T('Sauvegarde automatique', 'Automatic backup'), T('Tes séances, routines et réglages sont sauvegardés <b>automatiquement</b> après chaque changement, sans fenêtre Google. Sur un nouveau téléphone, connecte-toi et tout revient.', 'Your workouts, routines and settings back up <b>automatically</b> after each change, with no Google window. On a new phone, sign in and everything comes back.') + '<br><br>' + T(`Privé : toi seul peux lire ta sauvegarde. Tes photos aussi (jusqu'à ${PH_MAX}).`, `Private: only you can read your backup. Your photos too (up to ${PH_MAX}).`))}</p>
    <div class="grid2"><button class="btn primary sm" data-act="cb-on">${T('Activer', 'Turn on')}</button><button class="btn sm" data-act="cb-restore">⬇ ${T('Restaurer', 'Restore')}</button></div></div>`;
  return `<div class="card" style="border-color:var(--accent)"><h3>☁️ ${T('Sauvegarde automatique', 'Automatic backup')}</h3>
    ${c.conflict ? `<div class="card" style="border-color:var(--accent);margin:8px 0"><b>${T('Conflit de synchronisation', 'Sync conflict')}</b><p class="small" style="margin:4px 0 8px">${T('Synchro en pause : cet appareil et le cloud ont changé les mêmes données. Rien n’est écrasé tant que tu n’as pas choisi.', 'Sync paused: this device and the cloud changed the same data. Nothing is overwritten until you choose.')}</p><button class="btn primary sm block" data-act="cb-conflict">${T('Choisir la version à garder', 'Choose which version to keep')}</button></div>` : ''}
    <p class="small" style="margin:6px 0">${c.err ? '⚠️ ' + esc(c.err) + '<br>' : ''}${c.last ? '✅ ' + T('Sauvegardé ', 'Backed up ') + ago(c.last) : '⏳ ' + T('Pas encore sauvegardé', 'Not backed up yet')}<br>📸 ${(c.phUp || []).length} / ${PH_MAX} ${T('photos sauvegardées', 'photos backed up')}${c.phFull ? ' · ' + T('limite atteinte', 'limit reached') : ''}${c.phErr ? '<br>⚠️ ' + esc(c.phErr) : ''}</p>
    <div class="grid2"><button class="btn sm" data-act="cb-push">⬆ ${T('Sauvegarder maintenant', 'Back up now')}</button><button class="btn sm" data-act="cb-restore">⬇ ${T('Restaurer', 'Restore')}</button></div>
    ${typeof hconsOk === 'function' && hconsOk() ? `<button class="btn sm ghost block" data-act="hcons-off" style="margin-top:6px">${T('Retirer mon accord pour les données de santé', 'Withdraw consent for health data')}</button>` : ''}
    <button class="btn sm ghost block" data-act="cb-off" style="margin-top:8px">${T('Désactiver', 'Turn off')}</button></div>`;
}
