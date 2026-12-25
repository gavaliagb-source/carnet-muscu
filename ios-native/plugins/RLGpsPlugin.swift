import Foundation
import Capacitor
import CoreLocation

/* GPS du cardio (même module JS « RLGps » qu'Android) : continue écran éteint (mode arrière-plan « location »).
   start({keep}) : démarre (keep = garde le tracé déjà pris) ; pull({from}) → {pts: [[lat, lon, heure ms, précision, altitude|null], …], n, on} ;
   stop() ; status() → {on, perm, ver}. Les positions sont gardées dans un fichier : un iPhone qui ferme l'appli en pleine course ne perd rien. */
@objc(RLGpsPlugin)
public class RLGpsPlugin: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate {
    public let identifier = "RLGpsPlugin"
    public let jsName = "RLGps"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pull", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise)
    ]
    private var lm: CLLocationManager?
    private var pts: [[Any]] = []
    private var on = false
    private var waiting: CAPPluginCall?
    private let lock = NSLock()
    private var file: URL { return FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("rl-gps.json") }

    private func loadPts() { if let d = try? Data(contentsOf: file), let a = try? JSONSerialization.jsonObject(with: d) as? [[Any]] { pts = a } }
    private func keep() { if let d = try? JSONSerialization.data(withJSONObject: pts) { try? FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true); try? d.write(to: file) } }
    private func perm() -> CLAuthorizationStatus { return lm?.authorizationStatus ?? CLLocationManager().authorizationStatus }
    private func allowed(_ s: CLAuthorizationStatus) -> Bool { return s == .authorizedWhenInUse || s == .authorizedAlways }

    @objc func start(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if self.lm == nil { let m = CLLocationManager(); m.delegate = self; m.desiredAccuracy = kCLLocationAccuracyBest; m.distanceFilter = 3; m.activityType = .fitness; m.pausesLocationUpdatesAutomatically = false; self.lm = m }
            self.lock.lock(); if call.getBool("keep", false) { self.loadPts() } else { self.pts = []; self.keep() }; self.lock.unlock()
            let s = self.perm()
            if s == .notDetermined { self.waiting = call; self.lm!.requestWhenInUseAuthorization(); return }
            self.go(call, s)
        }
    }
    private func go(_ call: CAPPluginCall, _ s: CLAuthorizationStatus) {
        guard allowed(s), let m = lm else { call.resolve(["ok": false, "err": "perm"]); return }
        m.allowsBackgroundLocationUpdates = true
        m.showsBackgroundLocationIndicator = true
        m.startUpdatingLocation(); on = true
        call.resolve(["ok": true, "ver": 1])
    }
    public func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        guard let c = waiting else { return }
        let s = manager.authorizationStatus; if s == .notDetermined { return }
        waiting = nil; go(c, s)
    }
    public func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        lock.lock()
        for l in locations where l.horizontalAccuracy >= 0 && l.horizontalAccuracy < 100 {
            pts.append([l.coordinate.latitude, l.coordinate.longitude, Int64(l.timestamp.timeIntervalSince1970 * 1000), l.horizontalAccuracy, (l.verticalAccuracy >= 0 ? (l.altitude as Any) : (NSNull() as Any))])
        }
        if pts.count % 10 == 0 { keep() }
        lock.unlock()
    }
    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.lm?.stopUpdatingLocation(); self.lm?.allowsBackgroundLocationUpdates = false; self.on = false
            self.lock.lock(); try? FileManager.default.removeItem(at: self.file); self.lock.unlock(); call.resolve(["ok": true]) }
    }
    @objc func pull(_ call: CAPPluginCall) {
        lock.lock(); if pts.isEmpty && !on { loadPts() }
        let from = max(0, min(call.getInt("from") ?? 0, pts.count)), part = Array(pts[from...]); let n = pts.count; lock.unlock()
        call.resolve(["pts": part, "n": n, "on": on])
    }
    @objc func status(_ call: CAPPluginCall) { call.resolve(["on": on, "perm": allowed(perm()), "ver": 1]) }
}
