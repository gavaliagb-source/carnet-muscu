package app.runelift

import android.app.Activity
import android.content.Intent
import android.speech.RecognizerIntent
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin

/* Dictée du journal alimentaire (page : src/js/nutrition/raccourcis.js sur main, fonction fdxVoix).
   listen({lang, prompt}) ouvre la fenêtre de dictée du téléphone et rend ce qui a été dit :
   {ok: true, text} ou {ok: false, err: "cancel" | "none" | "unavailable"}.
   available() : {ok, ver} selon qu'une telle fenêtre existe sur ce téléphone.
   C'est l'appli de dictée du téléphone qui écoute : Runelift ne demande aucun accès au micro (rien à ajouter au manifeste
   à part la question « qui sait dicter ? », ni aux déclarations du Play Store).
   Pendant iPhone : ios-native/plugins/RLVoicePlugin.swift (branche ios), mêmes noms. */
@CapacitorPlugin(name = "RLVoice")
class RLVoicePlugin : Plugin() {
    private fun ask(lang: String, prompt: String): Intent {
        val i = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, lang)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
        if (prompt.isNotEmpty()) i.putExtra(RecognizerIntent.EXTRA_PROMPT, prompt)
        return i
    }

    @PluginMethod
    fun available(call: PluginCall) {
        val ok = try { ask("fr-CA", "").resolveActivity(context.packageManager) != null } catch (e: Exception) { false }
        call.resolve(JSObject().put("ok", ok).put("ver", 1))
    }

    @PluginMethod
    fun listen(call: PluginCall) {
        val lang = (call.getString("lang") ?: "fr-CA").take(20)
        val prompt = (call.getString("prompt") ?: "").take(80)
        try { startActivityForResult(call, ask(lang, prompt), "heard") }
        catch (e: Exception) { call.resolve(JSObject().put("ok", false).put("err", "unavailable")) } /* aucune appli de dictée sur ce téléphone */
    }

    @ActivityCallback
    private fun heard(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val said = if (result.resultCode == Activity.RESULT_OK) result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull() else null
        val text = (said ?: "").trim().take(1500)
        if (text.isNotEmpty()) call.resolve(JSObject().put("ok", true).put("text", text))
        else call.resolve(JSObject().put("ok", false).put("err", if (result.resultCode == Activity.RESULT_CANCELED) "cancel" else "none"))
    }
}
