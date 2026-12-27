import Foundation
import Capacitor

/* Dictée du journal alimentaire (même module JS « RLVoice » qu'Android, mêmes noms : available, listen).
   Sur Android, listen ouvre la fenêtre de dictée du téléphone. L'iPhone n'a pas de telle fenêtre : ce module répond
   {ok: false, ios: true}, et la page (main, src/js/nutrition/raccourcis.js) garde sa solution web : la dictée du navigateur
   (reconnaissance vocale de WebKit, permise par les textes NSSpeechRecognitionUsageDescription et NSMicrophoneUsageDescription
   de patch_plist.py), sinon le micro du clavier. */
@objc(RLVoicePlugin)
public class RLVoicePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RLVoicePlugin"
    public let jsName = "RLVoice"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listen", returnType: CAPPluginReturnPromise)
    ]

    @objc func available(_ call: CAPPluginCall) { call.resolve(["ok": false, "ios": true, "ver": 1]) }
    @objc func listen(_ call: CAPPluginCall) { call.resolve(["ok": false, "ios": true]) }
}
