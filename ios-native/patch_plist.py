"""Info.plist de l'appli iPhone : textes d'autorisation (Apple refuse l'appli s'ils manquent ou sont vagues), arrière-plan, domaines de l'appli.
Usage : python3 ios-native/patch_plist.py [chemin d'Info.plist]  (variables : FCM=1 avec les notifications push, IOS_GOOGLE_CLIENT = ID client iOS de Google)"""
import os, sys, plistlib
path = sys.argv[1] if len(sys.argv) > 1 else 'ios/App/App/Info.plist'
with open(path, 'rb') as f: p = plistlib.load(f)
p.update({
    'CFBundleDisplayName': 'Runelift',
    'NSHealthShareUsageDescription': 'Runelift lit ton poids, ton pouls, tes pas, ton sommeil et les séances des autres applis pour suivre ta récupération et tes progrès.',
    'NSHealthUpdateUsageDescription': 'Runelift enregistre tes séances, tes calories et tes repas dans Santé.',
    'NSLocationWhenInUseUsageDescription': 'Runelift utilise ta position pendant un cardio pour tracer ton parcours et mesurer ta distance.',
    'NSLocationAlwaysAndWhenInUseUsageDescription': 'Runelift continue de tracer ton parcours quand l’écran est éteint pendant un cardio.',
    'NSCameraUsageDescription': 'Runelift utilise la caméra pour scanner des codes-barres, photographier des étiquettes et analyser ta technique.',
    'NSPhotoLibraryUsageDescription': 'Runelift ouvre tes photos et vidéos pour les ajouter à ton journal ou analyser ta technique.',
    'NSPhotoLibraryAddUsageDescription': 'Runelift enregistre tes images de progression dans Photos.',
    'NSMicrophoneUsageDescription': 'Runelift utilise le micro seulement quand tu dictes un repas ou que tu filmes une vidéo de ta technique avec le son.',
    # Dictée du journal alimentaire : c'est la reconnaissance vocale du navigateur (WebKit) qui écoute ; sans ce texte, l'iPhone la refuse à la page
    'NSSpeechRecognitionUsageDescription': 'Runelift écrit ce que tu dictes dans ton journal alimentaire.',
    'NSMotionUsageDescription': 'Runelift lit tes pas pour compter ta marche.',
    # Pas de mode « audio » : Apple refuse l'appli si elle ne joue pas vraiment de son écran éteint
    'UIBackgroundModes': ['location', 'remote-notification'] if os.environ.get('FCM') == '1' else ['location'],
    # Domaines de l'appli (10 au plus) : nécessaires pour le travail hors ligne (service worker) ; les vidéos intégrées et la connexion
    # Firebase y sont aussi, sinon l'iPhone bloque leurs cadres. Toute nouvelle vidéo intégrée d'un autre site doit être ajoutée ici.
    'WKAppBoundDomains': ['gavaliagb-source.github.io', 'www.youtube-nocookie.com', 'www.youtube.com', 'player.vimeo.com', 'www.tiktok.com',
                          'www.instagram.com', 'runelift.web.app', 'carnet-muscu-d4a6a.firebaseapp.com'],
    'LSApplicationQueriesSchemes': ['x-apple-health'],
    'ITSAppUsesNonExemptEncryption': False,
    'UISupportedInterfaceOrientations': ['UIInterfaceOrientationPortrait'],
    'UISupportedInterfaceOrientations~ipad': ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationPortraitUpsideDown', 'UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight'],
    'UIStatusBarStyle': 'UIStatusBarStyleLightContent',
    'UIViewControllerBasedStatusBarAppearance': False,
})
gid = os.environ.get('IOS_GOOGLE_CLIENT', '').strip()
if gid:
    p['GIDClientID'] = gid
    p['CFBundleURLTypes'] = [{'CFBundleURLSchemes': ['.'.join(reversed(gid.split('.')))]}]
with open(path, 'wb') as f: plistlib.dump(p, f)
print('Info.plist prêt :', path, len(p), 'clés')
