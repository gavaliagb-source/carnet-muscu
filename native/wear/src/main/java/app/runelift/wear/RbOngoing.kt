package app.runelift.wear

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat

/* Icône « en cours » sur le cadran pendant une séance suivie depuis le téléphone (étirements, minuteur, méditation, chrono),
   comme pour la musculation (HrService). Un toucher ramène dans Runelift si la montre est revenue au cadran. */
object RbOngoing {
    private const val ID = 8
    private var shown = ""
    fun sync(ctx: Context) {
        try {
            val rb = if (WS.on()) null else WS.rb()
            val nm = ctx.getSystemService(NotificationManager::class.java)
            if (rb == null) { if (shown.isNotEmpty()) { nm.cancel(ID); shown = "" }; return }
            val key = rb.optString("k") + "|" + rb.optString("n")
            if (key == shown) return
            nm.createNotificationChannel(NotificationChannel("rl_live", "Runelift", NotificationManager.IMPORTANCE_LOW))
            val pi = PendingIntent.getActivity(ctx, 3, Intent(ctx, WatchActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            val nb = NotificationCompat.Builder(ctx, "rl_live")
                .setSmallIcon(R.drawable.ic_ongoing)
                .setContentTitle("Runelift")
                .setContentText(rb.optString("n"))
                .setCategory(NotificationCompat.CATEGORY_WORKOUT)
                .setOngoing(true).setSilent(true)
                .setContentIntent(pi)
            val status = androidx.wear.ongoing.Status.Builder().addTemplate(rb.optString("n").take(24)).build()
            androidx.wear.ongoing.OngoingActivity.Builder(ctx.applicationContext, ID, nb)
                .setStaticIcon(R.drawable.ic_ongoing).setTouchIntent(pi).setStatus(status).build().apply(ctx.applicationContext)
            nm.notify(ID, nb.build()); shown = key
        } catch (e: Exception) {}
    }
}
