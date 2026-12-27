"""Teste l'appli téléphone sur un émulateur Android : lancement, site chargé, extensions natives, écrans, erreurs."""
import json, os, re, subprocess, sys, time, urllib.request
import websocket
def argtxt(a):
    if 'value' in a: return str(a['value'])
    pv = a.get('preview')
    if pv: return a.get('description', '') + ' {' + ', '.join(f"{q.get('name')}: {q.get('value')}" for q in pv.get('properties', [])) + '}'
    return a.get('description', '')

APK, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
LOG = open(os.path.join(OUT, 'journal.txt'), 'w')
PKG = 'app.runelift'
def log(*a): print(*a, flush=True); print(*a, file=LOG, flush=True)
def adb(*a, timeout=120):
    try: return subprocess.run(['adb'] + list(a), capture_output=True, timeout=timeout).stdout
    except Exception as e: log('adb error', a, e); return b''
def sh(c): return adb('shell', c).decode('utf-8', 'ignore')
n = [0]
def shot(name):
    n[0] += 1; open(os.path.join(OUT, f'{n[0]:02d}_{name}.png'), 'wb').write(adb('exec-out', 'screencap', '-p')); log('capture', name)

log('installation :', adb('install', '-r', '-g', APK, timeout=300).decode()[-200:].strip())
sh('logcat -c')
sh(f'am start -n {PKG}/.MainActivity')
time.sleep(30); shot('lancement')
# Les services Google de l'émulateur se mettent parfois à jour dans la première minute et ferment l'appli avec eux : on attend, puis on la rouvre
time.sleep(60); sh(f'am start -n {PKG}/.MainActivity'); time.sleep(15)

# Accès à la page de l'appli (WebView) par les outils de développement
ws = None
for k in range(20):
    pid = sh(f'pidof {PKG}').strip()
    if pid:
        adb('forward', 'tcp:9222', f'localabstract:webview_devtools_remote_{pid}')
        try:
            pages = json.load(urllib.request.urlopen('http://127.0.0.1:9222/json', timeout=5))
            pg = [p for p in pages if p.get('type') == 'page' and 'webSocketDebuggerUrl' in p]
            if pg: ws = websocket.create_connection(pg[0]['webSocketDebuggerUrl'], timeout=150, suppress_origin=True); log('page :', pg[0].get('url')); break
        except Exception as e: log('devtools', e)
    time.sleep(3)
errs = []
mid = [0]
def cdp(method, params=None):
    mid[0] += 1; ws.send(json.dumps({'id': mid[0], 'method': method, 'params': params or {}}))
    while True:
        m = json.loads(ws.recv())
        if m.get('method') == 'Runtime.exceptionThrown': errs.append(m['params']['exceptionDetails'].get('exception', {}).get('description', m['params']['exceptionDetails'].get('text', ''))[:300])
        if m.get('method') == 'Runtime.consoleAPICalled' and m['params'].get('type') in ('error', 'warning'): errs.append(m['params'].get('type') + ': ' + ' '.join(argtxt(a) for a in m['params'].get('args', []))[:400])
        if m.get('id') == mid[0]: return m
def ev(expr, wait=True):
    r = cdp('Runtime.evaluate', {'expression': expr, 'awaitPromise': wait, 'returnByValue': True})
    res = r.get('result', {})
    if 'exceptionDetails' in res: return 'ERREUR: ' + str(res['exceptionDetails'].get('exception', {}).get('description', ''))[:300]
    return res.get('result', {}).get('value')

if not ws:
    log('IMPOSSIBLE de joindre la page de l\'appli')
