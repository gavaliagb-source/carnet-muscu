package app.runelift

import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat

/* Cardio en direct : suit le GPS du téléphone même écran éteint ou appli en arrière-plan.
   Service de premier plan (type « location ») avec une notification « Cardio en cours ».
   Les positions sont gardées ici ; la page vient les chercher (RLGpsPlugin.pull), donc rien ne se perd si la page est endormie.
   Audit du 2026-12-25 (B7) :
   - les positions sont aussi écrites dans un fichier privé toutes les 10 (rl_gps.txt). Si Android arrête l'appli pendant un cardio, le service repart
     (START_STICKY), relit le fichier et continue : au plus 9 secondes de parcours perdues, au lieu de tout. Le fichier est effacé à la fin du cardio ;
   - après 30 minutes sans bouger (cardio oublié), le téléphone n'est plus gardé éveillé et le GPS n'est relevé que toutes les 20 secondes ;
     le rythme normal revient au premier déplacement. Après 3 heures sans bouger, le service s'arrête (la page le relance en revenant). */
class RLGpsService : Service(), LocationListener {
    companion object {
        @Volatile var on = false
        private val buf = ArrayList<DoubleArray>()   // lat, lon, heure (ms), précision (m), altitude (NaN si inconnue)
        private var base = 0                         // rang de buf[0] depuis le début de la séance
        private const val MAX = 40000
        const val NID = 12
        private const val FILE = "rl_gps.txt"
        private var saved = 0                        // nombre de positions de buf déjà écrites dans le fichier (comptées depuis le début de la séance)
        private var loaded = false                   // fichier déjà relu depuis le démarrage de l'appli
        private var again = false                    // tracé relu du fichier : la page reçoit tout au prochain appel (elle écarte seule ce qu'elle a déjà)
        private fun file(ctx: Context) = java.io.File(ctx.applicationContext.filesDir, FILE)

        /* Nouveau cardio, ou cardio terminé : plus de positions en mémoire ni sur le disque. */
        @Synchronized fun reset(ctx: Context) { buf.clear(); base = 0; saved = 0; loaded = true; again = false; try { file(ctx).delete() } catch (e: Exception) {} }
        /* Fin du cardio (RLGpsPlugin.stop) : le fichier part, la mémoire reste pour le dernier appel de la page. */
        @Synchronized fun done(ctx: Context) { loaded = true; try { file(ctx).delete() } catch (e: Exception) {} }
        /* Appli relancée par Android pendant un cardio : on reprend le tracé écrit. Une ligne illisible (écriture coupée) est ignorée. */
        @Synchronized fun load(ctx: Context) {
            if (loaded) return
            loaded = true
            if (buf.isNotEmpty()) return
            try {
                val f = file(ctx); if (!f.exists()) return
                f.forEachLine { l ->
                    val a = l.split(',')
                    if (a.size == 5) try { buf.add(DoubleArray(5) { a[it].toDouble() }); if (buf.size > MAX) { buf.removeAt(0); base++ } } catch (e: Exception) {}
                }
                saved = base + buf.size; again = buf.isNotEmpty()
            } catch (e: Exception) {}
        }
        @Synchronized fun push(ctx: Context, p: DoubleArray) {
            buf.add(p); if (buf.size > MAX) { buf.removeAt(0); base++ }
            val total = base + buf.size
            if (total - saved >= 10) try {
                val from = maxOf(saved, base) - base
                val sb = StringBuilder(); for (i in from until buf.size) sb.append(buf[i].joinToString(",")).append('\n')
                file(ctx).appendText(sb.toString()); saved = total
            } catch (e: Exception) {}
        }
        /* positions à partir du rang « from » ; rend le rang suivant et la liste */
        @Synchronized fun pull(from: Int): Pair<Int, List<DoubleArray>> {
            val total = base + buf.size
            var f = from
            if (again || f > total || f < base) f = base   // service relancé ou page en retard : on redonne ce qu'on a
            again = false
            return Pair(total, ArrayList(buf.subList(f - base, buf.size)))
        }
    }

