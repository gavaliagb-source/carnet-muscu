import Foundation
import Capacitor
import UIKit
import Photos
import UserNotifications

/* Fonctions « téléphone » (même module JS « RLLive » qu'Android). Sur iPhone pour l'instant : partage de fichier et de texte,
   impression, enregistrement d'image dans Photos. Le reste (minuteur sur l'écran verrouillé, widget, rappels appli fermée)
   répond « pas sur cet appareil » : le site garde alors ses notifications web. À faire plus tard : Live Activities, widget iOS. */
@objc(RLLivePlugin)
public class RLLivePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RLLivePlugin"
    public let jsName = "RLLive"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "shareFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareText", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "print", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveImage", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "live", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pending", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "launch", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "widget", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "bg", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remind", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remindTest", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "bgNow", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise)
    ]
    private func present(_ items: [Any], _ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController else { call.reject("no_view"); return }
            let a = UIActivityViewController(activityItems: items, applicationActivities: nil)
            a.popoverPresentationController?.sourceView = vc.view
            a.popoverPresentationController?.sourceRect = CGRect(x: vc.view.bounds.midX, y: vc.view.bounds.midY, width: 1, height: 1)
            a.completionWithItemsHandler = { _, done, _, _ in call.resolve(["ok": done]) }
            vc.present(a, animated: true)
        }
    }
    private func dataFile(_ call: CAPPluginCall) -> URL? {
        guard let b64 = call.getString("data"), let d = Data(base64Encoded: b64.components(separatedBy: ",").last ?? b64) else { call.reject("data"); return nil }
        let name = (call.getString("name") ?? "runelift").replacingOccurrences(of: "/", with: "-")
        let u = FileManager.default.temporaryDirectory.appendingPathComponent(name)
        do { try d.write(to: u) } catch { call.reject("write"); return nil }
        return u
    }
    @objc func shareFile(_ call: CAPPluginCall) { if let u = dataFile(call) { present([u], call) } }
    @objc func shareText(_ call: CAPPluginCall) { present([call.getString("text") ?? ""], call) }
    /* Imprime la page affichée (ou l'enregistre en PDF), comme sur Android : {name} */
    @objc func print(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let wv = self.bridge?.webView else { call.reject("no_view"); return }
            let info = UIPrintInfo(dictionary: nil); info.jobName = String((call.getString("name") ?? "Runelift").prefix(80)); info.outputType = .general
            let p = UIPrintInteractionController.shared; p.printInfo = info; p.printFormatter = wv.viewPrintFormatter()
            p.present(animated: true) { _, done, _ in call.resolve(["ok": done]) }
        }
    }
    @objc func saveImage(_ call: CAPPluginCall) {
        guard let u = dataFile(call), let img = UIImage(contentsOfFile: u.path) else { call.reject("image"); return }
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { s in
            guard s == .authorized || s == .limited else { call.resolve(["ok": false, "err": "perm"]); return }
            PHPhotoLibrary.shared().performChanges({ PHAssetChangeRequest.creationRequestForAsset(from: img) }) { ok, _ in call.resolve(["ok": ok]) }
        }
    }
    private func none(_ call: CAPPluginCall) { call.resolve(["ok": false, "ios": true]) }
    @objc func live(_ call: CAPPluginCall) { none(call) }
    @objc func pending(_ call: CAPPluginCall) { call.resolve(["items": []]) }
    @objc func launch(_ call: CAPPluginCall) { call.resolve([:]) }
    @objc func widget(_ call: CAPPluginCall) { none(call) }
    @objc func bg(_ call: CAPPluginCall) { none(call) }
    @objc func remind(_ call: CAPPluginCall) { none(call) }
    @objc func remindTest(_ call: CAPPluginCall) { none(call) }
    @objc func bgNow(_ call: CAPPluginCall) { none(call) }
    @objc func status(_ call: CAPPluginCall) { call.resolve(["ios": true, "ver": 1]) }
}
