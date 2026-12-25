package app.runelift.wear

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import org.json.JSONObject
import androidx.health.services.client.ExerciseUpdateCallback
import androidx.health.services.client.HealthServices
import androidx.health.services.client.data.Availability
import androidx.health.services.client.data.DataType
import androidx.health.services.client.data.ExerciseConfig
import androidx.health.services.client.data.ExerciseLapSummary
import androidx.health.services.client.data.ExerciseType
import androidx.health.services.client.data.ExerciseUpdate

/* Pendant la séance : mesure le cardio, l'envoie au téléphone et fait vibrer à la fin du repos, écran éteint compris. */
class HrService : Service(), SensorEventListener {
    companion object { @JvmStatic var idle = false; @JvmStatic var running = false } // arrêté après 30 min sans série ni pas : la prochaine série le relance
    private var lastAct = System.currentTimeMillis()
    private var lastRe = 0L
    private var hrOn = false
    private var sm: SensorManager? = null
    private var wl: PowerManager.WakeLock? = null
    private val h = Handler(Looper.getMainLooper())
    private var lastSent = 0L
    private var stBase = -1f
    private var stT0 = 0L
    private var stLast = -1
    private var stSent = 0L
    private var fl = 0
    // Health Services : comme Samsung Health, la montre suit l'exercice et compte les pas même écran éteint.
    private var hsT0 = 0L
    private var hsOn = false
    private var nUp = 0
    private val hsCb = object : ExerciseUpdateCallback {
        override fun onExerciseUpdateReceived(update: ExerciseUpdate) {
            if (++nUp <= 3 || nUp % 20 == 0) android.util.Log.i("RLSTEP", "maj #$nUp etat=${try { update.exerciseStateInfo.state.name } catch (e: Throwable) { "?" }} types=${try { update.latestMetrics.dataTypes.joinToString { it.name } } catch (e: Throwable) { e.toString() }}")
            try { update.latestMetrics.getData(DataType.HEART_RATE_BPM).lastOrNull()?.value?.let { hrHs(it.toInt()) } } catch (e: Throwable) { android.util.Log.i("RLSTEP", "err pouls $e") }
            val n = try { update.latestMetrics.getData(DataType.STEPS_TOTAL)?.total } catch (e: Throwable) { null }
            if (n != null) { stepsHs(n.toInt()); spHs(update); return }
            // Plan B : certaines montres donnent les pas par intervalle au lieu du total
            val d = try { update.latestMetrics.getData(DataType.STEPS).sumOf { it.value } } catch (e: Throwable) { 0L }
            if (d > 0) { hsAcc += d; stepsHs(hsAcc.toInt()) }
            spHs(update)
        }
        override fun onLapSummaryReceived(lapSummary: ExerciseLapSummary) {}
        override fun onRegistered() { android.util.Log.i("RLSTEP", "rappel enregistré") }
        override fun onRegistrationFailed(throwable: Throwable) { hsOn = false; dbg("suivi refusé : " + (throwable.message ?: "").take(100)) }
        override fun onAvailabilityChanged(dataType: DataType<*, *>, availability: Availability) { android.util.Log.i("RLSTEP", "dispo ${dataType.name} $availability") }
    }
    private val tick = object : Runnable {
        override fun run() {
            WS.checkRest(this@HrService)
            // Le verrou d'éveil expire après 3 h : repris tant que le service tourne (il s'arrête seul après 30 min sans série), sinon la fin du repos tarderait
            try { if (wl?.isHeld == false) wl?.acquire(3 * 60 * 60 * 1000L) } catch (e: Exception) {}
            // Écran éteint, la montre garde les pas en réserve : on les réclame toutes les 5 s.
            fl++
            if (WS.cl() != null && fl % 5 == 0) try { sm?.flush(this@HrService) } catch (e: Exception) {}
            try { hsCheck() } catch (e: Throwable) {}
            if (WS.cl() != null) { stepReg(); diag(); WS.cl()?.let { if (it.optInt("st", 0) == 1) stSend(it) } } // envoie le dernier compte même si plus aucun pas n'arrive
            // Écran éteint, Health Services regroupe les données : on les réclame toutes les 10 s.
            if (hsOn && fl % 10 == 0 && scr() == "off") try { HealthServices.getClient(this@HrService).exerciseClient.flushAsync() } catch (e: Throwable) {}
            if (!WS.on()) { stopSelf(); return }
            // Activité : une nouvelle série (un nouveau repos commence) ou un cardio en cours. 30 min sans rien : on arrête le service.
            val now = System.currentTimeMillis()
            val cardio = WS.cl()?.optInt("st", 0) == 1
            if (WS.restEnd != lastRe) { lastRe = WS.restEnd; lastAct = now }
            if (cardio) lastAct = now
            if (now - lastAct > 30 * 60_000L) { idle = true; dbg("arrêt après 30 min sans activité"); stopSelf(); return }
            // Écran éteint et pas de fin de repos dans les 12 s : une vérification toutes les 5 s suffit (batterie)
            val soon = WS.restEnd > now && WS.restEnd - now < 12_000L
            h.postDelayed(this, if (scr() == "off" && !soon && !cardio) 5000 else 1000)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        running = true; try { RbOngoing.sync(this) } catch (e: Exception) {}
        WS.init(this)
        try {
            val nm = getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(NotificationChannel("rl_live", "Runelift", NotificationManager.IMPORTANCE_LOW))
            val pi = PendingIntent.getActivity(this, 0, Intent(this, WatchActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            val nb = NotificationCompat.Builder(this, "rl_live")
                .setSmallIcon(R.drawable.ic_ongoing)
                .setContentTitle("Runelift")
                .setContentText(WS.t("Séance en cours", "Workout in progress"))
                .setCategory(NotificationCompat.CATEGORY_WORKOUT)
                .setOngoing(true)
                .setContentIntent(pi)
            // Icône Runelift en bas du cadran tant que la séance est en cours (comme Hevy).
            try {
                val status = androidx.wear.ongoing.Status.Builder()
                    .addTemplate("#t#")
                    .addPart("t", androidx.wear.ongoing.Status.StopwatchPart(android.os.SystemClock.elapsedRealtime() - WS.elapsedMs()))
                    .build()
                androidx.wear.ongoing.OngoingActivity.Builder(applicationContext, 7, nb)
                    .setStaticIcon(R.drawable.ic_ongoing)
                    .setTouchIntent(pi)
                    .setStatus(status)
                    .build()
                    .apply(applicationContext)
            } catch (e: Exception) {}
            val n = nb.build()
            ServiceCompat.startForeground(this, 7, n, if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH else 0)
        } catch (e: Exception) { stopSelf(); return }
        try {
            sm = getSystemService(SENSOR_SERVICE) as SensorManager
            idle = false; hrSensor(true)
            // Pas (cardio sur tapis) : le téléphone en déduit la distance et la vitesse.
            stepReg()
        } catch (e: Exception) {}
        try {
            wl = (getSystemService(POWER_SERVICE) as PowerManager).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "runelift:workout")
            wl?.acquire(3 * 60 * 60 * 1000L)
        } catch (e: Exception) {}
        h.post(tick)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int = START_NOT_STICKY

    override fun onSensorChanged(ev: SensorEvent) {
        if (ev.sensor.type == Sensor.TYPE_STEP_COUNTER && ev.values.isNotEmpty()) { steps(ev.values[0]); return }
        if (ev.sensor.type == Sensor.TYPE_STEP_DETECTOR) { val c = WS.cl() ?: return; if (c.optLong("t0") != detT0) stSend(c); detN++; stSend(c); return }
        if (ev.sensor.type != Sensor.TYPE_HEART_RATE || ev.values.isEmpty()) return
        val b = ev.values[0].toInt()
        if (b < 30 || b > 230) return
        val now = System.currentTimeMillis()
        WS.bpm = b; WS.bpmT = now; WS.changed()
        if (now - lastSent >= 5000) {
            lastSent = now
            WS.hr(this, b, now)
        }
    }

    private var snReg = 0 // 0 = pas encore, 1 = branché, -1 = la montre n'a pas de capteur de pas
    private fun actOk() = Build.VERSION.SDK_INT < 29 || checkSelfPermission(android.Manifest.permission.ACTIVITY_RECOGNITION) == android.content.pm.PackageManager.PERMISSION_GRANTED
    // Version « réveil » si la montre l'a : les pas arrivent même écran éteint. Rebranché si la permission arrive pendant le cardio.
    private fun stepReg() {
        if (snReg != 0 || !actOk()) return
        try { val sn = sm?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER, true) ?: sm?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
            snReg = if (sn != null && sm?.registerListener(this, sn, SensorManager.SENSOR_DELAY_NORMAL, 0) == true) 1 else -1 } catch (e: Throwable) { snReg = -1 }
        try { (sm?.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR, true) ?: sm?.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR))?.let { sm?.registerListener(this, it, SensorManager.SENSOR_DELAY_FASTEST, 0) } } catch (e: Throwable) {}
    }
    // Diagnostic affiché sur l'écran de cardio du téléphone : quel compteur marche, et combien il a compté
    private var lastErr = ""; private var diagT = 0L
    private fun diag() {
        val c = WS.cl() ?: return; if (c.optInt("st", 0) != 1) return
        val now = System.currentTimeMillis(); if (now - diagT < 10_000) return; diagT = now
        val fr = WS.t("a", "b") == "a"
        val m = if (!actOk()) (if (fr) "permission Activité physique refusée : Paramètres de la montre → Applis → Runelift → Autorisations" else "Physical activity permission denied: watch Settings → Apps → Runelift → Permissions")
            else (if (fr) "suivi ${if (hsOn) "actif $hsN" else "inactif"} · capteur ${when (snReg) { 1 -> "$snN"; -1 -> "absent"; else -> "en attente" }}" else "tracking ${if (hsOn) "on $hsN" else "off"} · sensor ${when (snReg) { 1 -> "$snN"; -1 -> "missing"; else -> "waiting" }}") + (if (lastErr.isNotEmpty()) " · $lastErr" else "")
        try { WS.send(this, JSONObject().put("a", "dbg").put("m", m)) } catch (e: Throwable) {}
    }
    private fun scr(): String = try { if ((getSystemService(POWER_SERVICE) as PowerManager).isInteractive) "on" else "off" } catch (e: Throwable) { "?" }
    private fun dbg(m: String) { android.util.Log.i("RLSTEP", "dbg $m"); if (!m.startsWith("exercice montre démarré")) lastErr = m.take(80); try { WS.send(this, JSONObject().put("a", "dbg").put("m", m)) } catch (e: Throwable) {} }
    // Une seule source de cardio : le capteur direct, sauf quand Health Services suit déjà l'exercice (il mesure aussi le pouls)
    private fun hrSensor(on: Boolean) {
        if (on == hrOn) return
        try { val hs = sm?.getDefaultSensor(Sensor.TYPE_HEART_RATE) ?: return
            if (on) { sm?.registerListener(this, hs, SensorManager.SENSOR_DELAY_NORMAL); hrOn = true } else { sm?.unregisterListener(this, hs); hrOn = false } } catch (e: Exception) {}
    }
    private fun hsCheck() {
        val c = WS.cl()
        val act = Build.VERSION.SDK_INT < 29 || checkSelfPermission(android.Manifest.permission.ACTIVITY_RECOGNITION) == android.content.pm.PackageManager.PERMISSION_GRANTED
        val want = c != null && c.optInt("st", 0) == 1 && act
        if (c != null && c.optInt("st", 0) == 1 && !act && hsT0 != -1L) { hsT0 = -1L; dbg("permission Activité physique refusée sur la montre") }
        if (want && c != null && c.optLong("t0") != hsT0) {
            hsT0 = c.optLong("t0")
            try {
                val ec = HealthServices.getClient(this).exerciseClient
                ec.setUpdateCallback(hsCb)
                val type = if (c.optString("k") == "run") ExerciseType.RUNNING_TREADMILL else ExerciseType.WALKING
                hsAcc = 0L; hsOn = true; spV = -1.0; spD = -1.0
                // Essais dans l'ordre : total de pas, pas par intervalle, pouls seul (le capteur de pas prend alors le relais)
                // Le premier essai demande aussi la vitesse et la distance (tapis : la montre les estime avec sa propre foulée) ; refusé, on retombe sur les essais d'avant
                val tries = listOf<Set<DataType<*, *>>>(setOf(DataType.STEPS_TOTAL, DataType.HEART_RATE_BPM, DataType.SPEED, DataType.DISTANCE_TOTAL), setOf(DataType.STEPS_TOTAL, DataType.HEART_RATE_BPM), setOf(DataType.STEPS, DataType.HEART_RATE_BPM), setOf(DataType.HEART_RATE_BPM))
                fun go(i: Int) {
                    val cfg = ExerciseConfig.builder(type).setDataTypes(tries[i]).setIsAutoPauseAndResumeEnabled(false).setIsGpsEnabled(false).build()
                    val f = ec.startExerciseAsync(cfg)
                    f.addListener({
                        try { f.get(); dbg("exercice montre démarré" + if (i > 0) " (essai ${i + 1})" else ""); if (tries[i].contains(DataType.HEART_RATE_BPM)) hrSensor(false) }
                        catch (e: Throwable) { if (i + 1 < tries.size) go(i + 1) else { hsOn = false; hrSensor(true); dbg("exercice refusé : " + (e.cause?.message ?: e.message ?: e.javaClass.simpleName).take(120)) } }
                    }, mainExecutor)
                }
                go(0)
            } catch (e: Throwable) { hsOn = false; dbg("Health Services indisponible : " + (e.message ?: e.javaClass.simpleName).take(120)) }
        } else if (!want && hsOn) hsEnd()
    }
    private fun hsEnd() {
        if (!hsOn) return
        hsOn = false; hsT0 = 0L; hrSensor(true)
        try { val ec = HealthServices.getClient(this).exerciseClient; ec.endExerciseAsync(); ec.clearUpdateCallbackAsync(hsCb) } catch (e: Throwable) {}
    }
    private fun hrHs(b: Int) {
        if (lastSent == 0L) android.util.Log.i("RLSTEP", "pouls hs $b")
        if (b < 30 || b > 230) return
        val now = System.currentTimeMillis()
        WS.bpm = b; WS.bpmT = now; WS.changed()
        if (now - lastSent >= 5000) { lastSent = now; WS.hr(this, b, now) }
    }
    // Vitesse (m/s) et distance (m) de Health Services, envoyées au téléphone toutes les 2 s au plus
    private var spV = -1.0; private var spD = -1.0; private var spSent = 0L
    private fun spHs(update: ExerciseUpdate) {
        val c = WS.cl() ?: return
        try { update.latestMetrics.getData(DataType.SPEED).lastOrNull()?.value?.let { spV = it } } catch (e: Throwable) {}
        try { update.latestMetrics.getData(DataType.DISTANCE_TOTAL)?.total?.let { spD = it } } catch (e: Throwable) {}
        val now = System.currentTimeMillis(); if ((spV < 0 && spD < 0) || now - spSent < 2000) return; spSent = now
        try { val o = JSONObject().put("a", "sp").put("t0", c.optLong("t0")).put("t", now); if (spV >= 0) o.put("v", Math.round(spV * 100) / 100.0); if (spD >= 0) o.put("d", Math.round(spD)); WS.send(this, o) } catch (e: Throwable) {}
    }
    private var hsN = 0; private var hsNT0 = 0L; private var snN = 0; private var hsAcc = 0L
    private fun stepsHs(n: Int) {
        val c = WS.cl() ?: return
        if (c.optLong("t0") != hsNT0) { hsNT0 = c.optLong("t0"); hsN = 0 }
        hsN = maxOf(hsN, n); stSend(c)
    }
    // Les deux compteurs tournent : celui qui a compté le plus gagne (l'un des deux peut décrocher écran éteint)
    // Détecteur de pas : un signal à chaque pas, tout de suite. Il comble l'attente entre deux paquets du compteur,
    // puis le compteur reprend la main (aucun pas compté deux fois, et le nombre ne recule jamais).
    private var detN = 0; private var detAt = 0; private var baseN = 0; private var shown = 0; private var detT0 = 0L
    private fun stSend(c: JSONObject) {
        val t0 = c.optLong("t0"); if (t0 != detT0) { detT0 = t0; detN = 0; detAt = 0; baseN = 0; shown = 0 }
        val b = maxOf(hsN, snN); if (b != baseN) { baseN = b; detAt = detN }
        shown = maxOf(shown, baseN + maxOf(0, detN - detAt))
        val n = shown; val now = System.currentTimeMillis()
        if (n != stLast && now - stSent >= 1000) { stLast = n; stSent = now; android.util.Log.i("RLSTEP", "send n=$n hs=$hsN capteur=$snN ecran=${scr()}"); WS.send(this, JSONObject().put("a", "st").put("n", n).put("t0", c.optLong("t0")).put("t", now)) }
    }

    private fun steps(v: Float) {
        val c = WS.cl() ?: return
        val t0 = c.optLong("t0")
        if (t0 != stT0 || stBase < 0 || v < stBase) { stT0 = t0; stBase = v; stLast = -1; snN = 0; if (t0 != hsNT0) { hsNT0 = t0; hsN = 0 } }
        snN = maxOf(snN, (v - stBase).toInt()); stSend(c)
    }

    override fun onAccuracyChanged(s: Sensor?, a: Int) {}

    override fun onDestroy() {
        running = false; try { RbOngoing.sync(this) } catch (e: Exception) {}
        h.removeCallbacks(tick)
        hsEnd()
        try { sm?.unregisterListener(this) } catch (e: Exception) {}
        try { if (wl?.isHeld == true) wl?.release() } catch (e: Exception) {}
        super.onDestroy()
    }
}
