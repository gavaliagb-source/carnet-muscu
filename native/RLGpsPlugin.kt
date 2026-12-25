package app.runelift

import android.Manifest
import android.content.Intent
import androidx.core.content.ContextCompat
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import org.json.JSONArray
import org.json.JSONObject

/* GPS du cardio en direct, écran éteint compris (service RLGpsService).
   start({keep}) : demande l'accès à la position s'il manque, puis lance le service (keep = garder les positions déjà prises) ;
   pull({from}) : positions prises depuis le rang « from » → {pts: [[lat, lon, heure ms, précision, altitude|null], …], n: rang suivant, on} ;
   stop() : arrête le service. */
@CapacitorPlugin(name = "RLGps", permissions = [Permission(strings = [Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION], alias = "location")])
class RLGpsPlugin : Plugin() {
    @PluginMethod
    fun start(call: PluginCall) {
        if (getPermissionState("location") != PermissionState.GRANTED) { requestPermissionForAlias("location", call, "permDone"); return }
        go(call)
    }

    @PermissionCallback
    private fun permDone(call: PluginCall) {
        if (getPermissionState("location") == PermissionState.GRANTED) go(call)
        else call.resolve(JSObject().put("ok", false).put("err", "perm"))
    }

    private fun go(call: PluginCall) {
        try {
            if (call.getBoolean("keep", false) != true) RLGpsService.reset(context) else RLGpsService.load(context)
            ContextCompat.startForegroundService(context, Intent(context, RLGpsService::class.java))
            call.resolve(JSObject().put("ok", true).put("ver", 1))
        } catch (e: Exception) { call.resolve(JSObject().put("ok", false).put("err", e.message ?: "start")) }
    }

    @PluginMethod
    fun stop(call: PluginCall) {
        try { context.stopService(Intent(context, RLGpsService::class.java)) } catch (e: Exception) {}
        RLGpsService.done(context)   // cardio fini : le tracé écrit sur le téléphone est effacé (la page prend le reste en mémoire)
        call.resolve(JSObject().put("ok", true))
    }

    @PluginMethod
    fun pull(call: PluginCall) {
        RLGpsService.load(context)
        val r = RLGpsService.pull(call.getInt("from", 0) ?: 0)
        val arr = JSArray()
        for (p in r.second) {
            val a = JSONArray()
            a.put(p[0]); a.put(p[1]); a.put(p[2]); a.put(p[3])
            if (p[4].isNaN()) a.put(JSONObject.NULL) else a.put(p[4])
            arr.put(a)
        }
        call.resolve(JSObject().put("pts", arr).put("n", r.first).put("on", RLGpsService.on))
    }

    @PluginMethod
    fun status(call: PluginCall) {
        call.resolve(JSObject().put("on", RLGpsService.on).put("perm", getPermissionState("location") == PermissionState.GRANTED).put("ver", 1))
    }
}
