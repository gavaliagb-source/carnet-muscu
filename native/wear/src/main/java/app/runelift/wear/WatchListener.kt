package app.runelift.wear

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import androidx.core.app.NotificationCompat
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.DataEventBuffer
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.MessageEvent
import com.google.android.gms.wearable.WearableListenerService
import org.json.JSONObject

/* Reçoit la séance, les images et les messages du téléphone, même quand l'appli de la montre est fermée. */
/* Réveil de fin de repos de muscu : vibre même écran éteint (WS.restArm). */
class RestAlarm : android.content.BroadcastReceiver() {
    override fun onReceive(ctx: android.content.Context, i: Intent?) { try { WS.init(ctx.applicationContext); WS.checkRest(ctx.applicationContext) } catch (e: Exception) {} }
}

/* Réveil de fin d'étape (étirements, minuteur) : vibre même si l'appli de la montre est fermée. */
class RbAlarm : android.content.BroadcastReceiver() {
    override fun onReceive(ctx: android.content.Context, i: Intent?) { try { WS.rbAlarm(ctx.applicationContext) } catch (e: Exception) {} }
}

class WatchListener : WearableListenerService() {
    override fun onDataChanged(events: DataEventBuffer) {
        WS.init(this)
        for (ev in events) {
            if (ev.type != DataEvent.TYPE_CHANGED) continue
            val path = ev.dataItem.uri.path ?: continue
            if (path.startsWith("/rl/img/")) { Img.received(this, ev.dataItem); continue }
            if (path != "/rl/state") continue
            val wasOn = WS.on(); val wasRb = WS.rb() != null
            WS.update(DataMapItem.fromDataItem(ev.dataItem).dataMap.getString("j") ?: "{}")
            if (WS.on() || WS.rb() != null) WS.sync(this)
            RLTile.refresh(this)
            if (((!wasOn && WS.on()) || (!wasRb && WS.rb() != null)) && !WatchActivity.visible) { openNow(); notifyStart() }
            if (WS.on() && HrService.idle && checkSelfPermission(android.Manifest.permission.BODY_SENSORS) == android.content.pm.PackageManager.PERMISSION_GRANTED) { // relancé à la série suivante
                HrService.idle = false; try { startForegroundService(Intent(this, HrService::class.java)) } catch (e: Exception) {} }
            if (!WS.on()) {
                try { stopService(Intent(this, HrService::class.java)) } catch (e: Exception) {}
                if (WS.rb() == null) try { getSystemService(NotificationManager::class.java).cancel(5) } catch (e: Exception) {}
            }
        }
    }

    override fun onMessageReceived(e: MessageEvent) {
        val now = System.currentTimeMillis()   // tout de suite : sert à mesurer l'aller-retour
        WS.init(this)
        if (!e.path.startsWith("/rl/")) return
        if (e.path == "/rl/pong") { try { WS.pong(JSONObject(String(e.data, Charsets.UTF_8)), now) } catch (x: Exception) {}; return }
        if (e.path == "/rl/live") {
            val wasRb = WS.rb() != null
            WS.live(String(e.data, Charsets.UTF_8))
            if (!wasRb && WS.rb() != null && !WatchActivity.visible) { openNow(); notifyStart() }
            return
        }
        val a = try { JSONObject(String(e.data, Charsets.UTF_8)).optString("a") } catch (x: Exception) { "" }
        if (a == "nophone") { WS.noPhone(this); RLTile.refresh(this) }
        if (a == "open" && !WatchActivity.visible) openNow()
    }

    /* Tente d'ouvrir l'appli tout de suite. Si la montre refuse une ouverture en arrière-plan, rien ne se passe : le lien du téléphone et la notification restent. */
    private fun openNow() {
        try { startActivity(Intent(this, WatchActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (e: Exception) {}
    }

    private fun notifyStart() {
        try {
            val nm = getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(NotificationChannel("rl_start", "Runelift", NotificationManager.IMPORTANCE_HIGH).apply { enableVibration(true) })
            val pi = PendingIntent.getActivity(this, 1, Intent(this, WatchActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            val n = NotificationCompat.Builder(this, "rl_start")
                .setSmallIcon(R.drawable.ic_ongoing)
                .setContentTitle("Runelift")
                .setContentText(WS.t("Séance lancée · touche pour ouvrir", "Session started · tap to open"))
                .setContentIntent(pi)
                // Audit du 2026-12-25 (B8) : plus d'ouverture plein écran ni de catégorie « appel », réservées par Google Play aux appels et aux réveils.
                // L'appli s'ouvre toujours toute seule par le lien envoyé du téléphone (RemoteActivityHelper) et par openNow() ; sinon cette notification vibre et un toucher l'ouvre.
                .setCategory(NotificationCompat.CATEGORY_WORKOUT)
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .build()
            nm.notify(5, n)
        } catch (e: Exception) {}
    }
}
