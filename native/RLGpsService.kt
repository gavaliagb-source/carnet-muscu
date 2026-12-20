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
   Les positions sont gardées ici ; la page vient les chercher (RLGpsPlugin.pull), donc rien ne se perd si la page est endormie. */
class RLGpsService : Service(), LocationListener {
    companion object {
        @Volatile var on = false
        private val buf = ArrayList<DoubleArray>()   // lat, lon, heure (ms), précision (m), altitude (NaN si inconnue)
        private var base = 0                         // rang de buf[0] depuis le début de la séance
        private const val MAX = 40000
        const val NID = 12

        @Synchronized fun reset() { buf.clear(); base = 0 }
        @Synchronized fun push(p: DoubleArray) { buf.add(p); if (buf.size > MAX) { buf.removeAt(0); base++ } }
        /* positions à partir du rang « from » ; rend le rang suivant et la liste */
        @Synchronized fun pull(from: Int): Pair<Int, List<DoubleArray>> {
            val total = base + buf.size
            var f = from
            if (f > total || f < base) f = base   // service relancé ou page en retard : on redonne ce qu'on a
            return Pair(total, ArrayList(buf.subList(f - base, buf.size)))
        }
    }

    private var lm: LocationManager? = null
    private var wl: PowerManager.WakeLock? = null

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
        if (!on) {
            on = true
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
        push(doubleArrayOf(l.latitude, l.longitude, l.time.toDouble(), if (l.hasAccuracy()) l.accuracy.toDouble() else 10.0, if (l.hasAltitude()) l.altitude else Double.NaN))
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
