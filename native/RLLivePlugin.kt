package app.runelift

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

/* Téléphone Android :
   - séance et repos sur l'écran verrouillé (notification avec compte à rebours, « +30 s » et « Passer ») ;
   - widget d'écran d'accueil (routine du jour, série de semaines, bouton Commencer) ;
   - vérification des nouvelles de tes amis en arrière-plan, même appli fermée. */
@CapacitorPlugin(name = "RLLive")
class RLLivePlugin : Plugin() {
    companion object {
        @Volatile var instance: RLLivePlugin? = null
        @Volatile var fg = false
        const val P = "rl_live"
        const val NID = 9
        const val CH_LIVE = "rl_live"
        const val CH_END = "rl_rest_end"
        const val CH_SOCIAL = "rl_social"
        const val CH_REMIND = "rl_remind"

        fun prefs(ctx: Context) = ctx.getSharedPreferences(P, Context.MODE_PRIVATE)

        fun channels(ctx: Context) {
            if (Build.VERSION.SDK_INT < 26) return
            val nm = ctx.getSystemService(NotificationManager::class.java) ?: return
            val fr = lang(ctx) != "en"
            nm.createNotificationChannel(NotificationChannel(CH_LIVE, if (fr) "Séance et repos" else "Workout and rest", NotificationManager.IMPORTANCE_LOW).apply {
                description = if (fr) "Séance en cours et compte à rebours du repos sur l'écran verrouillé" else "Current workout and rest countdown on the lock screen"
                setShowBadge(false)
            })
            nm.createNotificationChannel(NotificationChannel(CH_END, if (fr) "Fin du repos" else "Rest finished", NotificationManager.IMPORTANCE_HIGH).apply {
                enableVibration(true); vibrationPattern = longArrayOf(0, 300, 150, 300); setShowBadge(false)
            })
            nm.createNotificationChannel(NotificationChannel(CH_REMIND, if (fr) "Rappels d'entraînement" else "Workout reminders", NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = if (fr) "Jours sans séance et séances prévues" else "Days off and planned workouts"
            })
            nm.createNotificationChannel(NotificationChannel(CH_SOCIAL, if (fr) "Amis" else "Friends", NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = if (fr) "Séances de tes amis, demandes d'ami, défis et encouragements" else "Friends' workouts, friend requests, challenges and cheers"
            })
        }

        fun lang(ctx: Context) = prefs(ctx).getString("lang", "fr") ?: "fr"

        fun openIntent(ctx: Context, extra: String? = null, code: Int = 0): PendingIntent {
            val i = Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            if (extra != null) i.putExtra("rl_start", extra)
            return PendingIntent.getActivity(ctx, code, i, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        }

        private fun action(ctx: Context, a: String, code: Int): PendingIntent {
            val i = Intent(ctx, RLLiveReceiver::class.java).setAction("app.runelift.LIVE_$a")
            return PendingIntent.getBroadcast(ctx, code, i, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        }

        /* Affiche (ou retire) la notification de séance. o = {mode: rest|work|off, title, text, end, start, alert, add, skip} */
        fun post(ctx: Context, o: JSONObject) {
            val nm = NotificationManagerCompat.from(ctx)
            val mode = o.optString("mode", "off")
            if (mode == "off") { nm.cancel(NID); prefs(ctx).edit().remove("live").apply(); return }
            prefs(ctx).edit().putString("live", o.toString()).apply()
            channels(ctx)
            val alert = o.optBoolean("alert", false)
            val b = NotificationCompat.Builder(ctx, if (alert) CH_END else CH_LIVE)
                .setSmallIcon(R.drawable.ic_stat_rl)
                .setContentTitle(o.optString("title", "Runelift"))
                .setContentText(o.optString("text", ""))
                .setOngoing(true)
                .setOnlyAlertOnce(!alert)
                .setSilent(!alert)
                .setCategory(NotificationCompat.CATEGORY_WORKOUT)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setContentIntent(openIntent(ctx, "open", 1))
                .setColor(o.optInt("color", 0xFF4D9BFF.toInt()))
            if (mode == "rest") {
                b.setUsesChronometer(true).setChronometerCountDown(true).setWhen(o.optLong("end", System.currentTimeMillis())).setShowWhen(true)
                b.addAction(0, o.optString("add", "+30 s"), action(ctx, "ADD30", 2))
                b.addAction(0, o.optString("skip", "Passer"), action(ctx, "SKIP", 3))
            }
            if (o.optString("done", "").isNotEmpty()) b.addAction(0, o.optString("done"), action(ctx, "DONE", 4)) // « Série faite » : valide la prochaine série sans ouvrir l'appli
            if (mode != "rest") {
                val st = o.optLong("start", 0L)
                if (st > 0) b.setUsesChronometer(true).setWhen(st).setShowWhen(true) else b.setShowWhen(false)
            }
            try { nm.notify(NID, b.build()) } catch (e: SecurityException) {} // pas la permission de notifier : rien
        }

        /* Action d'un bouton de la notification : gardée pour la page, et transmise tout de suite si elle écoute. */
        fun queue(ctx: Context, a: String) {
            val p = prefs(ctx)
            val arr = try { JSONArray(p.getString("q", "[]")) } catch (e: Exception) { JSONArray() }
            if (arr.length() < 50) arr.put(JSONObject().put("a", a).put("t", System.currentTimeMillis()))
            p.edit().putString("q", arr.toString()).apply()
            instance?.let { it.notifyListeners("live", JSObject().put("a", a), true); it.clearQueue() }
        }

        fun updateWidgets(ctx: Context) {
            val mgr = AppWidgetManager.getInstance(ctx)
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, RLWidget::class.java))
            if (ids.isNotEmpty()) RLWidget.render(ctx, mgr, ids)
        }

        @JvmStatic fun takeIntent(ctx: Context, i: Intent?) {
            val v = i?.getStringExtra("rl_start") ?: return
            prefs(ctx).edit().putString("launch", v).putLong("launchT", System.currentTimeMillis()).apply()
            i.removeExtra("rl_start")
            instance?.notifyListeners("launch", JSObject().put("start", v), true) // appli déjà ouverte
        }

        /* La vérification de fond tourne si les nouvelles des amis OU les rappels sont actifs (les rappels marchent aussi sans réseau) */
        fun schedule(ctx: Context) {
            val wm = WorkManager.getInstance(ctx)
            val p = prefs(ctx)
            val rem = try { val r = JSONObject(p.getString("remind", "{}") ?: "{}"); r.optBoolean("on", false) || (r.optJSONObject("fd")?.optBoolean("on", false) ?: false) || (r.optJSONArray("co")?.length() ?: 0) > 0 } catch (e: Exception) { false }
            if (!p.contains("bg") && !rem) { wm.cancelUniqueWork("rl_bg"); wm.cancelUniqueWork("rl_bg2"); wm.cancelUniqueWork("rl_bg3"); return }
            val req = PeriodicWorkRequestBuilder<RLBgWorker>(2, TimeUnit.HOURS).build() // quota Firebase : toutes les 2 h (avant : 15 min)
            wm.enqueueUniquePeriodicWork("rl_bg3", ExistingPeriodicWorkPolicy.KEEP, req)
            wm.cancelUniqueWork("rl_bg"); wm.cancelUniqueWork("rl_bg2") // anciennes tâches (réseau obligatoire, puis toutes les 15 min)
        }
    }

