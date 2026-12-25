"""Teste l'appli montre sur un émulateur Wear OS : captures d'écran, plantages, fluidité."""
import os, re, subprocess, sys, time
import xml.etree.ElementTree as ET

APK, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
LOG = open(os.path.join(OUT, 'journal.txt'), 'w')
PKG = 'app.runelift'

def log(*a):
    print(*a, flush=True); print(*a, file=LOG, flush=True)

def adb(*a, timeout=60):
    try:
        r = subprocess.run(['adb'] + list(a), capture_output=True, timeout=timeout)
        return r.stdout
    except Exception as e:
        log('adb error', a, e); return b''

def sh(cmd): return adb('shell', cmd).decode('utf-8', 'ignore')

n = [0]
def shot(name):
    n[0] += 1
    open(os.path.join(OUT, f'{n[0]:02d}_{name}.png'), 'wb').write(adb('exec-out', 'screencap', '-p'))
    log('capture', name)

def nodes():
    sh('rm -f /sdcard/u.xml')
    out = sh('uiautomator dump /sdcard/u.xml')
    x = sh('cat /sdcard/u.xml')
    if '<hierarchy' not in x:
        log('dump impossible :', out.strip()[:120]); return []
    try:
        root = ET.fromstring(x[x.index('<hierarchy'):])
    except Exception as e:
        log('xml', e); return []
    res = []
    for nd in root.iter('node'):
        b = list(map(int, re.findall(r'\d+', nd.get('bounds', '[0,0][0,0]'))))
        res.append((nd.get('text') or '', (b[0] + b[2]) // 2, (b[1] + b[3]) // 2))
    return res

def tap_text(t, wait=2.5, verify=False):
    # Appuie sur le bouton par son texte (crochet de test de l'appli en mode démo).
    sh(f"am start -n {PKG}/app.runelift.wear.WatchActivity --es rl_tap '{t}'")
    log('toucher', repr(t)); time.sleep(wait); wait_app(20)
    if verify:
        clicks = adb('logcat', '-d', '-s', 'RLWatchTest:I').decode('utf-8', 'ignore')
        if f'tap {t}: true' not in clicks:
            shot('echec_interface')
            raise AssertionError(f'Commande introuvable : {t!r}')

def expect_text(t):
    if t not in [text for text, _, _ in nodes()]:
        shot('echec_interface')
        try: log(adb('logcat', '-d', '-b', 'crash').decode('utf-8', 'ignore')[-6000:])
        except Exception: pass
        raise AssertionError(f'Texte absent : {t!r}')

def wait_app(maxs=60):
    for i in range(maxs):
        if 'WatchActivity' in sh('dumpsys window | grep -E "mCurrentFocus|mFocusedApp"'):
            time.sleep(2); log('appli prête après', i, 's'); return True
        time.sleep(1)
    log('appli pas prête'); return False

def swipe(x1, y1, x2, y2, ms=150, wait=1.2):
    adb('shell', 'input', 'swipe', *map(lambda v: str(int(v)), (x1, y1, x2, y2, ms))); time.sleep(wait)

m = re.search(r'(\d+)x(\d+)', sh('wm size')); W, H = (int(m[1]), int(m[2])) if m else (454, 454)
log('écran', W, H, sh('wm density').strip())

log(adb('install', '-r', '-g', APK, timeout=240).decode('utf-8', 'ignore'))
for p in ['android.permission.BODY_SENSORS', 'android.permission.POST_NOTIFICATIONS', 'android.permission.ACTIVITY_RECOGNITION']:
    sh(f'pm grant {PKG} {p}')
sh('logcat -c')

sh('settings put secure user_setup_complete 1'); sh('settings put global device_provisioned 1')
sh('input keyevent KEYCODE_WAKEUP'); sh('svc power stayon true')

def launch(demo=True):
    sh(f'am force-stop {PKG}')
    sh(f'am start -n {PKG}/app.runelift.wear.WatchActivity' + (' --ez rl_demo true' if demo else ''))
    time.sleep(3); wait_app()

launch(); time.sleep(25)
# l'écran a pu se mettre en veille (cadran) pendant l'attente : on le rallume et on remet l'appli devant
sh('input keyevent KEYCODE_WAKEUP'); sh(f'am start -n {PKG}/app.runelift.wear.WatchActivity'); time.sleep(3); wait_app(20)
shot('accueil_aujourdhui'); expect_text('Musculation'); expect_text('Épaule bras')
# cartes empilées : vers le haut = carte suivante (l'étirement déjà fait n'est pas montré)
swipe(W / 2, H * 0.72, W / 2, H * 0.3, 120, 1.5); shot('aujourdhui_carte2'); expect_text('Méditation libre')
swipe(W / 2, H * 0.72, W / 2, H * 0.3, 120, 1.5); shot('aujourdhui_carte3'); expect_text('Ordre des pages')
tap_text('Ordre des pages', 2); shot('ordre_des_pages'); expect_text('Cacher')
tap_text('Retour', 2)
swipe(W * 0.8, H / 2, W * 0.2, H / 2, 120, 1.5); shot('accueil_entrainement'); expect_text('Lower A')
swipe(W / 2, H * 0.75, W / 2, H * 0.3, 300); shot('accueil_entrainement_bas'); expect_text('Course dehors'); swipe(W / 2, H * 0.3, W / 2, H * 0.8, 300)
swipe(W * 0.8, H / 2, W * 0.2, H / 2, 120, 1.5); shot('accueil_recup'); expect_text('Après Upper')
swipe(W / 2, H * 0.75, W / 2, H * 0.3, 300); shot('accueil_recup_milieu'); swipe(W / 2, H * 0.75, W / 2, H * 0.3, 300); shot('accueil_recup_bas'); expect_text('Chronomètre')
tap_text('1 min', 3); shot('respiration'); time.sleep(5); shot('respiration_expire')
tap_text('Arrêter', 1.5)
swipe(W * 0.8, H / 2, W * 0.2, H / 2, 120, 1.5); shot('nutrition_calories'); expect_text('Calories')
adb('shell', 'input', 'tap', str(int(W / 2)), str(int(H * 0.48))); time.sleep(1.5); shot('anneau_ajout_rapide'); expect_text('Prot.'); tap_text('Retour', 1.5)
swipe(W / 2, H * 0.72, W / 2, H * 0.3, 120, 1.5); shot('nutrition_eau'); expect_text('+ 1 verre')
tap_text('+ 1 verre', 1.5); shot('nutrition_eau_plus')
swipe(W / 2, H * 0.72, W / 2, H * 0.3, 120, 1.5); shot('nutrition_souvent'); expect_text('Gruau')
tap_text('Gruau', 1.5); shot('nutrition_ajoute'); expect_text('Ajouté')
swipe(W / 2, H * 0.72, W / 2, H * 0.3, 120, 1.5); swipe(W / 2, H * 0.72, W / 2, H * 0.3, 120, 1.5); shot('nutrition_ajout_rapide'); expect_text('Calories et macros')
tap_text('Ajouter', 2); shot('ajout_rapide'); expect_text('kcal'); expect_text('Prot.'); expect_text('Lip.')
adb('shell', 'input', 'tap', str(int(W * 0.42)), str(int(H * 0.36))); time.sleep(2); shot('ajout_clavier')
adb('shell', 'input', 'text', '250'); time.sleep(1); adb('shell', 'input', 'keyevent', 'KEYCODE_BACK'); time.sleep(1.5); shot('ajout_250')
tap_text('Ajouter', 2); shot('ajout_fini')
for _ in range(4): swipe(W * 0.2, H / 2, W * 0.8, H / 2, 120, 1.2)
shot('accueil_retour_debut')
swipe(W * 0.02, H / 2, W * 0.7, H / 2, 120, 2); log('bord gauche balayé, appli encore devant :', 'WatchActivity' in sh('dumpsys window | grep -E "mCurrentFocus"'))
swipe(W * 0.8, H / 2, W * 0.2, H / 2, 120, 1.5)
# Un côté à la fois (montre seule) : la série se valide en deux
tap_text('Lower A'); tap_text('Commencer', 4); shot('uni_cote1'); expect_text('Côté 1')
tap_text('Valider', 2); shot('uni_repos_court')
tap_text('Passer', 1.5); shot('uni_cote2'); expect_text('Côté 2')
tap_text('Valider', 2); tap_text('Passer', 1.5); shot('uni_serie_suivante'); expect_text('Côté 1')
tap_text('Options', 1.5); tap_text('Abandonner', 1.5); tap_text('Oui', 3)
tap_text('Épaule bras'); shot('detail_routine')
swipe(W / 2, H * 0.75, W / 2, H * 0.3, 300); shot('detail_bas'); swipe(W / 2, H * 0.3, W / 2, H * 0.8, 300)
sh(f'dumpsys gfxinfo {PKG} reset')
tap_text('Commencer', 4); shot('serie')
expect_text('Valider')
# plus de boutons − et + : on glisse sur le chiffre
wx, rx, cy = W * 0.32, W * 0.68, H * 0.50
swipe(wx, cy + 25, wx, cy - 25, 350, 2); shot('glisse_charge'); expect_text('20,5')
swipe(wx, cy - 25, wx, cy + 25, 350, 2); expect_text('20')
swipe(rx, cy + 25, rx, cy - 25, 350, 2); shot('glisse_reps'); expect_text('14')
swipe(rx, cy - 25, rx, cy + 25, 350, 2); expect_text('13')
tap_text('Valider', 2); shot('repos')
tap_text('+15', 1, verify=True); shot('repos_plus15')
tap_text('Préparer la série suivante', 1.5); shot('repos_serie_preparee'); expect_text('Valider')
tap_text('Copier la dernière fois', 1); shot('precedent_copie')
tap_text('Retour au repos', 1.5); shot('repos_retour')
tap_text('Passer', 1.5, verify=True); shot('serie_2')  # superset A : on est passé à l'autre exercice
log('superset, exercice suivant affiché :', any('Tirage' in t for t, _, _ in nodes()))
expect_text('Valider')
swipe(wx, cy + 20, wx, cy - 22, 350, 2); shot('roue_charge_lent')
swipe(wx, cy + 45, wx, cy - 70, 45, 3); shot('roue_charge_coup_fort')
swipe(rx, cy - 20, rx, cy + 22, 350, 2); shot('roue_reps_baisse')
r = sh('input rotaryencoder scroll --axis SCROLL -1'); log('lunette :', r.strip()[:100]); time.sleep(1.5); shot('lunette')
tap_text('Série suivante', 1.5); shot('fleche_suivante')
tap_text('Série précédente', 1.5); shot('fleche_precedente')
tap_text('Exos', 1.5); shot('liste_exos')
swipe(W / 2, H * 0.8, W / 2, H * 0.25, 300); swipe(W / 2, H * 0.8, W / 2, H * 0.25, 300); shot('liste_exos_bas')
tap_text('Options', 1.5); shot('options')
expect_text('Ajouter une série')
swipe(W / 2, H * 0.8, W / 2, H * 0.2, 300); swipe(W / 2, H * 0.8, W / 2, H * 0.2, 300); shot('options_bas'); tap_text('Écran allumé', 1); shot('options_ecran_allume'); swipe(W / 2, H * 0.2, W / 2, H * 0.9, 200); swipe(W / 2, H * 0.2, W / 2, H * 0.9, 200)
tap_text('Remplacer', 2); shot('remplacer')
swipe(W / 2, H * 0.8, W / 2, H * 0.25, 300); shot('remplacer_bas')
adb('shell', 'input', 'keyevent', 'KEYCODE_BACK'); time.sleep(1.5); shot('retour_options')
tap_text('Type', 1); shot('type_change')
tap_text('Ajouter une série', 1)
tap_text('Abandonner', 1.5); shot('confirmer_abandon')
tap_text('Non', 1.5); shot('apres_non')
gfx = sh(f'dumpsys gfxinfo {PKG}')
open(os.path.join(OUT, 'fluidite.txt'), 'w').write(gfx)
for line in gfx.splitlines():
    if re.search(r'Total frames|Janky frames|percentile|Slow|Frame deadline', line): log('fluidité', line.strip())
# même écran avec le texte de la montre en grand
sh('settings put system font_scale 1.3'); time.sleep(5)
launch(False)
for k in range(3):
    if 'WatchActivity' in sh('dumpsys window | grep -E "mCurrentFocus"'): break
    sh(f'am start -n {PKG}/app.runelift.wear.WatchActivity'); time.sleep(4)
time.sleep(4); shot('serie_texte_grand')
swipe(W * 0.12, H / 2, W * 0.88, H / 2, 120, 1.5); shot('liste_texte_grand')
sh('settings put system font_scale 1.0'); time.sleep(4)
sh('am start -n app.runelift/app.runelift.wear.WatchActivity --ez rl_tapmode true')
time.sleep(4); shot('reprise_apres_relance')
# ---- Cardio sur tapis : les pas doivent partir vers le téléphone, même écran éteint ----
sh(f'pm grant {PKG} android.permission.ACTIVITY_RECOGNITION')
sh('am broadcast -a whs.USE_SYNTHETIC_PROVIDERS com.google.android.wearable.healthservices')
sh('logcat -c')
sh(f'am force-stop {PKG}')
# Séances menées par le téléphone : étirements, pause, minuteur (répétitions), chronomètre
for k, txt in (('st', 'Suivant'), ('pz', 'Reprendre'), ('tm', 'Fait'), ('ch', 'Tour')):
    sh(f'am force-stop {PKG}'); sh(f'am start -n {PKG}/app.runelift.wear.WatchActivity --es rl_rb {k}')
    time.sleep(5); wait_app(20); shot('suivi_' + k); expect_text(txt)
    if k == 'st': tap_text('Arrêter', 2); shot('suivi_arreter'); expect_text('Terminer et enregistrer'); tap_text('Continuer', 2)
# Écran éteint pendant une séance suivie : écran tamisé, puis Runelift toujours là au réveil (icône en cours = pas de retour au cadran)
sh('settings put system screen_off_timeout 10000'); sh('svc power stayon false'); time.sleep(20)
log('écran (délai naturel) :', sh('dumpsys power | grep -m1 -E "mWakefulness="').strip()); shot('suivi_ecran_tamise'); time.sleep(40)
sh('input keyevent KEYCODE_WAKEUP'); sh('svc power stayon true'); sh('settings put system screen_off_timeout 60000'); time.sleep(3)
log('séance suivie, après 60 s écran éteint tout seul, Runelift devant :', 'WatchActivity' in sh('dumpsys window | grep -E "mCurrentFocus"')); shot('suivi_apres_reveil')
log('icône en cours :', 'app.runelift' in sh('dumpsys notification | grep -E "pkg=app.runelift.*id=8"'))
# Petit message « live » : la montre change d'étape sans attendre l'état complet
sh(f"""am start -n {PKG}/app.runelift.wear.WatchActivity --es rl_live '{{"on":0,"pn":5,"rb":{{"k":"st","n":"Direct","s":"1/2","p":1,"nx":1,"l":77}}}}'""")
time.sleep(3); shot('suivi_direct'); expect_text('1:17')
# Lien que le téléphone lance pour ouvrir la montre toute seule
sh(f'am force-stop {PKG}'); r = sh('am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d runelift://montre/ouvrir')
log('lien montre :', ' '.join(r.split())[:160]); time.sleep(4); wait_app(20); shot('lien_ouvre_la_montre')
sh(f'am force-stop {PKG}')
sh(f'am start -n {PKG}/app.runelift.wear.WatchActivity --ez rl_cardio true --es rl_k walk')
time.sleep(8); wait_app(20); shot('cardio_tapis')
log(sh('am broadcast -a whs.synthetic.user.START_WALKING com.google.android.wearable.healthservices').strip()[:120])
time.sleep(25); shot('cardio_tapis_25s')
log('avant extinction, devant :', sh('dumpsys window | grep -E "mCurrentFocus"').strip()[:160]); log('réglages AOD :', sh('settings list global | grep -i ambient; settings list secure | grep -i -E "ambient|doze|always"').strip()[:300])
sh('svc power stayon false'); sh('input keyevent KEYCODE_SLEEP'); time.sleep(3)
log('écran :', sh('dumpsys power | grep -m1 -E "mWakefulness="').strip()); shot('ecran_tamise')
time.sleep(60)
sh('input keyevent KEYCODE_WAKEUP'); sh('svc power stayon true'); time.sleep(3)
log('après le réveil, Runelift encore devant :', 'WatchActivity' in sh('dumpsys window | grep -E "mCurrentFocus"')); shot('apres_reveil')
rl = adb('logcat', '-d', '-s', 'RLSTEP:I').decode('utf-8', 'ignore')
open(os.path.join(OUT, 'pas.txt'), 'w').write(rl or '(rien)')
off = [l for l in rl.splitlines() if 'ecran=off' in l]
log('PAS : envois', rl.count('send '), '· écran éteint', len(off), '· messages', [l.split('RLSTEP')[-1][:90] for l in rl.splitlines() if 'dbg' in l][:4])
sh('am broadcast -a whs.synthetic.user.STOP_EXERCISE com.google.android.wearable.healthservices')
# ---- Fin du repos, écran éteint, SANS réveil exact : le cas de Wear OS 5 et plus tant que le joueur n'a pas permis « Alarmes et rappels » ----
# (audit du 2026-12-25, B8 : la permission USE_EXACT_ALARM est retirée ; l'appli compte elle-même, la montre gardée éveillée par le service de la séance)
def rest_lines(): return [l for l in adb('logcat', '-d', '-s', 'RLREST:I').decode('utf-8', 'ignore').splitlines() if 'fin du repos' in l]
sh(f'am force-stop {PKG}'); log('réveil exact refusé pour l\'essai :', sh(f'cmd appops set {PKG} SCHEDULE_EXACT_ALARM deny').strip() or 'ok')
sh('input keyevent KEYCODE_WAKEUP'); sh('svc power stayon true')
launch(); time.sleep(8); sh('input keyevent KEYCODE_WAKEUP'); sh(f'am start -n {PKG}/app.runelift.wear.WatchActivity'); time.sleep(3); wait_app(20)
swipe(W * 0.8, H / 2, W * 0.2, H / 2, 120, 1.5)
avant = len(rest_lines())
tap_text('Épaule bras'); tap_text('Commencer', 4); tap_text('Valider', 2); shot('repos_sans_reveil_exact')
arme = [l for l in adb('logcat', '-d', '-s', 'RLREST:I').decode('utf-8', 'ignore').splitlines() if 'repos armé' in l]
log('repos :', arme[-1].split('RLREST')[-1].strip() if arme else 'aucun repos armé')
sh('svc power stayon false'); sh('input keyevent KEYCODE_SLEEP'); time.sleep(3)
log('écran pendant le repos :', sh('dumpsys power | grep -m1 -E "mWakefulness="').strip())
fin = []
for _ in range(40):
    time.sleep(5); fin = rest_lines()[avant:]
    if fin: break
time.sleep(6); fin = rest_lines()[avant:]
sh('input keyevent KEYCODE_WAKEUP'); sh('svc power stayon true'); time.sleep(2); shot('apres_repos_ecran_eteint')
sh(f'cmd appops set {PKG} SCHEDULE_EXACT_ALARM default')
log('FIN DU REPOS écran éteint, sans réveil exact :', [l.split('RLREST')[-1].strip() for l in fin] or 'AUCUNE VIBRATION')
if len(fin) != 1: raise AssertionError(f'Fin du repos écran éteint : {len(fin)} vibration(s) au lieu d\'une seule')
ecart = int(re.search(r'écart (-?\d+) ms', fin[0])[1])
if abs(ecart) > 2000: raise AssertionError(f'Fin du repos écran éteint : vibration à {ecart} ms de l\'heure')
crash = adb('logcat', '-d', '-b', 'crash').decode('utf-8', 'ignore')
open(os.path.join(OUT, 'plantages.txt'), 'w').write(crash or '(aucun)')
log('PLANTAGES :', 'aucun' if not crash.strip() else crash[:3000])
app = adb('logcat', '-d', '-s', 'AndroidRuntime:E', 'System.err:W').decode('utf-8', 'ignore')
open(os.path.join(OUT, 'erreurs.txt'), 'w').write(app)
LOG.close()