else:
  try:
      cdp('Runtime.enable'); cdp('Page.enable')
      cdp('Page.reload'); t0 = time.time()
      while time.time() - t0 < 20:  # messages de la console au démarrage
          try:
              ws.settimeout(2); m = json.loads(ws.recv())
              if m.get('method') == 'Runtime.exceptionThrown': errs.append('démarrage: ' + str(m['params']['exceptionDetails'].get('exception', {}).get('description', m['params']['exceptionDetails'].get('text', '')))[:300])
              if m.get('method') == 'Runtime.consoleAPICalled' and m['params'].get('type') in ('error', 'warning'): errs.append('démarrage ' + m['params'].get('type') + ': ' + ' '.join(argtxt(a) for a in m['params'].get('args', []))[:400])
          except Exception: pass
      ws.settimeout(150)
      log('erreurs au démarrage :', errs or 'aucune'); errs.clear()
      log('version :', ev('APP_VERSION'), '| natif :', ev('isNative()'), '| Health Connect :', ev('!!HC()'), '| montre :', ev('!!WR()'))
      log('extensions :', ev('Object.keys(Capacitor.Plugins).join(", ")'))
      log('Health Connect status :', ev('Capacitor.Plugins.RLHealth.status().then(r=>JSON.stringify(r)).catch(e=>"err "+e.message)'))
      # Pas du jour (27 déc. 2026) : le site demande la journée entière, de minuit à minuit, donc une fin dans l'avenir. Health Connect doit l'accepter
      # (réponse {"steps": 0} sur l'émulateur, qui n'a pas de pas) ; une réponse « err » voudrait dire que le site retombe sur « jusqu'à maintenant ».
      PAS = '(()=>{const a=new Date();a.setHours(0,0,0,0);const b=new Date(a);b.setDate(b.getDate()+1);const n=new Date();const L=(x,y)=>Capacitor.Plugins.RLHealth.readSteps({start:x.toISOString(),end:y.toISOString()}).then(r=>JSON.stringify(r)).catch(e=>"err "+e.message);return Promise.all([L(a,b),L(a,n),L(new Date(n.getTime()+36e5),new Date(n.getTime()+72e5))]).then(r=>"journée entière "+r[0]+" | jusqu\'à maintenant "+r[1]+" | heure à venir "+r[2])})()'
      log('Pas (Health Connect) :', ev(PAS))
      log('Montre status :', ev('Capacitor.Plugins.RLWear.status().then(r=>JSON.stringify(r)).catch(e=>"err "+e.message)'))
      # Dictée du journal (RLVoice) : le module répond (ok = le téléphone a une fenêtre de dictée ; l'émulateur peut ne pas en avoir). On n'ouvre pas la fenêtre : elle bloquerait la suite.
      log('Dictée (RLVoice) :', ev('Capacitor.Plugins.RLVoice.available().then(r=>JSON.stringify(r)).catch(e=>"err "+e.message)'), '(attendu : {"ok":true ou false,"ver":1})')
      # GPS du cardio écran éteint (service RLGps) : départ, positions de l'émulateur, écran éteint, relevé, arrêt
      log('GPS status :', ev('Capacitor.Plugins.RLGps.status().then(r=>JSON.stringify(r)).catch(e=>"err "+e.message)'))
      log('GPS départ :', ev('Capacitor.Plugins.RLGps.start({keep:false}).then(r=>JSON.stringify(r)).catch(e=>"err "+e.message)'))
      for i in range(5): adb('emu', 'geo', 'fix', str(-73.7 + i * 0.0003), '45.5'); time.sleep(2)
      sh('input keyevent 223'); time.sleep(2)
      for i in range(5, 10): adb('emu', 'geo', 'fix', str(-73.7 + i * 0.0003), '45.5'); time.sleep(2)
      sh('input keyevent 224'); sh('wm dismiss-keyguard'); time.sleep(3)
      log('GPS positions (10 envoyées, dont 5 écran éteint) :', ev('Capacitor.Plugins.RLGps.pull({from:0}).then(r=>JSON.stringify({n:r.n,on:r.on,debut:(r.pts||[]).slice(0,1),fin:(r.pts||[]).slice(-1)})).catch(e=>"err "+e.message)'))
      log('service GPS dans le système :', 'RLGpsService' in sh('dumpsys activity services app.runelift'))
      log('GPS arrêt :', ev('Capacitor.Plugins.RLGps.stop().then(r=>JSON.stringify(r)).catch(e=>"err "+e.message)'))
      # Accueil passé (pas de compte Google dans l'émulateur), puis tous les écrans
      ev("""(()=>{agLater=Date.now()+1e9; try{obClose()}catch(e){}; S.settings.onboarded=true; S.settings.name='Test'; S.settings.tour=Object.fromEntries(TOUR_LIST.map(x=>[x[0],1])); S.settings.tourPending=false;
        if(!S.routines.length){const sp=starterProgram('muscle',4,'int');S.routines=sp.rs;S.schedule=sp.sched;}
        save(); closeAll(); document.querySelectorAll('#ob,#tour,#authgate').forEach(x=>x.remove()); setRoot('train'); render(); return 'ok'})()""")
      time.sleep(2); shot('accueil')
      cdp('Debugger.enable')
      def where():  # l'appli ne répond plus : on met la page en pause pour voir où elle tourne
          mid[0] += 1; ws.send(json.dumps({'id': mid[0], 'method': 'Debugger.pause'})); t0 = time.time()
          while time.time() - t0 < 40:
              m = json.loads(ws.recv())
              if m.get('method') == 'Debugger.paused':
                  fr = m['params']['callFrames'][:14]
                  log('BLOQUÉE ICI :', ' <- '.join(f"{f['functionName'] or '(anonyme)'}:{f['location']['lineNumber'] + 1}" for f in fr)); return
      for v in ['train', 'stretch', 'cardio', 'timers', 'guild', 'profile', 'settings', 'stats', 'history', 'friends']:
          ws.settimeout(25)
          try: ev(f"(()=>{{closeAll();document.querySelectorAll('#tour,#authgate').forEach(x=>x.remove());stack=[{{v:'{v}'}}];render();window.scrollTo(0,0);return 1}})()")
          except websocket.WebSocketTimeoutException:
              log('écran', v, 'ne répond plus'); ws.settimeout(60); where(); raise
          ws.settimeout(150)
          time.sleep(1.5); shot('ecran_' + v)
      ev("(()=>{stack=[{v:'settings'}];secOpen.add('health');secOpen.add('watch');render();const e=document.querySelector('[data-sec=health]');if(e)e.scrollIntoView();return 1})()"); time.sleep(1.5); shot('reglages_sante')
      # Une séance : commencer, cocher une série, repos, terminer
      log('séance :', ev("(()=>{startWorkout(S.routines[0].id);const s=S.active.exercises[0].sets[0];s.r=s.r||8;return S.active.routineName})()"))
      time.sleep(2); shot('seance')
      ev("(()=>{const b=document.querySelector('[data-act=check]');if(b)b.click();return 1})()"); time.sleep(2); shot('serie_cochee')
      ev("(()=>{window.confirm=()=>true;S.active.exercises.forEach(e=>e.sets.forEach(s=>{s.done=true;if(s.r===''||s.r==null)s.r=s.ph||8;if(s.w===''||s.w==null)s.w=50}));fakeAct('finish',{});return S.history.length})()"); time.sleep(3); shot('fin_seance')
      log('séances dans l\'historique :', ev('S.history.length'))
      # Écran verrouillé : séance en cours puis repos avec « +30 s »
      def notif():
          d = sh('dumpsys notification --noredact'); i = d.find('pkg=app.runelift')
          return re.findall(r'android\.(?:title|text)=String \(([^)]*)\)', d[i:i + 6000]) if i >= 0 else []
      ev("(()=>{startWorkout(S.routines[0].id);return 1})()"); time.sleep(3)
      log('notification séance :', notif()[:2])
      ev("(()=>{startTimer(60);return 1})()"); time.sleep(3)
      log('notification repos :', notif()[:2], '| reste', ev('Math.round((timerEnd-Date.now())/1000)'), 's')
      sh('cmd statusbar expand-notifications'); time.sleep(2); shot('notification_repos')
      m = None
      for _ in range(3):
          x = sh('uiautomator dump /sdcard/n.xml >/dev/null 2>&1; cat /sdcard/n.xml')
          m = re.search(r'<node[^>]*(?:text|content-desc)="\+?30\s?s"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x, re.I)
          if m: break
          time.sleep(2)
      r0 = ev('Math.round((timerEnd-Date.now())/1000)')
      if m:
          a1, b1, a2, b2 = map(int, m.groups()); sh(f'input tap {(a1 + a2) // 2} {(b1 + b2) // 2}'); time.sleep(3)
          log('après « +30 s » (appui dans la notification) : reste', ev('Math.round((timerEnd-Date.now())/1000)'), 's, avant', r0, 's')
      else:
          # le chrono qui défile empêche la lecture de l'écran : appui à l'emplacement du bouton (même écran à chaque test, voir capture)
          sh('input tap 223 1036'); time.sleep(3)
          log('après « +30 s » (appui à l\'écran) : reste', ev('Math.round((timerEnd-Date.now())/1000)'), 's, avant', r0, 's (attendu environ +27)')
      sh('cmd statusbar collapse'); time.sleep(1)
      # Widget et vérification des amis
      log('widget déclaré :', 'RLWidget' in sh('dumpsys appwidget'))
      log('état téléphone :', ev('Capacitor.Plugins.RLLive.status().then(r=>JSON.stringify(r))'))
      ev("Capacitor.Plugins.RLLive.bg({on:true,rt:'faux',key:FB_CFG.apiKey,pid:FB_CFG.projectId,uid:'test',fr:[['x','Ami']],lang:'fr'}).then(()=>Capacitor.Plugins.RLLive.bgNow())"); time.sleep(15)
      log('vérification des amis (faux compte, doit échouer proprement) :', ev('Capacitor.Plugins.RLLive.status().then(r=>JSON.stringify(r))'))
      # Notifications d'amis (27 déc. 2026) : jeton Google, puis un message comme ceux du serveur, appli en arrière-plan. Le nom doit venir de la liste d'amis (« Ami »)
      log('jeton Google :', ev('Capacitor.Plugins.FirebaseMessaging.getToken().then(r=>"reçu, "+r.token.length+" caractères").catch(e=>"err "+e.message)'))
      adb('root'); time.sleep(4); adb('wait-for-device'); sh('input keyevent 3'); time.sleep(3)
      def push(y, f, k, m):
          sh('am broadcast -a com.google.android.c2dm.intent.RECEIVE -n app.runelift/com.google.firebase.iid.FirebaseInstanceIdReceiver '
             f'--es rl ami --es y {y} --es f {f} --es k {k} --es m {m} --es google.message_id {m} --es from 1'); time.sleep(4)
          return [t for t in re.findall(r'android\.title=String \(([^)]*)\)', sh('dumpsys notification --noredact').split('Notification List:')[-1].split('Archive')[0]) if 'Ami' in t or 'joueur' in t]
      log('partage d\'un ami :', push('sh', 'x', 's', 'm1'), "(attendu ['Ami te partage des étirements'])")
      log('demande d\'un inconnu :', push('req', 'inconnu', 'r', 'm2'), '(attendu : une de plus, « Un joueur »)')
      log('encouragement d\'un inconnu :', push('cheer', 'inconnu', 'r', 'm3'), '(attendu : rien de plus)')
      sh('cmd statusbar expand-notifications'); time.sleep(2); shot('notification_ami'); sh('cmd statusbar collapse')
      sh(f'am start -n {PKG}/.MainActivity'); time.sleep(3)
      adb('forward', 'tcp:9222', f"localabstract:webview_devtools_remote_{sh(f'pidof {PKG}').strip()}")
      try: ev('1')
      except Exception: ws = websocket.create_connection([p for p in json.load(urllib.request.urlopen('http://127.0.0.1:9222/json', timeout=5)) if p.get('type') == 'page'][0]['webSocketDebuggerUrl'], timeout=150, suppress_origin=True)
      # Ouverture depuis le widget : démarre la routine du jour
      ev("(()=>{window.confirm=()=>true;fakeAct('cancel-workout',{});return 1})()"); time.sleep(2)
      rid = ev('S.routines[1].id')
      sh(f'am start -n {PKG}/.MainActivity --es rl_start {rid}'); time.sleep(5)
      log('ouvert depuis le widget → séance :', ev('S.active && S.active.routineName'), '(attendu', ev('S.routines[1].name'), ')')

      log('erreurs dans la page :', errs if errs else 'aucune')

  except Exception as e:
    log('ERREUR pendant le test :', type(e).__name__, str(e)[:200])
crash = sh('logcat -d -b crash'); fatal = [l for l in sh('logcat -d').splitlines() if 'FATAL EXCEPTION' in l or ('AndroidRuntime' in l and ' E ' in l)]
log('plantages :', (crash.strip()[:1500] or 'aucun'), fatal[:10])
log('toujours en vie :', bool(sh(f'pidof {PKG}').strip()))
lg = sh('logcat -d -b main,system,events,crash')
log('fin du processus / erreurs Android :', '\n'.join([l for l in lg.splitlines() if ('runelift' in l and re.search(r'died|Kill|kill|ANR|Exception|FATAL|crash|Force', l)) or 'AndroidRuntime' in l][-40:]) or 'rien')
m = re.search(r'Process app\.runelift \(pid (\d+)\) has died', lg)
if m:
    pid = m.group(1); ll = [l for l in sh('logcat -d -b main,system').splitlines() if f' {pid} ' in l and 'devtools' not in l]
    log('derniers messages de l\'appli avant la fin :', '\n'.join(ll[-60:]))
cons = [l for l in sh('logcat -d -s Capacitor/Console:E chromium:E').splitlines() if l.strip()][:30]
log('console (erreurs) :', '\n'.join(cons) or 'aucune')