    override fun load() { instance = this; fg = true; channels(context) }
    override fun handleOnResume() { fg = true; try { prefs(context).edit().putLong("bgOpen", System.currentTimeMillis()).apply() } catch (e: Exception) {} /* dernière ouverture : RLBgWorker s'arrête après 7 jours sans */; NotificationManagerCompat.from(context).let { it.cancel(RLBgWorker.NID_BASE); it.cancel(RLBgWorker.NID_BASE + 1); it.cancel(RLBgWorker.NID_BASE + 20) } }
    override fun handleOnPause() { fg = false }
    override fun handleOnDestroy() { if (instance === this) instance = null }

    fun clearQueue() { prefs(context).edit().putString("q", "[]").apply() }

    /* Partage d'un fichier (image du bilan, de la séance, sauvegarde) avec la fenêtre « Partager » d'Android.
       {data: base64 ou data:URL, name, mime, title} */
    @PluginMethod
    fun shareFile(call: PluginCall) {
        try {
            val raw = call.getString("data") ?: return call.reject("no data")
            val name = (call.getString("name") ?: "runelift.png").replace(Regex("[^A-Za-z0-9._-]"), "_")
            val mime = call.getString("mime") ?: "image/png"
            val bytes = android.util.Base64.decode(raw.substringAfter(","), android.util.Base64.DEFAULT)
            val dir = java.io.File(context.cacheDir, "partage").apply { mkdirs(); listFiles()?.forEach { if (System.currentTimeMillis() - it.lastModified() > 3600_000) it.delete() } }
            val f = java.io.File(dir, name); f.writeBytes(bytes)
            val uri = androidx.core.content.FileProvider.getUriForFile(context, context.packageName + ".fileprovider", f)
            val send = Intent(Intent.ACTION_SEND).apply { type = mime; putExtra(Intent.EXTRA_STREAM, uri); clipData = android.content.ClipData.newRawUri(name, uri); addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION) }
            val ch = Intent.createChooser(send, call.getString("title") ?: "").apply { addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION) }
            val act = activity
            if (act != null) act.startActivity(ch) else context.startActivity(ch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            call.resolve()
        } catch (e: Exception) { call.reject(e.message ?: "error") }
    }

    /* Imprime la page affichée (ou l'enregistre en PDF) avec la fenêtre d'impression d'Android. {name}. La page cache elle-même ce qui ne s'imprime pas (@media print) */
    @PluginMethod
    fun print(call: PluginCall) {
        val act = activity ?: return call.reject("no activity")
        act.runOnUiThread {
            try {
                val name = (call.getString("name") ?: "Runelift").take(80)
                val pm = act.getSystemService(Context.PRINT_SERVICE) as android.print.PrintManager
                pm.print(name, bridge.webView.createPrintDocumentAdapter(name), android.print.PrintAttributes.Builder().build())
                call.resolve()
            } catch (e: Exception) { call.reject(e.message ?: "error") }
        }
    }

    /* Enregistre une image dans la galerie (Images/Runelift), sans permission sur Android 10+. {data, name} */
    @PluginMethod
    fun saveImage(call: PluginCall) {
        try {
            val raw = call.getString("data") ?: return call.reject("no data")
            val name = (call.getString("name") ?: "runelift.png").replace(Regex("[^A-Za-z0-9._-]"), "_")
            val bytes = android.util.Base64.decode(raw.substringAfter(","), android.util.Base64.DEFAULT)
            if (Build.VERSION.SDK_INT < 29) return call.reject("old")
            val v = android.content.ContentValues().apply {
                put(android.provider.MediaStore.Images.Media.DISPLAY_NAME, name)
                put(android.provider.MediaStore.Images.Media.MIME_TYPE, "image/png")
                put(android.provider.MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Runelift")
            }
            val uri = context.contentResolver.insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v) ?: return call.reject("insert")
            context.contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
            call.resolve()
        } catch (e: Exception) { call.reject(e.message ?: "error") }
    }

    /* Partage d'un texte (invitation, résumé) */
    @PluginMethod
    fun shareText(call: PluginCall) {
        try {
            val send = Intent(Intent.ACTION_SEND).apply { type = "text/plain"; putExtra(Intent.EXTRA_TEXT, call.getString("text") ?: "") }
            val ch = Intent.createChooser(send, call.getString("title") ?: "")
            val act = activity
            if (act != null) act.startActivity(ch) else context.startActivity(ch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            call.resolve()
        } catch (e: Exception) { call.reject(e.message ?: "error") }
    }

    @PluginMethod
    fun live(call: PluginCall) {
        try { post(context, JSONObject(call.data.toString())); call.resolve() } catch (e: Exception) { call.reject(e.message ?: "error") }
    }

    @PluginMethod
    fun pending(call: PluginCall) {
        val p = prefs(context)
        val q = try { JSONArray(p.getString("q", "[]")) } catch (e: Exception) { JSONArray() }
        clearQueue()
        call.resolve(JSObject().put("items", JSArray(q.toString())))
    }

    @PluginMethod
    fun launch(call: PluginCall) {
        val p = prefs(context)
        val v = p.getString("launch", null)
        val fresh = System.currentTimeMillis() - p.getLong("launchT", 0) < 10 * 60_000
        p.edit().remove("launch").apply()
        call.resolve(JSObject().put("start", if (fresh) v else null))
    }

    @PluginMethod
    fun widget(call: PluginCall) {
        prefs(context).edit().putString("widget", call.data.toString()).putString("lang", call.getString("lang", lang(context))).apply()
        updateWidgets(context)
        call.resolve()
    }

    /* Nouvelles des amis en arrière-plan. {on, rt, key, pid, uid, fr:[[uid, nom]], lang} */
    @PluginMethod
    fun bg(call: PluginCall) {
        val on = call.getBoolean("on", false) == true
        val p = prefs(context).edit()
        if (on) {
            val d = JSONObject(call.data.toString())
            val old = RLBgWorker.cfg(context)
            if (old == null || old.optString("uid") != d.optString("uid")) p.putBoolean("bgInit", false) // nouveau compte : on repart sans notifier l'existant
            p.putString("bg", d.toString()).putString("lang", d.optString("lang", "fr")).remove("bgRt")
        } else p.remove("bg").remove("bgRt") // audit du 2026-12-25 (S12) : notifications coupées, déconnexion ou compte supprimé : le jeton gardé part aussi
        p.putLong("bgOpen", System.currentTimeMillis())
        p.apply()
        schedule(context)
        call.resolve()
    }

    /* Rappels d'entraînement : {on, gap, plan, hour, last, days:{aaaa-mm-jj: routine}, tGap, tPlan, body} */
    @PluginMethod
    fun remind(call: PluginCall) {
        prefs(context).edit().putString("remind", call.data.toString()).apply()
        schedule(context)
        call.resolve()
    }

    @PluginMethod
    fun remindTest(call: PluginCall) {
        if (!NotificationManagerCompat.from(context).areNotificationsEnabled()) return call.reject("blocked")
        RLBgWorker.remindPost(context, call.getString("title") ?: "Runelift", call.getString("body") ?: "")
        call.resolve()
    }

    @PluginMethod
    fun bgNow(call: PluginCall) {
        WorkManager.getInstance(context).enqueueUniqueWork("rl_bg_now", ExistingWorkPolicy.REPLACE, OneTimeWorkRequestBuilder<RLBgWorker>().build())
        call.resolve()
    }

    @PluginMethod
    fun status(call: PluginCall) {
        val nm = NotificationManagerCompat.from(context)
        call.resolve(JSObject().put("notif", nm.areNotificationsEnabled()).put("ami", try { Class.forName("app.runelift.RLPushService"); 1 } catch (e: Throwable) { 0 }) // cet APK sait afficher les notifications d'amis
            .put("bg", prefs(context).contains("bg")).put("bgErr", prefs(context).getString("bgErr", ""))
            .put("bgLast", prefs(context).getLong("bgLast", 0)).put("widgets", AppWidgetManager.getInstance(context).getAppWidgetIds(ComponentName(context, RLWidget::class.java)).size))
    }
}