    private var lm: LocationManager? = null
    private var wl: PowerManager.WakeLock? = null
    private var anchor: Location? = null   // dernier endroit où on a vu le joueur se déplacer
    private var movedAt = 0L               // heure de ce déplacement (horloge qui ne recule pas)
    private var slow = false               // plus de 30 min sans bouger : téléphone plus gardé éveillé, GPS toutes les 20 s
    private fun rate(ms: Long) { try { lm?.removeUpdates(this); lm?.requestLocationUpdates(LocationManager.GPS_PROVIDER, ms, 0f, this, Looper.getMainLooper()) } catch (e: SecurityException) {} catch (e: Exception) {} }
    private fun awake(yes: Boolean) { try { val w = wl ?: return; if (yes) w.acquire(6 * 60 * 60 * 1000L) else if (w.isHeld) w.release() } catch (e: Exception) {} }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        try {
            RLLivePlugin.channels(this)
            val fr = RLLivePlugin.lang(this) != "en"
            val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val n = NotificationCompat.Builder(this, RLLivePlugin.CH_LIVE)
                .setSmallIcon(R.drawable.ic_stat_rl)
                .setContentTitle(if (fr) "Cardio en cours" else "Cardio in progress")
                .setContentText(if (fr) "Runelift suit ta distance avec le GPS" else "Runelift is tracking your distance with GPS")
                .setOngoing(true).setOnlyAlertOnce(true).setContentIntent(open)
                .setCategory(NotificationCompat.CATEGORY_WORKOUT)
                .build()
            ServiceCompat.startForeground(this, NID, n, if (Build.VERSION.SDK_INT >= 29) ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION else 0)
        } catch (e: Exception) { on = false; stopSelf(); return START_NOT_STICKY }
        load(this)   // relancé par Android après un arrêt de l'appli : on reprend le tracé écrit
        if (!on) {
            on = true; anchor = null; movedAt = android.os.SystemClock.elapsedRealtime(); slow = false
            try {
                val m = getSystemService(Context.LOCATION_SERVICE) as LocationManager
                lm = m
                m.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, this, Looper.getMainLooper())
            } catch (e: SecurityException) { on = false; stopSelf(); return START_NOT_STICKY
            } catch (e: Exception) { on = false; stopSelf(); return START_NOT_STICKY }
            try {
                val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
                wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "runelift:gps").apply { setReferenceCounted(false); acquire(6 * 60 * 60 * 1000L) }
            } catch (e: Exception) {}
        }
        return START_STICKY
    }

    override fun onLocationChanged(l: Location) {
        if (l.hasAccuracy() && l.accuracy > 50f) return
        val now = android.os.SystemClock.elapsedRealtime(); val a = anchor
        if (a == null || a.distanceTo(l) > 30f) {            // 30 m : plus que le flottement du GPS à l'arrêt
            anchor = l; movedAt = now
            if (slow) { slow = false; awake(true); rate(1000L) }
        } else if (now - movedAt > 3 * 60 * 60_000L) { on = false; stopSelf(); return
        } else if (!slow && now - movedAt > 30 * 60_000L) { slow = true; awake(false); rate(20_000L) }
        push(this, doubleArrayOf(l.latitude, l.longitude, l.time.toDouble(), if (l.hasAccuracy()) l.accuracy.toDouble() else 10.0, if (l.hasAltitude()) l.altitude else Double.NaN))
    }
    @Deprecated("Deprecated in Java") override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
    override fun onProviderEnabled(provider: String) {}
    override fun onProviderDisabled(provider: String) {}

    override fun onDestroy() {
        on = false
        try { lm?.removeUpdates(this) } catch (e: Exception) {}
        try { wl?.let { if (it.isHeld) it.release() } } catch (e: Exception) {}
        super.onDestroy()
    }
}
