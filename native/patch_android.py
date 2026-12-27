"""Ajoute Health Connect au projet Android généré par Capacitor."""
import re, shutil, os
A = 'android'
FCM = os.environ.get('FCM') == '1'  # notifications push incluses (android.yml)
def rw(p, f):
    s = open(p, encoding='utf-8').read(); n = f(s); assert n != s, p; open(p, 'w', encoding='utf-8').write(n)
rw(f'{A}/variables.gradle', lambda s: re.sub(r'minSdkVersion = \d+', 'minSdkVersion = 26', s))
rw(f'{A}/build.gradle', lambda s: s.replace("classpath 'com.android.tools.build:gradle:", "classpath 'org.jetbrains.kotlin:kotlin-gradle-plugin:2.2.20'\n        classpath 'com.android.tools.build:gradle:", 1))
def app(s):
    s = s.replace("apply plugin: 'com.android.application'", "apply plugin: 'com.android.application'\napply plugin: 'org.jetbrains.kotlin.android'", 1)
    s = s.replace("    buildTypes {", "    kotlinOptions {\n        jvmTarget = JavaVersion.VERSION_21.toString()\n    }\n    buildTypes {", 1)
    s = s.replace("dependencies {", "dependencies {\n    implementation 'androidx.work:work-runtime:2.9.1'\n    implementation 'com.google.android.gms:play-services-wearable:19.0.0'\n    implementation 'androidx.health.connect:connect-client:1.1.0'\n    implementation 'org.jetbrains.kotlinx:kotlinx-coroutines-android:1.11.0'\n    implementation 'androidx.wear:wear-remote-interactions:1.1.0'\n    implementation 'androidx.concurrent:concurrent-futures:1.2.0'\n    implementation 'com.google.guava:guava:33.3.1-android'", 1)
    if FCM: s = s.replace('dependencies {', "dependencies {\n    implementation 'com.google.firebase:firebase-messaging:25.0.1'", 1)  # la même version que le module @capacitor-firebase/messaging
    return s
rw(f'{A}/app/build.gradle', app)
PERMS = ['WRITE_NUTRITION', 'WRITE_EXERCISE', 'WRITE_ACTIVE_CALORIES_BURNED', 'READ_WEIGHT', 'READ_HEART_RATE', 'WRITE_HEART_RATE', 'WRITE_TOTAL_CALORIES_BURNED', 'READ_STEPS', 'READ_SLEEP', 'READ_RESTING_HEART_RATE', 'READ_HEART_RATE_VARIABILITY', 'READ_EXERCISE', 'READ_DISTANCE', 'READ_ACTIVE_CALORIES_BURNED']
def man(s):
    ps = ''.join(f'    <uses-permission android:name="android.permission.health.{p}" />\n' for p in PERMS)
    ps += '    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n'
    ps += '    <uses-permission android:name="android.permission.VIBRATE" />\n'
    ps += '    <uses-permission android:name="android.permission.CAMERA" />\n    <uses-feature android:name="android.hardware.camera" android:required="false" />\n'  # scan des codes-barres du journal alimentaire (12.112.0)
    ps += '    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />\n    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />\n'
    # Cardio en direct : GPS écran éteint (service de premier plan RLGpsService)
    ps += '    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />\n    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_LOCATION" />\n    <uses-permission android:name="android.permission.WAKE_LOCK" />\n'
    # Dictée du journal alimentaire (RLVoicePlugin) : savoir si le téléphone a une fenêtre de dictée. Aucune permission : c'est elle qui écoute, pas Runelift.
    ps += '    <queries>\n        <package android:name="com.google.android.apps.healthdata" />\n        <intent>\n            <action android:name="android.speech.action.RECOGNIZE_SPEECH" />\n        </intent>\n    </queries>\n'
    s = s.replace('</manifest>', ps + '</manifest>', 1)
    act = '''        <activity android:name=".HealthPrivacyActivity" android:exported="true">
            <intent-filter>
                <action android:name="androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE" />
            </intent-filter>
        </activity>
        <activity-alias
            android:name=".ViewPermissionUsageActivity"
            android:exported="true"
            android:targetActivity=".HealthPrivacyActivity"
            android:permission="android.permission.START_VIEW_PERMISSION_USAGE">
            <intent-filter>
                <action android:name="android.intent.action.VIEW_PERMISSION_USAGE" />
                <category android:name="android.intent.category.HEALTH_PERMISSIONS" />
            </intent-filter>
        </activity-alias>
'''
    act += '''        <service android:name=".PhoneWearListener" android:exported="true">
            <intent-filter>
                <action android:name="com.google.android.gms.wearable.MESSAGE_RECEIVED" />
                <data android:scheme="wear" android:host="*" android:pathPrefix="/rl/" />
            </intent-filter>
        </service>
'''
    act += '        <service android:name=".RLGpsService" android:exported="false" android:foregroundServiceType="location" />\n'
    act += '''        <receiver android:name=".RLLiveReceiver" android:exported="false" />
        <receiver android:name=".RLWidget" android:exported="false" android:label="Runelift">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/rl_widget_info" />
        </receiver>
'''
    # Liens d'invitation (ami, guilde) : s'ouvrent directement dans l'appli (vérifiés par assetlinks.json sur gavaliagb-source.github.io)
    import re as _re
    link = '''            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="https" android:host="gavaliagb-source.github.io" android:pathPrefix="/carnet-muscu" />
            </intent-filter>
'''
    s = _re.sub(r'(<category android:name="android.intent.category.LAUNCHER" />\s*</intent-filter>\n)', lambda m: m.group(1) + link, s, count=1)
    # notifications push : petite icône Runelift et couleur (sans effet si le module de notifications n'est pas inclus)
    act += '        <meta-data android:name="com.google.firebase.messaging.default_notification_icon" android:resource="@drawable/ic_stat_rl" />\n'
    act += '        <meta-data android:name="com.google.firebase.messaging.default_notification_color" android:resource="@android:color/holo_green_light" />\n'
    if FCM:  # un seul service reçoit les messages de Google : le nôtre, qui passe au module ce qui n'est pas à lui
        if 'xmlns:tools' not in s: s = s.replace('<manifest ', '<manifest xmlns:tools="http://schemas.android.com/tools" ', 1)
        act += '''        <service android:name="io.capawesome.capacitorjs.plugins.firebase.messaging.MessagingService" tools:node="remove" />
        <service android:name=".RLPushService" android:exported="false">
            <intent-filter>
                <action android:name="com.google.firebase.MESSAGING_EVENT" />
            </intent-filter>
        </service>
'''
    # Audit du 2026-12-25 (S12) : l'appli garde un jeton de connexion (préférences rl_live et mémoire de la page). Il ne part ni dans la sauvegarde
    # Google du téléphone (allowBackup) ni dans un transfert d'appareil (Android 12 et plus : native/res/xml/rl_data_rules.xml).
    # Le carnet n'y perd rien : il revient du compte à la connexion. android.yml vérifie le manifeste final.
    s = _re.sub(r'\s+android:(allowBackup|fullBackupContent|dataExtractionRules)="[^"]*"', '', s)
    s = s.replace('<application', '<application\n        android:allowBackup="false"\n        android:dataExtractionRules="@xml/rl_data_rules"', 1)
    assert s.count('android:allowBackup="false"') == 1 and 'android:allowBackup="true"' not in s
    return s.replace('    </application>', act + '    </application>', 1)
