package app.runelift

import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.DistanceRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.RestingHeartRateRecord
import androidx.health.connect.client.records.HeartRateVariabilityRmssdRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.records.Record
import androidx.health.connect.client.records.NutritionRecord
import androidx.health.connect.client.records.MealType
import androidx.health.connect.client.units.Mass
import androidx.health.connect.client.records.TotalCaloriesBurnedRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.health.connect.client.units.Energy
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.ZoneId

/* Pont Runelift <-> Health Connect : envoie les séances (et leurs calories) et lit le poids. */
/* Audit du 2026-12-25 (B6) : une date mal formée refuse l'appel au lieu de fermer l'appli (Capacitor relance en erreur fatale toute exception d'un plugin). */
private fun PluginCall.instant(key: String): Instant? {
    val s = getString(key) ?: run { reject(key); return null }
    return try { Instant.parse(s) } catch (e: Exception) { reject("$key: date invalide"); null }
}

@CapacitorPlugin(name = "RLHealth")
class RLHealthPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val contract = PermissionController.createRequestPermissionResultContract()
    private val pWorkout = HealthPermission.getWritePermission(ExerciseSessionRecord::class)
    private val pKcal = HealthPermission.getWritePermission(ActiveCaloriesBurnedRecord::class)
    private val pWeight = HealthPermission.getReadPermission(WeightRecord::class)
    private val pHr = HealthPermission.getReadPermission(HeartRateRecord::class)
    private val pHrW = HealthPermission.getWritePermission(HeartRateRecord::class)
    private val pTcal = HealthPermission.getWritePermission(TotalCaloriesBurnedRecord::class)
    private val pSteps = HealthPermission.getReadPermission(StepsRecord::class)
    private val pSleep = HealthPermission.getReadPermission(SleepSessionRecord::class)
    private val pRhr = HealthPermission.getReadPermission(RestingHeartRateRecord::class)
    private val pHrv = HealthPermission.getReadPermission(HeartRateVariabilityRmssdRecord::class)
    private val pExR = HealthPermission.getReadPermission(ExerciseSessionRecord::class)
    private val pDist = HealthPermission.getReadPermission(DistanceRecord::class)
    private val pAcalR = HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class)
    private val pNut = HealthPermission.getWritePermission(NutritionRecord::class) // 12.169.0 : repas du journal alimentaire
    private val perms = setOf(pWorkout, pKcal, pWeight, pHr, pHrW, pTcal, pSteps, pSleep, pRhr, pHrv, pExR, pDist, pAcalR, pNut)

    private fun sdk() = HealthConnectClient.getSdkStatus(context)
    private fun client() = HealthConnectClient.getOrCreate(context)

    private fun PluginCall.safe(block: suspend PluginCall.() -> Unit) {
        val c = this
        scope.launch {
            try { c.block() } catch (e: CancellationException) { throw e } catch (e: Throwable) { c.reject(e.message ?: e.toString()) }
        }
    }

    private fun grantedJs(g: Set<String>): JSArray {
        val a = JSArray()
        if (pWorkout in g) a.put("workout")
        if (pKcal in g) a.put("calories")
        if (pWeight in g) a.put("weight")
        if (pHr in g) a.put("heart")
        if (pHrW in g) a.put("heartw")
        if (pTcal in g) a.put("tcal")
        if (pSteps in g) a.put("steps")
        if (pSleep in g) a.put("sleep")
        if (pRhr in g) a.put("rhr")
        if (pHrv in g) a.put("hrv")
        if (pExR in g) a.put("exr")
        if (pDist in g) a.put("dist")
        if (pNut in g) a.put("nut")
        return a
    }

    @PluginMethod
    fun status(call: PluginCall) {
        val s = sdk()
        val r = JSObject()
        r.put("available", s == HealthConnectClient.SDK_AVAILABLE)
        r.put("ver", 8) // 8 = + pas de chaque source prise seule (readSteps, src) ; 7 = + repas (alimentation) ; // 6 = + séances des autres applis (Samsung Health, Garmin…), distance et calories actives // 3 = + pouls et calories totales, 4 = + pas, 5 = + sommeil, pouls au repos, VFC
        r.put("reason", when (s) {
            HealthConnectClient.SDK_AVAILABLE -> "ok"
            HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "update"
            else -> "missing"
        })
        if (s != HealthConnectClient.SDK_AVAILABLE) { r.put("granted", JSArray()); call.resolve(r); return }
        call.safe { r.put("granted", grantedJs(client().permissionController.getGrantedPermissions())); resolve(r) }
    }

    @PluginMethod
    fun request(call: PluginCall) {
        if (sdk() != HealthConnectClient.SDK_AVAILABLE) { call.reject("unavailable"); return }
        call.safe {
            val g = client().permissionController.getGrantedPermissions()
            if (g.containsAll(perms)) { resolve(JSObject().put("granted", grantedJs(g))); return@safe }
            startActivityForResult(this, contract.createIntent(context, perms), "permDone")
        }
    }

    @ActivityCallback
    private fun permDone(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        call.safe { resolve(JSObject().put("granted", grantedJs(client().permissionController.getGrantedPermissions()))) }
    }

    @PluginMethod
    fun saveWorkout(call: PluginCall) {
        if (sdk() != HealthConnectClient.SDK_AVAILABLE) { call.reject("unavailable"); return }
        val id = call.getString("id") ?: run { call.reject("id"); return }
        val start = call.instant("start") ?: return
        var end = call.instant("end") ?: return
        if (!end.isAfter(start)) end = start.plusSeconds(60)
        val title = call.getString("title")
        val kcal = call.getDouble("kcal") ?: 0.0
        val bpm = call.getArray("bpm") // [[secondes depuis le début, bpm], ...] mesurés par la montre
        call.safe {
            val c = client()
            val g = c.permissionController.getGrantedPermissions()
            val rules = ZoneId.systemDefault().rules
            val so = rules.getOffset(start)
            val eo = rules.getOffset(end)
            val recs = mutableListOf<Record>()
            if (pWorkout in g) recs.add(ExerciseSessionRecord(
                startTime = start, startZoneOffset = so, endTime = end, endZoneOffset = eo,
                metadata = Metadata.manualEntry(clientRecordId = "rl-w-$id", clientRecordVersion = 2L),
                exerciseType = ExerciseSessionRecord.EXERCISE_TYPE_WEIGHTLIFTING, // Samsung Health affiche « Musculation » (l'entraînement de force y devient « Autre entraînement »)
                title = title))
            if (kcal > 0 && pKcal in g) recs.add(ActiveCaloriesBurnedRecord(
                startTime = start, startZoneOffset = so, endTime = end, endZoneOffset = eo,
                energy = Energy.kilocalories(kcal),
                metadata = Metadata.manualEntry(clientRecordId = "rl-c-$id", clientRecordVersion = 2L)))
            if (kcal > 0 && pTcal in g) recs.add(TotalCaloriesBurnedRecord(
                startTime = start, startZoneOffset = so, endTime = end, endZoneOffset = eo,
                energy = Energy.kilocalories(kcal),
                metadata = Metadata.manualEntry(clientRecordId = "rl-t-$id", clientRecordVersion = 2L)))
            if (bpm != null && bpm.length() > 0 && pHrW in g) {
                val samples = mutableListOf<HeartRateRecord.Sample>()
                for (i in 0 until bpm.length()) {
                    try {
                        val p = bpm.getJSONArray(i)
                        val t = start.plusSeconds(p.getLong(0)); val b = p.getLong(1)
                        if (b in 26..249 && !t.isAfter(end) && !t.isBefore(start)) samples.add(HeartRateRecord.Sample(time = t, beatsPerMinute = b))
                    } catch (x: Exception) {}
                }
                if (samples.isNotEmpty()) recs.add(HeartRateRecord(
                    startTime = samples.first().time, startZoneOffset = so,
                    endTime = samples.last().time.plusSeconds(1), endZoneOffset = eo,
                    samples = samples.take(2500),
                    metadata = Metadata.manualEntry(clientRecordId = "rl-h-$id", clientRecordVersion = 2L)))
            }
            if (recs.isEmpty()) { reject("no_permission"); return@safe }
            c.insertRecords(recs)
            resolve(JSObject().put("ok", true).put("count", recs.size))
        }
    }

    /* 12.169.0 : repas du journal alimentaire → Health Connect. Un enregistrement par repas et par jour (clientRecordId « rl-n-<jour>-<repas> »,
       version = horodatage : un repas changé remplace l'ancien). del = repas vidés à effacer. */
    @PluginMethod
    fun saveNutrition(call: PluginCall) {
        if (sdk() != HealthConnectClient.SDK_AVAILABLE) { call.reject("unavailable"); return }
        val meals = call.getArray("meals") ?: com.getcapacitor.JSArray()
        val del = call.getArray("del") ?: com.getcapacitor.JSArray()
        val ver = call.getLong("v") ?: System.currentTimeMillis()
        call.safe {
            val c = client()
            if (pNut !in c.permissionController.getGrantedPermissions()) { reject("no_permission"); return@safe }
            val rules = ZoneId.systemDefault().rules
            val recs = mutableListOf<Record>()
            for (i in 0 until meals.length()) {
                try {
                    val m = meals.getJSONObject(i)
                    val start = Instant.parse(m.getString("start")); var end = Instant.parse(m.getString("end"))
                    if (!end.isAfter(start)) end = start.plusSeconds(60)
                    fun g(k: String): Double? = if (m.has(k) && !m.isNull(k)) m.getDouble(k).takeIf { it >= 0 } else null
                    recs.add(NutritionRecord(
                        startTime = start, startZoneOffset = rules.getOffset(start), endTime = end, endZoneOffset = rules.getOffset(end),
                        energy = g("kcal")?.let { Energy.kilocalories(it) },
                        protein = g("p")?.let { Mass.grams(it) }, totalCarbohydrate = g("c")?.let { Mass.grams(it) }, totalFat = g("f")?.let { Mass.grams(it) },
                        dietaryFiber = g("fi")?.let { Mass.grams(it) }, sugar = g("su")?.let { Mass.grams(it) }, sodium = g("na")?.let { Mass.grams(it / 1000.0) },
                        name = m.optString("name").take(100).ifEmpty { null },
                        mealType = when (m.optInt("mt", 0)) { 1 -> MealType.MEAL_TYPE_BREAKFAST; 2 -> MealType.MEAL_TYPE_LUNCH; 3 -> MealType.MEAL_TYPE_DINNER; 4 -> MealType.MEAL_TYPE_SNACK; else -> MealType.MEAL_TYPE_UNKNOWN },
                        metadata = Metadata.manualEntry(clientRecordId = "rl-n-" + m.getString("key"), clientRecordVersion = ver)))
                } catch (x: Exception) {}
            }
            val ids = mutableListOf<String>(); for (i in 0 until del.length()) { try { ids.add("rl-n-" + del.getString(i)) } catch (x: Exception) {} }
            if (ids.isNotEmpty()) try { c.deleteRecords(NutritionRecord::class, emptyList(), ids) } catch (x: Exception) {}
            if (recs.isNotEmpty()) c.insertRecords(recs)
            resolve(JSObject().put("ok", true).put("count", recs.size).put("del", ids.size))
        }
    }

    @PluginMethod
    fun readWeight(call: PluginCall) {
        if (sdk() != HealthConnectClient.SDK_AVAILABLE) { call.reject("unavailable"); return }
        val days = (call.getInt("days") ?: 30).toLong()
        call.safe {
            val c = client()
            if (pWeight !in c.permissionController.getGrantedPermissions()) { reject("no_permission"); return@safe }
            val res = c.readRecords(ReadRecordsRequest(WeightRecord::class, TimeRangeFilter.after(Instant.now().minusSeconds(days * 86400))))
            val a = JSArray()
            for (w in res.records) {
                if (w.metadata.dataOrigin.packageName == context.packageName) continue
                a.put(JSObject().put("t", w.time.toString()).put("kg", w.weight.inKilograms))
            }
            resolve(JSObject().put("items", a))
        }
    }

    @PluginMethod
    fun readHeartRate(call: PluginCall) {
        if (sdk() != HealthConnectClient.SDK_AVAILABLE) { call.reject("unavailable"); return }
        val start = call.instant("start") ?: return
        val end = call.instant("end") ?: return
        call.safe {
            val c = client()
            if (pHr !in c.permissionController.getGrantedPermissions()) { reject("no_permission"); return@safe }
            val a = JSArray()
            var token: String? = null
            do {
                val res = c.readRecords(ReadRecordsRequest(HeartRateRecord::class, TimeRangeFilter.between(start, end), pageSize = 1000, pageToken = token))
                for (r in res.records) for (x in r.samples) {
                    if (x.time.isBefore(start) || x.time.isAfter(end)) continue
                    a.put(JSObject().put("t", x.time.toString()).put("bpm", x.beatsPerMinute))
                }
                token = res.pageToken
            } while (token != null && a.length() < 20000)
            resolve(JSObject().put("items", a))
        }
    }

    /* Pas faits entre start et end.
       « steps » : le total de Health Connect, toutes sources confondues (il retire les doublons selon l'ordre de priorité réglé par le joueur).
       « src » (ver 8, 27 déc. 2026) : le total de chaque source prise seule, [{p: nom du paquet, n: pas}]. Le site garde la plus grande.
       Pourquoi : Samsung Health écrit les pas du jour d'un seul bloc de 0 h 00 à 23 h 59 et Health Connect compte aussi ceux du téléphone, par petits bouts.
       Si le téléphone passe avant Samsung Health dans la priorité, le total additionne presque les deux (7 928 au lieu de 4 790 chez le propriétaire) ;
       une seule source à la fois, comme le font les autres applis, ne peut pas compter deux fois. */
    @PluginMethod
    fun readSteps(call: PluginCall) {
        if (sdk() != HealthConnectClient.SDK_AVAILABLE) { call.reject("unavailable"); return }
        val start = call.instant("start") ?: return
        val end = call.instant("end") ?: return
        call.safe {
            val c = client()
            if (pSteps !in c.permissionController.getGrantedPermissions()) { reject("no_permission"); return@safe }
            val tr = TimeRangeFilter.between(start, end)
            val r = c.aggregate(AggregateRequest(setOf(StepsRecord.COUNT_TOTAL), tr))
            val src = JSArray()
            for (o in r.dataOrigins) {
                val n = try { c.aggregate(AggregateRequest(setOf(StepsRecord.COUNT_TOTAL), tr, setOf(o)))[StepsRecord.COUNT_TOTAL] ?: 0L }
                    catch (e: CancellationException) { throw e } catch (e: Exception) { continue }
                src.put(JSObject().put("p", o.packageName).put("n", n))
            }
            resolve(JSObject().put("steps", r[StepsRecord.COUNT_TOTAL] ?: 0L).put("src", src))
        }
    }

    /* Récupération : sommeil (avec les phases), pouls au repos et VFC entre start et end. Chaque partie seulement si elle est autorisée. */
    @PluginMethod
    fun readRecovery(call: PluginCall) {
        if (sdk() != HealthConnectClient.SDK_AVAILABLE) { call.reject("unavailable"); return }
        val start = call.instant("start") ?: return
        val end = call.instant("end") ?: return
        call.safe {
            val c = client(); val g = c.permissionController.getGrantedPermissions(); val tr = TimeRangeFilter.between(start, end)
            val sl = JSArray(); val rh = JSArray(); val hv = JSArray()
            if (pSleep in g) for (r in c.readRecords(ReadRecordsRequest(SleepSessionRecord::class, tr, pageSize = 100)).records) {
                val st = JSArray(); for (x in r.stages) st.put(JSObject().put("k", x.stage).put("s", x.startTime.toString()).put("e", x.endTime.toString()))
                sl.put(JSObject().put("s", r.startTime.toString()).put("e", r.endTime.toString()).put("st", st).put("src", r.metadata.dataOrigin.packageName))
            }
            if (pRhr in g) for (r in c.readRecords(ReadRecordsRequest(RestingHeartRateRecord::class, tr, pageSize = 200)).records) rh.put(JSObject().put("t", r.time.toString()).put("bpm", r.beatsPerMinute))
            if (pHrv in g) for (r in c.readRecords(ReadRecordsRequest(HeartRateVariabilityRmssdRecord::class, tr, pageSize = 1000)).records) hv.put(JSObject().put("t", r.time.toString()).put("ms", r.heartRateVariabilityMillis))
            resolve(JSObject().put("sleep", sl).put("rhr", rh).put("hrv", hv))
        }
    }

    /* Séances enregistrées par les autres applis (Samsung Health, Garmin Connect, Fitbit…) : type, heure, distance, calories actives, pouls moyen */
    @PluginMethod
    fun readExercise(call: PluginCall) {
        if (sdk() != HealthConnectClient.SDK_AVAILABLE) { call.reject("unavailable"); return }
        val start = call.instant("start") ?: return
        val end = call.instant("end") ?: return
        call.safe {
            val c = client(); val g = c.permissionController.getGrantedPermissions()
            if (pExR !in g) { reject("no_permission"); return@safe }
            val a = JSArray()
            for (r in c.readRecords(ReadRecordsRequest(ExerciseSessionRecord::class, TimeRangeFilter.between(start, end), pageSize = 100)).records) {
                if (r.metadata.dataOrigin.packageName == context.packageName) continue
                val tr = TimeRangeFilter.between(r.startTime, r.endTime)
                var m = 0.0; var kc = 0.0; var bpm = 0L
                try { if (pDist in g) m = c.aggregate(AggregateRequest(setOf(DistanceRecord.DISTANCE_TOTAL), tr))[DistanceRecord.DISTANCE_TOTAL]?.inMeters ?: 0.0 } catch (e: Exception) {}
                try { if (pAcalR in g) kc = c.aggregate(AggregateRequest(setOf(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL), tr))[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.inKilocalories ?: 0.0 } catch (e: Exception) {}
                try { if (pHr in g) bpm = c.aggregate(AggregateRequest(setOf(HeartRateRecord.BPM_AVG), tr))[HeartRateRecord.BPM_AVG] ?: 0L } catch (e: Exception) {}
                a.put(JSObject().put("id", r.metadata.id).put("ty", r.exerciseType).put("ti", r.title ?: "").put("s", r.startTime.toString()).put("e", r.endTime.toString())
                    .put("src", r.metadata.dataOrigin.packageName).put("m", m).put("kc", kc).put("bpm", bpm))
            }
            resolve(JSObject().put("items", a))
        }
    }

    @PluginMethod
    fun openSettings(call: PluginCall) {
        try {
            val i = android.content.Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS)
            i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(i)
            call.resolve()
        } catch (e: Exception) {
            try {
                val i = android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse("market://details?id=com.google.android.apps.healthdata"))
                i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(i)
                call.resolve()
            } catch (e2: Exception) { call.reject(e2.message ?: "error") }
        }
    }
}
