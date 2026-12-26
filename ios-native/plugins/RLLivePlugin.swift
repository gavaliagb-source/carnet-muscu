import Foundation
import Capacitor
import UIKit
import Photos
import UserNotifications

/* Fonctions « téléphone » (même module JS « RLLive » qu'Android). Sur iPhone pour l'instant : partage de fichier et de texte,
   impression, enregistrement d'image dans Photos, et rappels (remind) : l'iPhone ne laisse pas une appli tourner en arrière-plan pour
   décider d'un rappel, alors on programme d'avance des notifications locales (64 au plus), refaites à chaque ouverture de l'appli.
   Le reste (minuteur sur l'écran verrouillé, widget) répond « pas sur cet appareil ». À faire plus tard : Live Activities, widget iOS. */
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
    /* Séance en cours (telephone.js, lockSync0) : pendant un repos, une notification est programmée pour sa fin (écran verrouillé) ;
       sortie du repos ou fin de séance = notification retirée. Pas de minuteur affiché sur l'écran verrouillé (Live Activity : plus tard). */
    @objc func live(_ call: CAPPluginCall) {
        let C = UNUserNotificationCenter.current(), mode = call.getString("mode") ?? "off"
        C.removePendingNotificationRequests(withIdentifiers: ["rlr-rest"])
        guard mode == "rest", let end = call.getDouble("end") else { call.resolve(["ok": true]); return }
        let wait = end / 1000 - Date().timeIntervalSince1970
        guard wait > 1 else { call.resolve(["ok": true]); return }
        C.requestAuthorization(options: [.alert, .sound]) { ok, _ in
            guard ok else { call.resolve(["ok": false, "err": "perm"]); return }
            let n = UNMutableNotificationContent()
            let routine = call.getString("wtitle") ?? "Runelift"
            n.title = (Locale.preferredLanguages.first ?? "fr").hasPrefix("en") ? "Rest over · \(routine)" : "Repos terminé · \(routine)"
            n.body = call.getString("wtext") ?? ""; n.sound = .default
            if #available(iOS 15.0, *) { n.interruptionLevel = .timeSensitive }
            C.add(UNNotificationRequest(identifier: "rlr-rest", content: n, trigger: UNTimeIntervalNotificationTrigger(timeInterval: wait, repeats: false))) { _ in call.resolve(["ok": true]) }
        }
    }
    @objc func pending(_ call: CAPPluginCall) { call.resolve(["items": []]) }
    @objc func launch(_ call: CAPPluginCall) { call.resolve([:]) }
    @objc func widget(_ call: CAPPluginCall) { none(call) }
    @objc func bg(_ call: CAPPluginCall) { none(call) }
    /* Plan envoyé par le site (rappels.js, même forme qu'Android) : on, gap, plan, hour, last, days {AAAA-MM-JJ: routine}, tGap, tPlan,
       fd {on, h, last, day, ms [{m, h, done, t}], t, b, mb}, co [{id, d, t, b}] */
    @objc func remind(_ call: CAPPluginCall) {
        let C = UNUserNotificationCenter.current(), o = call.options ?? [:]
        let on = (o["on"] as? Bool) ?? false, fd = o["fd"] as? [String: Any] ?? [:], co = o["co"] as? [[String: Any]] ?? []
        let fdOn = (fd["on"] as? Bool) ?? false
        C.getPendingNotificationRequests { reqs in
            C.removePendingNotificationRequests(withIdentifiers: reqs.map { $0.identifier }.filter { $0.hasPrefix("rl-") })
            if !on && !fdOn && co.isEmpty { call.resolve(["ok": true, "n": 0]); return }
            C.requestAuthorization(options: [.alert, .sound, .badge]) { ok, _ in
                guard ok else { call.resolve(["ok": false, "err": "perm"]); return }
                let cal = Calendar.current, now = Date(), num = { (v: Any?) -> Int? in (v as? NSNumber)?.intValue }
                let dayF = DateFormatter(); dayF.calendar = cal; dayF.locale = Locale(identifier: "en_US_POSIX"); dayF.dateFormat = "yyyy-MM-dd"
                var list: [(String, Date, String, String)] = []
                let at = { (day: Date, h: Int, m: Int) -> Date? in cal.date(bySettingHour: max(0, min(23, h)), minute: m, second: 0, of: day) }
                let hour = num(o["hour"]) ?? 17
                if on {
                    if (o["plan"] as? Bool) ?? true, let days = o["days"] as? [String: Any] {
                        for (k, v) in days { if let d = dayF.date(from: k), let t = at(d, hour, 0), t > now { list.append(("rl-p-" + k, t, "Runelift", (o["tPlan"] as? String ?? "#").replacingOccurrences(of: "#", with: "\(v)"))) } }
                    }
                    let gap = max(1, num(o["gap"]) ?? 3)
                    if let ls = o["last"] as? String, let last = ISO8601DateFormatter().date(from: ls) ?? dayF.date(from: String(ls.prefix(10))) {
                        var d = cal.date(byAdding: .day, value: gap, to: cal.startOfDay(for: last)) ?? now
                        if let t = at(d, hour, 0), t <= now { d = cal.date(byAdding: .day, value: 1, to: cal.startOfDay(for: now)) ?? now }
                        if let t = at(d, hour, 0) { list.append(("rl-gap", t, (o["tGap"] as? String ?? "#").replacingOccurrences(of: "#", with: "\(gap)"), o["body"] as? String ?? "")) }
                    }
                }
                if fdOn {
                    let today = cal.startOfDay(for: now), logged = (fd["last"] as? String ?? "") == (fd["day"] as? String ?? "-")
                    for i in 0..<7 { guard let d = cal.date(byAdding: .day, value: i, to: today) else { continue }
                        let h = num(fd["h"]) ?? 99
                        if h < 24, !(i == 0 && logged), let t = at(d, h, 0), t > now { list.append(("rl-fd-\(i)", t, fd["t"] as? String ?? "Runelift", fd["b"] as? String ?? "")) }
                        for m in fd["ms"] as? [[String: Any]] ?? [] { guard let mh = num(m["h"]), mh < 24, !(i == 0 && ((m["done"] as? Bool) ?? false)), let t = at(d, mh, 0), t > now else { continue }
                            list.append(("rl-fm-\(num(m["m"]) ?? 0)-\(i)", t, m["t"] as? String ?? "Runelift", fd["mb"] as? String ?? "")) }
                    }
                }
                for c in co { guard let ds = c["d"] as? String, let d = dayF.date(from: ds) else { continue }
                    var t = at(d, 10, 0) ?? d; if t <= now { t = now.addingTimeInterval(3600) }
                    list.append(("rl-co-" + (c["id"] as? String ?? ds), t, c["t"] as? String ?? "Runelift", c["b"] as? String ?? "")) }
                list.sort { $0.1 < $1.1 }
                for (id, t, title, body) in list.prefix(60) {
                    let n = UNMutableNotificationContent(); n.title = title; n.body = body; n.sound = .default
                    let comp = cal.dateComponents([.year, .month, .day, .hour, .minute], from: t)
                    C.add(UNNotificationRequest(identifier: id, content: n, trigger: UNCalendarNotificationTrigger(dateMatching: comp, repeats: false)))
                }
                call.resolve(["ok": true, "n": min(60, list.count)])
            }
        }
    }
    @objc func remindTest(_ call: CAPPluginCall) {
        let C = UNUserNotificationCenter.current()
        C.requestAuthorization(options: [.alert, .sound]) { ok, _ in
            guard ok else { call.resolve(["ok": false, "err": "perm"]); return }
            let n = UNMutableNotificationContent(); n.title = call.getString("title") ?? "Runelift"; n.body = call.getString("body") ?? ""; n.sound = .default
            C.add(UNNotificationRequest(identifier: "rl-test", content: n, trigger: UNTimeIntervalNotificationTrigger(timeInterval: 3, repeats: false))) { _ in call.resolve(["ok": true]) }
        }
    }
    @objc func bgNow(_ call: CAPPluginCall) { none(call) }
    @objc func status(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().getNotificationSettings { st in call.resolve(["ios": true, "ver": 1, "notif": st.authorizationStatus == .authorized, "bg": false]) }
    }
}
