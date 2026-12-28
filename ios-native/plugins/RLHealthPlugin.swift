import Foundation
import Capacitor
import HealthKit
import UIKit

/* Apple Santé (HealthKit) pour Runelift. Même module JS que Health Connect sur Android (« RLHealth ») et mêmes réponses,
   pour que le site n'ait rien à changer : status, request, saveWorkout, saveNutrition, readWeight, readHeartRate, readSteps,
   readRecovery, readExercise, openSettings.
   Apple ne dit jamais si une LECTURE est permise (vie privée) : après la demande, on considère les lectures comme accordées
   (UserDefaults « rlHkAsked ») ; une lecture refusée renvoie simplement une liste vide. */
@objc(RLHealthPlugin)
public class RLHealthPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RLHealthPlugin"
    public let jsName = "RLHealth"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "request", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveWorkout", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveNutrition", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readWeight", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readHeartRate", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readSteps", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readRecovery", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readExercise", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openSettings", returnType: CAPPluginReturnPromise)
    ]
    private let store = HKHealthStore()
    private let asked = "rlHkAsked"
    private let iso: ISO8601DateFormatter = { let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]; return f }()
    private let isoPlain: ISO8601DateFormatter = { let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime]; return f }()

    private func q(_ id: HKQuantityTypeIdentifier) -> HKQuantityType { return HKQuantityType.quantityType(forIdentifier: id)! }
    private var sleepType: HKCategoryType { return HKCategoryType.categoryType(forIdentifier: .sleepAnalysis)! }
    private var nutTypes: [HKQuantityType] { return [q(.dietaryEnergyConsumed), q(.dietaryProtein), q(.dietaryCarbohydrates), q(.dietaryFatTotal), q(.dietaryFiber), q(.dietarySugar), q(.dietarySodium)] }
    private var writeTypes: Set<HKSampleType> { return Set<HKSampleType>([HKObjectType.workoutType(), q(.activeEnergyBurned), q(.heartRate)] + nutTypes) }
    private var readTypes: Set<HKObjectType> {
        return Set<HKObjectType>([HKObjectType.workoutType(), q(.bodyMass), q(.heartRate), q(.restingHeartRate), q(.heartRateVariabilitySDNN), q(.stepCount),
                                  q(.distanceWalkingRunning), q(.distanceCycling), q(.activeEnergyBurned), sleepType])
    }
    private func date(_ call: CAPPluginCall, _ key: String) -> Date? {
        guard let s = call.getString(key) else { call.reject(key); return nil }
        if let d = iso.date(from: s) ?? isoPlain.date(from: s) { return d }
        call.reject(key); return nil
    }
    private func str(_ d: Date) -> String { return iso.string(from: d) }

    /* Liste « granted » au format d'Android : workout, calories, weight, heart, heartw, tcal, steps, sleep, rhr, hrv, exr, dist, nut */
    private func granted() -> [String] {
        var a: [String] = []
        let w = { (t: HKObjectType) in self.store.authorizationStatus(for: t) == .sharingAuthorized }
        if w(HKObjectType.workoutType()) { a.append("workout") }
        if w(q(.activeEnergyBurned)) { a += ["calories", "tcal"] }
        if w(q(.heartRate)) { a.append("heartw") }
        if w(q(.dietaryEnergyConsumed)) { a.append("nut") }
        if UserDefaults.standard.bool(forKey: asked) { a += ["weight", "heart", "steps", "sleep", "rhr", "hrv", "exr", "dist"] }
        return a
    }

    @objc func status(_ call: CAPPluginCall) {
        let ok = HKHealthStore.isHealthDataAvailable()
        let g: [String] = ok ? granted() : []
        call.resolve(["available": ok, "ver": 8, "reason": ok ? "ok" : "missing", "granted": g, "apple": true])
    }

    @objc func request(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else { call.reject("unavailable"); return }
        store.requestAuthorization(toShare: writeTypes, read: readTypes) { ok, err in
            if ok { UserDefaults.standard.set(true, forKey: self.asked) }
            if let e = err { call.reject(e.localizedDescription); return }
            call.resolve(["granted": self.granted()])
        }
    }

    /* Séance de musculation (ou cardio) : séance + calories actives + pouls mesuré. Identifiant Runelift gardé dans les métadonnées :
       une séance déjà enregistrée est remplacée, jamais doublée. */
    @objc func saveWorkout(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else { call.reject("unavailable"); return }
        guard let id = call.getString("id") else { call.reject("id"); return }
        guard let start = date(call, "start"), var end = date(call, "end") else { return }
        if end <= start { end = start.addingTimeInterval(60) }
        let kcal = call.getDouble("kcal") ?? 0
        let bpm = call.getArray("bpm") ?? []
        let title = call.getString("title") ?? "Runelift"
        let rid = "rl-w-" + id
        let pred = HKQuery.predicateForObjects(withMetadataKey: HKMetadataKeySyncIdentifier, allowedValues: [rid])
        store.deleteObjects(of: HKObjectType.workoutType(), predicate: pred) { _, _, _ in
            let cfg = HKWorkoutConfiguration(); cfg.activityType = .traditionalStrengthTraining
            let b = HKWorkoutBuilder(healthStore: self.store, configuration: cfg, device: .local())
            b.beginCollection(withStart: start) { _, _ in
                var samples: [HKSample] = []
                if kcal > 0 && self.store.authorizationStatus(for: self.q(.activeEnergyBurned)) == .sharingAuthorized {
                    samples.append(HKQuantitySample(type: self.q(.activeEnergyBurned), quantity: HKQuantity(unit: .kilocalorie(), doubleValue: kcal), start: start, end: end))
                }
                if self.store.authorizationStatus(for: self.q(.heartRate)) == .sharingAuthorized {
                    let u = HKUnit.count().unitDivided(by: .minute())
                    for p in bpm.prefix(2500) {
                        guard let a = p as? [Any], a.count >= 2, let s = (a[0] as? NSNumber)?.doubleValue, let v = (a[1] as? NSNumber)?.doubleValue, v > 25, v < 250 else { continue }
                        let t = start.addingTimeInterval(s); if t > end { continue }
                        samples.append(HKQuantitySample(type: self.q(.heartRate), quantity: HKQuantity(unit: u, doubleValue: v), start: t, end: t))
                    }
                }
                let finish = {
                    b.endCollection(withEnd: end) { _, _ in
                        b.addMetadata([HKMetadataKeySyncIdentifier: rid, HKMetadataKeySyncVersion: 2, "RLTitle": title]) { _, _ in
                            b.finishWorkout { w, err in
                                if let e = err { call.reject(e.localizedDescription); return }
                                call.resolve(["ok": w != nil, "count": 1 + samples.count])
                            }
                        }
                    }
                }
                if samples.isEmpty { finish() } else { b.add(samples) { _, _ in finish() } }
            }
        }
    }

    /* Repas du journal alimentaire : un groupe d'échantillons par repas (clé « rl-n-<jour>-<repas> ») ; del = repas vidés à effacer. */
    @objc func saveNutrition(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable() else { call.reject("unavailable"); return }
        guard store.authorizationStatus(for: q(.dietaryEnergyConsumed)) == .sharingAuthorized else { call.reject("no_permission"); return }
        let meals = call.getArray("meals") ?? [], del = (call.getArray("del") ?? []).compactMap { $0 as? String }
        var keys = del.map { "rl-n-" + $0 }
        var add: [HKObject] = []
        for m in meals {
            guard let o = m as? [String: Any], let k = o["key"] as? String, let s = o["start"] as? String, let e = o["end"] as? String,
                  let st = iso.date(from: s) ?? isoPlain.date(from: s), var en = iso.date(from: e) ?? isoPlain.date(from: e) else { continue }
            if en <= st { en = st.addingTimeInterval(60) }
            let key = "rl-n-" + k; keys.append(key)
            let meta: [String: Any] = [HKMetadataKeySyncIdentifier: key, HKMetadataKeySyncVersion: Int(Date().timeIntervalSince1970), HKMetadataKeyFoodType: (o["name"] as? String ?? "Runelift").prefix(100).description]
            let v = { (n: String) -> Double? in if let x = (o[n] as? NSNumber)?.doubleValue, x >= 0 { return x }; return nil }
            var parts: [HKQuantitySample] = []
            let addQ = { (t: HKQuantityTypeIdentifier, u: HKUnit, x: Double?) in if let x = x { parts.append(HKQuantitySample(type: self.q(t), quantity: HKQuantity(unit: u, doubleValue: x), start: st, end: en, metadata: [HKMetadataKeyFoodType: meta[HKMetadataKeyFoodType]!])) } }
            addQ(.dietaryEnergyConsumed, .kilocalorie(), v("kcal")); addQ(.dietaryProtein, .gram(), v("p")); addQ(.dietaryCarbohydrates, .gram(), v("c")); addQ(.dietaryFatTotal, .gram(), v("f"))
            addQ(.dietaryFiber, .gram(), v("fi")); addQ(.dietarySugar, .gram(), v("su")); addQ(.dietarySodium, .gramUnit(with: .milli), v("na"))
            if parts.isEmpty { continue }
            add.append(HKCorrelation(type: HKCorrelationType.correlationType(forIdentifier: .food)!, start: st, end: en, objects: Set(parts.map { $0 as HKSample }), metadata: meta))
        }
        let pred = HKQuery.predicateForObjects(withMetadataKey: HKMetadataKeySyncIdentifier, allowedValues: keys)
        let group = DispatchGroup(); for t in nutTypes { group.enter(); store.deleteObjects(of: t, predicate: pred) { _, _, _ in group.leave() } }
        group.notify(queue: .global()) {
            if add.isEmpty { call.resolve(["ok": true, "count": 0, "del": del.count]); return }
            self.store.save(add) { ok, err in
                if let e = err { call.reject(e.localizedDescription); return }
                call.resolve(["ok": ok, "count": add.count, "del": del.count])
            }
        }
    }

    private func samples(_ t: HKSampleType, _ start: Date, _ end: Date, limit: Int = HKObjectQueryNoLimit, _ done: @escaping ([HKSample]) -> Void) {
        let p = HKQuery.predicateForSamples(withStart: start, end: end, options: [])
        let sort = NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)
        store.execute(HKSampleQuery(sampleType: t, predicate: p, limit: limit, sortDescriptors: [sort]) { _, r, _ in done(r ?? []) })
    }
    private func mine(_ s: HKSample) -> Bool { return s.sourceRevision.source.bundleIdentifier == Bundle.main.bundleIdentifier }

    @objc func readWeight(_ call: CAPPluginCall) {
        let days = Double(call.getInt("days") ?? 30)
        samples(q(.bodyMass), Date().addingTimeInterval(-days * 86400), Date()) { r in
            call.resolve(["items": r.compactMap { s -> [String: Any]? in
                guard let x = s as? HKQuantitySample, !self.mine(x) else { return nil }
                return ["t": self.str(x.startDate), "kg": x.quantity.doubleValue(for: .gramUnit(with: .kilo))] }])
        }
    }

    @objc func readHeartRate(_ call: CAPPluginCall) {
        guard let start = date(call, "start"), let end = date(call, "end") else { return }
        let u = HKUnit.count().unitDivided(by: .minute())
        samples(q(.heartRate), start, end) { r in
            call.resolve(["items": r.compactMap { s -> [String: Any]? in guard let x = s as? HKQuantitySample else { return nil }; return ["t": self.str(x.startDate), "bpm": Int(x.quantity.doubleValue(for: u).rounded())] }])
        }
    }

    /* « src » (ver 8, 27 déc. 2026) : sur Android, le total de chaque source prise seule, dont le site garde la plus grande (voir RLHealthPlugin.kt, branche android).
       Apple Santé retire déjà lui-même les doublons entre l'iPhone et l'Apple Watch : la liste reste vide ici et le site garde « steps ». */
    @objc func readSteps(_ call: CAPPluginCall) {
        guard let start = date(call, "start"), let end = date(call, "end") else { return }
        let p = HKQuery.predicateForSamples(withStart: start, end: end, options: [])
        store.execute(HKStatisticsQuery(quantityType: q(.stepCount), quantitySamplePredicate: p, options: .cumulativeSum) { _, st, _ in
            call.resolve(["steps": Int(st?.sumQuantity()?.doubleValue(for: .count()) ?? 0), "src": [[String: Any]]()])
        })
    }

    /* Sommeil (phases au format Health Connect : 1 éveillé, 2 endormi, 4 léger, 5 profond, 6 paradoxal), pouls au repos, VFC */
    @objc func readRecovery(_ call: CAPPluginCall) {
        guard let start = date(call, "start"), let end = date(call, "end") else { return }
        var sl: [[String: Any]] = [], rh: [[String: Any]] = [], hv: [[String: Any]] = []
        let g = DispatchGroup(), bpmU = HKUnit.count().unitDivided(by: .minute())
        g.enter(); samples(sleepType, start, end) { r in
            /* Apple donne des tranches : on les regroupe en nuits (écart de moins de 2 h = même nuit) */
            var cur: [String: Any]? = nil; var st: [[String: Any]] = []; var lastEnd: Date? = nil; var s0: Date? = nil
            func close() { if let c = cur, let a = s0, let b = lastEnd { var o = c; o["s"] = self.str(a); o["e"] = self.str(b); o["st"] = st; sl.append(o) }; cur = nil; st = []; s0 = nil }
            for s in r {
                guard let c = s as? HKCategorySample else { continue }
                var k = 2
                if #available(iOS 16.0, *) {
                    switch c.value { case HKCategoryValueSleepAnalysis.awake.rawValue: k = 1; case HKCategoryValueSleepAnalysis.asleepCore.rawValue: k = 4
                    case HKCategoryValueSleepAnalysis.asleepDeep.rawValue: k = 5; case HKCategoryValueSleepAnalysis.asleepREM.rawValue: k = 6
                    case HKCategoryValueSleepAnalysis.inBed.rawValue: k = 3; default: k = 2 }
                } else { k = c.value == HKCategoryValueSleepAnalysis.inBed.rawValue ? 3 : c.value == HKCategoryValueSleepAnalysis.awake.rawValue ? 1 : 2 }
                if let le = lastEnd, c.startDate.timeIntervalSince(le) > 7200 { close() }
                if cur == nil { let o: [String: Any] = ["src": c.sourceRevision.source.bundleIdentifier]; cur = o; s0 = c.startDate }
                if k != 3 { let one: [String: Any] = ["k": k, "s": self.str(c.startDate), "e": self.str(c.endDate)]; st.append(one) }
                lastEnd = max(lastEnd ?? c.endDate, c.endDate)
            }
            close(); g.leave()
        }
        g.enter(); samples(q(.restingHeartRate), start, end) { r in rh = r.compactMap { s -> [String: Any]? in guard let x = s as? HKQuantitySample else { return nil }; return ["t": self.str(x.startDate), "bpm": Int(x.quantity.doubleValue(for: bpmU).rounded())] }; g.leave() }
        /* Apple mesure la VFC en SDNN (pas en RMSSD comme Health Connect) : même unité (ms), valeurs un peu plus hautes */
        g.enter(); samples(q(.heartRateVariabilitySDNN), start, end) { r in hv = r.compactMap { s -> [String: Any]? in guard let x = s as? HKQuantitySample else { return nil }; return ["t": self.str(x.startDate), "ms": x.quantity.doubleValue(for: .secondUnit(with: .milli)), "sdnn": true] }; g.leave() }
        g.notify(queue: .global()) { call.resolve(["sleep": sl, "rhr": rh, "hrv": hv]) }
    }

    /* Séances des autres applis (Apple Forme, Strava, Garmin…), type au format Health Connect pour que le site les reconnaisse */
    private func hcType(_ t: HKWorkoutActivityType, indoor: Bool) -> Int {
        switch t {
        case .running: return indoor ? 57 : 56
        case .walking: return 79
        case .cycling: return indoor ? 9 : 8
        case .elliptical: return 25
        case .rowing: return 54
        case .stairClimbing, .stairs: return 68
        case .swimming: return 74
        case .hiking: return 37
        case .highIntensityIntervalTraining: return 36
        case .yoga: return 83
        case .traditionalStrengthTraining, .functionalStrengthTraining: return 70
        case .jumpRope: return 46
        /* Sports (27 déc. 2026) : mêmes numéros que Health Connect, pour que le site leur donne les mêmes noms (HCX_T, src/js/cardio/sports.js sur main) */
        case .basketball: return 5
        case .soccer: return 64
        case .tennis: return 76
        case .badminton: return 2
        case .baseball: return 4
        case .softball: return 65
        case .americanFootball: return 28
        case .golf: return 32
        case .hockey: return 38
        case .martialArts, .kickboxing: return 44
        case .boxing: return 11
        case .climbing: return 51
        case .rugby: return 55
        case .snowboarding: return 62
        case .downhillSkiing, .crossCountrySkiing, .snowSports: return 61
        case .skatingSports: return 60
        case .squash: return 66
        case .tableTennis: return 75
        case .volleyball: return 78
        case .cardioDance, .socialDance: return 16
        default: return 0
        }
    }
    @objc func readExercise(_ call: CAPPluginCall) {
        guard let start = date(call, "start"), let end = date(call, "end") else { return }
        samples(HKObjectType.workoutType(), start, end, limit: 100) { r in
            let ws = r.compactMap { $0 as? HKWorkout }.filter { !self.mine($0) }
            let bpmU = HKUnit.count().unitDivided(by: .minute())
            var out: [[String: Any]] = []; let g = DispatchGroup(), lock = NSLock()
            for w in ws {
                g.enter()
                let indoor = (w.metadata?[HKMetadataKeyIndoorWorkout] as? NSNumber)?.boolValue ?? false
                var o: [String: Any] = ["id": w.uuid.uuidString, "ty": self.hcType(w.workoutActivityType, indoor: indoor), "ti": "", "s": self.str(w.startDate), "e": self.str(w.endDate),
                                        "src": w.sourceRevision.source.bundleIdentifier, "m": w.totalDistance?.doubleValue(for: .meter()) ?? 0, "kc": w.totalEnergyBurned?.doubleValue(for: .kilocalorie()) ?? 0, "bpm": 0]
                let p = HKQuery.predicateForSamples(withStart: w.startDate, end: w.endDate, options: [])
                self.store.execute(HKStatisticsQuery(quantityType: self.q(.heartRate), quantitySamplePredicate: p, options: .discreteAverage) { _, st, _ in
                    o["bpm"] = Int(st?.averageQuantity()?.doubleValue(for: bpmU).rounded() ?? 0)
                    lock.lock(); out.append(o); lock.unlock(); g.leave()
                })
            }
            g.notify(queue: .global()) { call.resolve(["items": out]) }
        }
    }

    /* Réglages de Runelift (Santé > Accès aux données se règle dans l'appli Santé : Apple ne permet pas d'y aller directement) */
    @objc func openSettings(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let u = URL(string: "x-apple-health://"), UIApplication.shared.canOpenURL(u) { UIApplication.shared.open(u) }
            else if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) }
            call.resolve()
        }
    }
}