rw(f'{A}/app/src/main/AndroidManifest.xml', man)
d = f'{A}/app/src/main/java/app/runelift/'
for f in ['MainActivity.java', 'RLHealthPlugin.kt', 'HealthPrivacyActivity.kt', 'RLWearPlugin.kt', 'PhoneWearListener.kt', 'RLLivePlugin.kt', 'RLLiveReceiver.kt', 'RLWidget.kt', 'RLBgWorker.kt', 'RLGpsPlugin.kt', 'RLGpsService.kt', 'RLVoicePlugin.kt'] + (['RLPushService.kt'] if FCM else []):
    shutil.copy(f'native/{f}', d + f)
print('Health Connect ajouté')

# Icône et écran de démarrage Runelift
import glob
res = f'{A}/app/src/main/res/'
for f in glob.glob(res + 'drawable*/splash.png'): os.remove(f)
for f in glob.glob(res + 'drawable*/ic_launcher_background.xml') + glob.glob(res + 'drawable-v24/ic_launcher_foreground.xml'): os.remove(f)
for root, _, files in os.walk('native/res'):
    for fn in files:
        rel = os.path.relpath(os.path.join(root, fn), 'native/res'); os.makedirs(os.path.dirname(res + rel), exist_ok=True)
        shutil.copy(os.path.join(root, fn), res + rel)
rw(res + 'values/styles.xml', lambda s: s.replace('''<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>''', '''<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
        <item name="windowSplashScreenBackground">@color/rl_splash_bg</item>
        <item name="windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>'''))
# Fond de la fenêtre sombre : les barres du haut et du bas prennent cette couleur (sinon blanches en mode clair)
rw(res + 'values/styles.xml', lambda s: re.sub(r'(<style name="AppTheme\.NoActionBar"[^>]*>)', r'\1\n        <item name="android:windowBackground">@color/rl_splash_bg</item>', s, count=1))
print('Icône et démarrage ajoutés')

# Appli de la montre (Wear OS)
if os.path.isdir(f'{A}/wear'): shutil.rmtree(f'{A}/wear')
shutil.copytree('native/wear', f'{A}/wear')
with open(f'{A}/settings.gradle', 'a', encoding='utf-8') as f: f.write("\ninclude ':wear'\n")
print('Appli montre ajoutée')
