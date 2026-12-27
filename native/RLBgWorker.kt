package app.runelift

import android.content.Context
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.work.Worker
import androidx.work.WorkerParameters
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/* Toutes les 2 heures environ (Android choisit le moment), même appli fermée :
   regarde les messages reçus (demandes d'ami, défis, encouragements) et les dernières séances de tes amis,
   puis affiche une notification pour ce qui est nouveau. Lecture seulement, avec ton propre compte. */
class RLBgWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
    companion object {
        const val NID_BASE = 3100
        fun cfg(ctx: Context): JSONObject? = try { RLLivePlugin.prefs(ctx).getString("bg", null)?.let { JSONObject(it) } } catch (e: Exception) { null }

        fun remindPost(ctx: Context, title: String, body: String, nid: Int = NID_BASE + 2) {
            RLLivePlugin.channels(ctx)
            val b = NotificationCompat.Builder(ctx, RLLivePlugin.CH_REMIND)
                .setSmallIcon(R.drawable.ic_stat_rl).setContentTitle(title).setContentText(body)
                .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setContentIntent(RLLivePlugin.openIntent(ctx, "open", 32)).setAutoCancel(true)
            try { NotificationManagerCompat.from(ctx).notify(nid, b.build()) } catch (e: SecurityException) {}
        }

        /* Un ami m'a envoyé quelque chose, annoncé tout de suite par le serveur de notifications (RLPushService, serveur/notifications/worker.js).
           Le message ne porte que la sorte (y), l'identifiant de l'ami (f), le genre de partage (k) et le numéro du message (m) :
           le nom vient de MA liste d'amis, comme dans la vérification aux 2 heures, et les bloqués ne passent pas. */
        fun friendPush(ctx: Context, d: Map<String, String>) {
            val c = cfg(ctx) ?: return
            val y = d["y"].orEmpty(); val from = d["f"].orEmpty(); val mid = d["m"].orEmpty()
            if (from.isEmpty()) return
            c.optJSONArray("bl")?.let { b -> for (i in 0 until b.length()) if (b.optString(i) == from) return }
            var nm: String? = null
            c.optJSONArray("fr")?.let { a -> for (i in 0 until a.length()) a.optJSONArray(i)?.let { if (it.optString(0) == from) nm = it.optString(1) } }
            if (nm == null && y != "req") return // un inconnu ne peut envoyer qu'une demande d'ami
            val fr = RLLivePlugin.lang(ctx) != "en"
            val n = nm.orEmpty().filter { it.isLetterOrDigit() || it == ' ' || it == '-' || it == '\'' || it == '.' || it == '_' }.trim().take(24)
                .ifEmpty { if (nm != null) (if (fr) "Un ami" else "A friend") else (if (fr) "Un joueur" else "A player") }
            val t = when (y) {
                "sh" -> when (d["k"]) {
                    "f" -> if (fr) "$n te partage un programme" else "$n shared a program with you"
                    "t" -> if (fr) "$n te partage un minuteur" else "$n shared a timer with you"
                    "s" -> if (fr) "$n te partage des étirements" else "$n shared a stretching routine with you"
                    "c" -> if (fr) "$n te partage une recette" else "$n shared a recipe with you"
                    "m" -> if (fr) "$n te partage un repas" else "$n shared a meal with you"
                    else -> if (fr) "$n te partage une routine" else "$n shared a routine with you"
                }
                "req" -> if (fr) "$n veut être ton ami" else "$n wants to be your friend"
                "add" -> if (fr) "$n t'a ajouté en ami" else "$n added you as a friend"
                "acc" -> if (fr) "$n a accepté ta demande" else "$n accepted your request"
                "cheer" -> if (fr) "$n t'encourage" else "$n cheered you on"
                "ch" -> if (fr) "$n te lance un défi" else "$n challenged you"
                "cha" -> if (fr) "$n a accepté ton défi" else "$n accepted your challenge"
                "go" -> if (fr) "$n commence sa séance" else "$n is starting a workout"
                else -> return
            }
            // Déjà annoncé : la vérification aux 2 heures ne le répète pas (sauf « go », qu'elle doit lire pour guetter la fin de la séance : voir doWork)
            val p = RLLivePlugin.prefs(ctx)
            if (mid.isNotEmpty()) {
                val a = try { JSONArray(p.getString("bgPushed", "[]")) } catch (e: Exception) { JSONArray() }
                for (i in 0 until a.length()) if (a.optString(i) == mid) return
                a.put(mid); while (a.length() > 100) a.remove(0)
                p.edit().putString("bgPushed", a.toString()).apply()
            }
            if (RLLivePlugin.fg) return // appli ouverte : elle l'affiche elle-même
            RLLivePlugin.channels(ctx)
            val b = NotificationCompat.Builder(ctx, RLLivePlugin.CH_SOCIAL)
                .setSmallIcon(R.drawable.ic_stat_rl).setContentTitle(t).setContentText(if (fr) "Touche pour ouvrir Runelift" else "Tap to open Runelift")
                .setContentIntent(RLLivePlugin.openIntent(ctx, "friends", 30)).setAutoCancel(true).setCategory(NotificationCompat.CATEGORY_SOCIAL)
            try { NotificationManagerCompat.from(ctx).notify("ami-$y-$from", NID_BASE, b.build()) } catch (e: SecurityException) {}
        }

        private fun ymd(c: java.util.Calendar) = String.format("%04d-%02d-%02d", c.get(java.util.Calendar.YEAR), c.get(java.util.Calendar.MONTH) + 1, c.get(java.util.Calendar.DAY_OF_MONTH))

        /* Rappel du journal alimentaire (12.112.0) : une fois par jour après l'heure choisie, si rien n'est noté aujourd'hui */
        fun foodCheck(ctx: Context) {
            val p = RLLivePlugin.prefs(ctx)
            val f = try { JSONObject(p.getString("remind", "{}") ?: "{}").optJSONObject("fd") } catch (e: Exception) { null } ?: return
            if (!f.optBoolean("on", false) || RLLivePlugin.fg) return
            val now = java.util.Calendar.getInstance(); val dk = ymd(now)
            val h = now.get(java.util.Calendar.HOUR_OF_DAY)
            if (h >= 23) return
            if (h >= f.optInt("h", 20) && f.optString("last", "") != dk && p.getString("fdShown", "") != dk) {
                remindPost(ctx, f.optString("t", "Runelift"), f.optString("b", ""), NID_BASE + 3)
                p.edit().putString("fdShown", dk).apply()
            }
            /* Un rappel par repas encore vide (12.113.0) : dans les 4 heures après l'heure choisie */
            val ms = f.optJSONArray("ms") ?: return
            val sameDay = f.optString("day", "") == dk
            val shown = (p.getString("fdMs", "") ?: "").split(',').filter { it.startsWith(dk) }.toMutableList()
            for (i in 0 until ms.length()) {
                val o = ms.optJSONObject(i) ?: continue
                val mh = o.optInt("h", -1); val key = dk + ":" + o.optInt("m", i)
                if (mh < 0 || h < mh || h >= mh + 4 || (sameDay && o.optBoolean("done", false)) || shown.contains(key)) continue
                remindPost(ctx, o.optString("t", "Runelift"), f.optString("mb", f.optString("b", "")), NID_BASE + 4 + i)
                shown.add(key)
            }
            p.edit().putString("fdMs", shown.joinToString(",")).apply()
        }

        /* Avis du coach (12.139.0) : suivis, bilan du lundi, programme ; liste « co » écrite par la page ({id, d, t, b}),
           chacun une seule fois, entre 9 h et 21 h, le jour prévu ou après */
        fun coachCheck(ctx: Context) {
            val p = RLLivePlugin.prefs(ctx)
            val arr = try { JSONObject(p.getString("remind", "{}") ?: "{}").optJSONArray("co") } catch (e: Exception) { null } ?: return
            if (arr.length() == 0 || RLLivePlugin.fg) return
            val now = java.util.Calendar.getInstance(); val dk = ymd(now); val h = now.get(java.util.Calendar.HOUR_OF_DAY)
            if (h < 9 || h >= 21) return
            val shown = (p.getString("coShown", "") ?: "").split(',').filter { it.isNotEmpty() }.toMutableList()
            var n = 0
            for (i in 0 until arr.length()) {
                val x = arr.optJSONObject(i) ?: continue
                val id = x.optString("id", ""); val d = x.optString("d", "")
                if (id.isEmpty() || d > dk || shown.contains(id)) continue
                remindPost(ctx, x.optString("t", "Runelift"), x.optString("b", ""), NID_BASE + 10 + (n % 5))
                shown.add(id); n++
            }
            if (n > 0) p.edit().putString("coShown", shown.takeLast(60).joinToString(",")).apply()
        }

        /* Rappel d'entraînement : au plus un par jour, après l'heure choisie, jamais si tu t'es entraîné aujourd'hui */
        fun remindCheck(ctx: Context) {
            val p = RLLivePlugin.prefs(ctx)
            val r = try { JSONObject(p.getString("remind", "{}") ?: "{}") } catch (e: Exception) { return }
            if (!r.optBoolean("on", false) || RLLivePlugin.fg) return
            val now = java.util.Calendar.getInstance(); val dk = ymd(now)
            if (p.getString("remShown", "") == dk) return
            val h = now.get(java.util.Calendar.HOUR_OF_DAY)
            if (h < r.optInt("hour", 17) || h >= 23) return
            val lastS = r.optString("last", "")
            val lastMs = try { if (lastS.isEmpty()) 0L else java.time.Instant.parse(lastS).toEpochMilli() } catch (e: Exception) { 0L }
            if (lastMs > 0) { val lc = java.util.Calendar.getInstance().apply { timeInMillis = lastMs }; if (ymd(lc) == dk) return }
            var title: String? = null
            val planned = r.optJSONObject("days")?.optString(dk, "") ?: ""
            if (r.optBoolean("plan", true) && planned.isNotEmpty()) title = r.optString("tPlan", "#").replace("#", planned)
            else if (lastMs > 0) { val gap = ((System.currentTimeMillis() - lastMs) / 86_400_000L).toInt(); if (gap >= r.optInt("gap", 3)) title = r.optString("tGap", "#").replace("#", gap.toString()) }
            if (title == null) return
            remindPost(ctx, title, r.optString("body", ""))
            p.edit().putString("remShown", dk).apply()
        }
    }

    private val ctx get() = applicationContext

    private fun http(url: String, method: String = "GET", body: String? = null, token: String? = null, json: Boolean = false): Pair<Int, String> {
        val c = URL(url).openConnection() as HttpURLConnection
        c.requestMethod = method; c.connectTimeout = 10_000; c.readTimeout = 15_000
        if (token != null) c.setRequestProperty("Authorization", "Bearer $token")
        if (body != null) { c.doOutput = true; c.setRequestProperty("Content-Type", if (json) "application/json" else "application/x-www-form-urlencoded"); c.outputStream.use { it.write(body.toByteArray()) } }
        val code = c.responseCode
        val txt = (if (code in 200..299) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
        c.disconnect()
        return code to txt
    }

    private fun str(f: JSONObject?, k: String) = f?.optJSONObject(k)?.optString("stringValue", "") ?: ""
    private fun num(f: JSONObject?, k: String): Long { val v = f?.optJSONObject(k) ?: return 0L; return v.optString("integerValue", "").toLongOrNull() ?: v.optDouble("doubleValue", 0.0).toLong() }

    override fun doWork(): Result {
        val p = RLLivePlugin.prefs(ctx)
        try { remindCheck(ctx) } catch (e: Exception) {}
        try { foodCheck(ctx) } catch (e: Exception) {}
        try { coachCheck(ctx) } catch (e: Exception) {}
        val c = cfg(ctx) ?: return Result.success()
        try {
            // Économie de lectures Firestore : rien la nuit (minuit à 7 h), les fiches des amis au plus une fois par heure
            val hour = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY)
            if (hour < 7 && p.getBoolean("bgInit", false)) return Result.success()
            // Quota Firebase (plan gratuit, 50 000 lectures par jour pour toute l'appli) : au plus une vérification réseau toutes les 2 h,
            // même si une ancienne planification à 15 min tourne encore sur ce téléphone.
            val nowNet = System.currentTimeMillis()
            // Audit du 2026-12-25 (P6) : un téléphone où l'appli n'est plus ouverte n'interroge plus la base pour rien.
            // Après 2 jours sans ouverture : toutes les 6 h. Après 7 jours : plus rien, jusqu'à la prochaine ouverture (bgOpen, écrit par RLLivePlugin).
            var open = p.getLong("bgOpen", 0L); if (open == 0L) { open = nowNet; p.edit().putLong("bgOpen", nowNet).apply() }
            val idle = nowNet - open
            if (idle > 7 * 86_400_000L) return Result.success()
            val gap = if (idle > 2 * 86_400_000L) 350 * 60_000L else 110 * 60_000L
            if (p.getBoolean("bgInit", false) && nowNet - p.getLong("bgNetT", 0L) < gap) return Result.success()
            p.edit().putLong("bgNetT", nowNet).apply()
            val key = c.optString("key"); val pid = c.optString("pid"); val uid = c.optString("uid")
            var rt = p.getString("bgRt", null) ?: c.optString("rt")
            if (key.isEmpty() || pid.isEmpty() || uid.isEmpty() || rt.isNullOrEmpty()) return Result.success()
            // Jeton d'accès à partir de la connexion gardée par l'appli
            val (tc, tt) = http("https://securetoken.googleapis.com/v1/token?key=$key", "POST", "grant_type=refresh_token&refresh_token=" + URLEncoder.encode(rt, "UTF-8"))
            if (tc != 200) { p.edit().putString("bgErr", "token $tc").apply(); return Result.success() }
            val tj = JSONObject(tt); val tok = tj.optString("id_token"); tj.optString("refresh_token").takeIf { it.isNotEmpty() }?.let { rt = it; p.edit().putString("bgRt", it).apply() }
            val base = "https://firestore.googleapis.com/v1/projects/$pid/databases/(default)/documents"
            val first = !p.getBoolean("bgInit", false)
            val fr = RLLivePlugin.lang(ctx) != "en"
            val notes = ArrayList<Pair<String, String>>()
            val ptNotes = ArrayList<String>(); var ptGo = "" // entraîneur et clients : jamais le contenu, seulement « X t'a écrit »
            val goFrom = HashSet<String>() // amis qui ont commencé une séance depuis la dernière vérification (message « go »)

            // Audit du 2026-12-25 (S6) : la liste d'amis et la liste de blocage d'abord. Une notification ne vient que d'un ami (ou d'une demande d'ami),
            // jamais d'une personne bloquée, et le nom affiché n'est jamais un texte choisi par un inconnu.
            val friends = c.optJSONArray("fr") ?: JSONArray()
            val frIds = HashSet<String>(); val frName = HashMap<String, String>()
            for (i in 0 until friends.length()) friends.optJSONArray(i)?.let { a -> a.optString(0).takeIf { it.isNotEmpty() }?.let { frIds.add(it); frName[it] = a.optString(1) } }
            val pushed = HashSet<String>(); try { JSONArray(p.getString("bgPushed", "[]")).let { a -> for (i in 0 until a.length()) pushed.add(a.optString(i)) } } catch (e: Exception) {}
            val blocked = HashSet<String>(); c.optJSONArray("bl")?.let { b -> for (i in 0 until b.length()) blocked.add(b.optString(i)) }
            fun clean(x: String) = x.filter { it.isLetterOrDigit() || it == ' ' || it == '-' || it == '\'' || it == '.' || it == '_' }.trim().take(24)
            fun txt(x: String) = x.filter { !it.isISOControl() }.trim().take(40)   // texte libre d'un ami (nom de routine) : une ligne, 40 caractères

            // 1) Messages reçus
            val seen = try { JSONArray(p.getString("bgSeen", "[]")) } catch (e: Exception) { JSONArray() }
            val seenSet = HashSet<String>(); for (i in 0 until seen.length()) seenSet.add(seen.optString(i))
            // Seulement les messages plus récents que le dernier vu : un message déjà lu n'est pas relu (et pas refacturé)
            val inT = p.getString("bgInT", "") ?: ""
            // 10 min de marge : l'heure d'un message vient du téléphone de l'ami, qui peut retarder un peu (les doublons sont écartés par bgSeen)
            val inQ = if (inT.isEmpty()) "" else try { java.time.Instant.parse(inT).minusSeconds(600).toString() } catch (e: Exception) { "" }
            val q = JSONObject().put("structuredQuery", JSONObject().put("from", JSONArray().put(JSONObject().put("collectionId", "m")))
                .put("where", JSONObject().put("fieldFilter", JSONObject().put("field", JSONObject().put("fieldPath", "t")).put("op", "GREATER_THAN").put("value", JSONObject().put("stringValue", inQ))))
                .put("limit", 30))
            val (ic, itxt) = http("$base/inbox/$uid:runQuery", "POST", q.toString(), tok, json = true)
            if (ic == 200) {
                val arr = try { JSONArray(itxt) } catch (e: Exception) { JSONArray() }
                val docs = JSONArray(); var maxT = inT
                for (i in 0 until arr.length()) { val d = arr.optJSONObject(i)?.optJSONObject("document") ?: continue; docs.put(d); val t = str(d.optJSONObject("fields"), "t"); if (t > maxT) maxT = t }
                if (maxT != inT) p.edit().putString("bgInT", maxT).apply()
                for (i in 0 until docs.length()) {
                    val d = docs.optJSONObject(i) ?: continue; val id = d.optString("name").substringAfterLast('/')
                    if (id.isEmpty() || seenSet.contains(id)) continue
                    seenSet.add(id); seen.put(id)
                    val f = d.optJSONObject("fields"); val from = str(f, "from"); val type = str(f, "type")
                    if (from.isEmpty() || blocked.contains(from)) continue                 // bloqué : aucune notification
                    val known = frIds.contains(from)
                    if (!known && type != "req" && type != "pt") continue                 // un inconnu ne peut envoyer qu'une demande d'ami
                    // le nom affiché vient de MA liste d'amis ; sinon un texte neutre, jamais le texte que l'autre a choisi
                    val n = (if (known) clean(frName[from].orEmpty()) else "").ifEmpty { if (known) (if (fr) "Un ami" else "A friend") else (if (fr) "Un joueur" else "A player") }
                    if (type == "go") goFrom.add(from)
                    if (type == "pt") {
                        // Mon entraîneur : seulement celui à qui j'ai donné accès. Mes clients : seulement si je suis entraîneur (l'appli vérifie la fiche à l'ouverture)
                        val k = str(f, "k"); val coach = c.optString("pt", ""); val mine = coach.isNotEmpty() && from == coach
                        val w = if (known) n else if (mine) (if (fr) "Ton entraîneur" else "Your trainer") else (if (fr) "Un client" else "A client")
                        val tx = when {
                            mine && k == "m" -> if (fr) "$w t'a écrit" else "$w wrote to you"
                            mine && k == "p" -> if (fr) "$w t'envoie quelque chose" else "$w sent you something"
                            c.optInt("pc") == 1 && k == "r" -> if (fr) "$w t'a répondu" else "$w replied to you"
                            c.optInt("pc") == 1 && k == "b" -> if (fr) "$w a envoyé son bilan" else "$w sent their check-in"
                            c.optInt("pc") == 1 && k == "n" -> if (known) (if (fr) "$w est maintenant ton client" else "$w is now your client") else (if (fr) "Tu as un nouveau client" else "You have a new client")
                            else -> null
                        }
                        if (tx != null && !ptNotes.contains(tx)) { ptNotes.add(tx); ptGo = if (k == "m" || k == "p") "mycoach" else "clients" }
                        continue
                    }
                    val msg = when (type) {
                        "req" -> (if (fr) "Demande d'ami" else "Friend request") to (if (fr) "$n veut être ton ami" else "$n wants to be your friend")
                        "acc" -> (if (fr) "Nouvel ami" else "New friend") to (if (fr) "$n a accepté ta demande" else "$n accepted your request")
                        "add" -> (if (fr) "Nouvel ami" else "New friend") to (if (fr) "$n t'a ajouté en ami" else "$n added you as a friend")
                        "cheer" -> (if (fr) "Encouragement" else "Cheer") to (if (fr) "$n t'encourage" else "$n cheered you on")
                        "sh" -> (if (fr) "Partage reçu" else "Shared with you") to (if (fr) "$n te partage quelque chose" else "$n shared something with you")
                        "ch" -> (if (fr) "Nouveau défi" else "New challenge") to (if (fr) "$n te lance un défi" else "$n challenged you")
                        "cm" -> (if (fr) "Commentaire" else "Comment") to (if (fr) "$n a commenté ta séance" else "$n commented on your workout")
                        "go" -> {
                            // un ami commence sa séance : seulement si c'est récent (moins de 3 h)
                            val t = try { java.time.Instant.parse(str(f, "t")).toEpochMilli() } catch (e: Exception) { 0L }
                            val rn = txt(str(f, "rn"))
                            if (System.currentTimeMillis() - t > 3 * 3600_000L) null
                            else (if (fr) "Séance commencée" else "Workout started") to (if (fr) (if (rn.isEmpty()) "$n commence sa séance" else "$n commence sa séance : $rn") else (if (rn.isEmpty()) "$n is starting a workout" else "$n is starting a workout: $rn"))
                        }
                        else -> null
                    }
                    if (msg != null && !pushed.contains(id)) notes.add(msg) // déjà annoncé tout de suite : pas une deuxième fois
                }
                while (seen.length() > 200) seen.remove(0)
                p.edit().putString("bgSeen", seen.toString()).apply()
            }

            // 2) Dernière séance de chaque ami (petit champ « last » de sa fiche)
            val last = try { JSONObject(p.getString("bgLast2", "{}")) } catch (e: Exception) { JSONObject() }
            // Raid de la semaine (résumé laissé par l'appli) et la dernière attaque d'un coéquipier
            val ra = c.optJSONObject("ra"); val raWk = ra?.optString("wk") ?: ""
            var hitN = ""; var hitT = 0L
            /* nm : le nom que J'AI pour cette personne (liste d'amis, liste de la guilde) ; vide = « Un coéquipier » */
            fun rhSeen(f: JSONObject?, nm: String) {
                val rh = f?.optJSONObject("rh")?.optJSONObject("mapValue")?.optJSONObject("fields") ?: return
                val t = num(rh, "t"); if (raWk.isNotEmpty() && str(rh, "wk") == raWk && t > hitT) { hitT = t; hitN = clean(nm) }
            }
            // Fiches des amis : seulement celles des amis qui ont commencé une séance (leur « dernière séance » a pu changer),
            // 10 au plus, en une seule requête groupée. Un ami reste en attente 6 h, le temps de finir sa séance.
            val nowMs = System.currentTimeMillis()
            val pend = try { JSONObject(p.getString("bgPend", "{}") ?: "{}") } catch (e: Exception) { JSONObject() }
            goFrom.forEach { if (frIds.contains(it) && !pend.has(it)) pend.put(it, nowMs) }
            pend.keys().asSequence().toList().forEach { if (nowMs - pend.optLong(it) > 6 * 3600_000L || !frIds.contains(it)) pend.remove(it) }
            val ask = pend.keys().asSequence().toList().take(10)
            if (ask.isNotEmpty()) {
                val body = JSONObject().put("documents", JSONArray(ask.map { "projects/$pid/databases/(default)/documents/users/$it" }))
                    .put("mask", JSONObject().put("fieldPaths", JSONArray(listOf("last", "name", "rh"))))
                val (bc, bt) = http("$base:batchGet", "POST", body.toString(), tok, json = true)
                if (bc == 200) {
                    val arr = try { JSONArray(bt) } catch (e: Exception) { JSONArray() }
                    for (k in 0 until arr.length()) {
                        val d = arr.optJSONObject(k)?.optJSONObject("found") ?: continue
                        val fu = d.optString("name").substringAfterLast('/'); val f = d.optJSONObject("fields") ?: continue
                        if (blocked.contains(fu)) continue
                        rhSeen(f, frName[fu] ?: "")
                        val lf = f.optJSONObject("last")?.optJSONObject("mapValue")?.optJSONObject("fields") ?: continue
                        val sid = str(lf, "id"); if (sid.isEmpty() || last.optString(fu) == sid) continue
                        last.put(fu, sid); pend.remove(fu) // séance terminée : plus besoin de relire cet ami
                        val dd = str(lf, "d"); val tms = try { java.time.Instant.parse(dd).toEpochMilli() } catch (e: Exception) { 0L }
                        if (nowMs - tms > 36 * 3600_000L) continue
                        val name = clean(frName[fu].orEmpty()).ifEmpty { clean(str(f, "name")) }.ifEmpty { if (fr) "Un ami" else "A friend" }
                        val rn = txt(str(lf, "n"))
                        notes.add((if (fr) "Séance terminée" else "Workout done") to (if (fr) "$name a terminé $rn" else "$name finished $rn"))
                    }
                }
            }
            p.edit().putString("bgPend", pend.toString()).apply()
            // Coéquipiers de guilde qui ne sont pas mes amis : au plus toutes les 3 h, pour économiser les lectures
            val rm = c.optJSONArray("rm")
            if (ra != null && rm != null && System.currentTimeMillis() - p.getLong("bgRmT", 0L) > 6 * 3600_000L) { // au plus toutes les 6 h, 10 coéquipiers
                p.edit().putLong("bgRmT", System.currentTimeMillis()).apply()
                for (i in 0 until minOf(rm.length(), 10)) {
                    val a = rm.optJSONArray(i) ?: continue; val mu = a.optString(0); if (mu.isEmpty() || mu == uid || frIds.contains(mu)) continue
                    val (mc, mt) = http("$base/users/$mu?mask.fieldPaths=rh", token = tok)
                    if (mc == 200) rhSeen(JSONObject(mt).optJSONObject("fields"), if (blocked.contains(mu)) "" else a.optString(1))   // bloqué : son attaque compte, son nom ne s'affiche pas
                }
            }
            var raNote: Pair<String, String>? = null; var raKey = ""
            if (ra != null && ra.optInt("can") == 1) {
                val now = System.currentTimeMillis(); val end = ra.optLong("end"); val mine = ra.optLong("mt"); val left = end - now
                val hr = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY)
                val sent = p.getString("bgRaN", "") ?: ""; val bn = ra.optString("bn"); val en = ra.optInt("en")
                val pts = if (fr) "Tu as $en points d'énergie à dépenser contre $bn." else "You have $en energy points to spend on $bn."
                if (left > 0 && hr in 10..21) {
                    if (left <= 48 * 3600_000L) {
                        val k = raWk + if (left <= 24 * 3600_000L) ":1" else ":2"
                        if (!sent.split(',').contains(k)) { raKey = k; raNote = (if (fr) "Plus que ${if (left <= 24 * 3600_000L) "1 jour" else "2 jours"} avant la fin du raid" else "Only ${if (left <= 24 * 3600_000L) "1 day" else "2 days"} left in the raid") to pts }
                    }
                    val today = java.time.LocalDate.now().toString()
                    if (raNote == null && hitT > mine && hitT > p.getLong("bgRaT", 0L) && now - hitT < 36 * 3600_000L && now - mine > 20 * 3600_000L && !sent.split(',').contains("t$today")) {
                        raKey = "t$today"; raNote = (if (fr) "Ton équipe frappe $bn sans toi" else "Your team is hitting $bn without you") to ((if (fr) "${hitN.ifEmpty { "Un coéquipier" }} vient d'attaquer. " else "${hitN.ifEmpty { "A teammate" }} just attacked. ") + pts)
                    }
                }
                if (hitT > p.getLong("bgRaT", 0L) && (raNote != null || first)) p.edit().putLong("bgRaT", hitT).apply()
            }
            if (raNote != null && !first && !RLLivePlugin.fg) {
                RLLivePlugin.channels(ctx)
                val b = NotificationCompat.Builder(ctx, RLLivePlugin.CH_SOCIAL)
                    .setSmallIcon(R.drawable.ic_stat_rl).setContentTitle(raNote.first).setContentText(raNote.second)
                    .setStyle(NotificationCompat.BigTextStyle().bigText(raNote.second))
                    .setContentIntent(RLLivePlugin.openIntent(ctx, "raid", 31)).setAutoCancel(true)
                try { NotificationManagerCompat.from(ctx).notify(NID_BASE + 1, b.build()) } catch (e: SecurityException) {}
                val old = (p.getString("bgRaN", "") ?: "").split(',').filter { it.isNotEmpty() }.takeLast(9)
                p.edit().putString("bgRaN", (old + raKey).joinToString(",")).apply()
            }

            p.edit().putString("bgLast2", last.toString()).putLong("bgLast", System.currentTimeMillis()).putString("bgErr", "").putBoolean("bgInit", true).apply()

            // 3) Notifications (pas la première fois : on ne réveille pas pour l'ancien ; pas si l'appli est ouverte)
            if (!first && !RLLivePlugin.fg && ptNotes.isNotEmpty()) {
                RLLivePlugin.channels(ctx)
                val st = NotificationCompat.InboxStyle(); ptNotes.take(6).forEach { st.addLine(it) }
                val b = NotificationCompat.Builder(ctx, RLLivePlugin.CH_SOCIAL)
                    .setSmallIcon(R.drawable.ic_stat_rl).setContentTitle(if (fr) "Entraîneur" else "Coaching").setContentText(ptNotes.last()).setStyle(st)
                    .setContentIntent(RLLivePlugin.openIntent(ctx, ptGo, 33)).setAutoCancel(true)
                try { NotificationManagerCompat.from(ctx).notify(NID_BASE + 20, b.build()) } catch (e: SecurityException) {}
            }
            if (!first && !RLLivePlugin.fg && notes.isNotEmpty()) {
                RLLivePlugin.channels(ctx)
                val nm = NotificationManagerCompat.from(ctx)
                val b = NotificationCompat.Builder(ctx, RLLivePlugin.CH_SOCIAL)
                    .setSmallIcon(R.drawable.ic_stat_rl)
                    .setContentIntent(RLLivePlugin.openIntent(ctx, "friends", 30))
                    .setAutoCancel(true)
                    .setCategory(NotificationCompat.CATEGORY_SOCIAL)
                if (notes.size == 1) b.setContentTitle(notes[0].first).setContentText(notes[0].second)
                else {
                    val st = NotificationCompat.InboxStyle(); notes.take(6).forEach { st.addLine(it.second) }
                    b.setContentTitle(if (fr) "${notes.size} nouvelles de tes amis" else "${notes.size} updates from your friends").setContentText(notes[0].second).setStyle(st)
                }
                try { nm.notify(NID_BASE, b.build()) } catch (e: SecurityException) {}
            }
        } catch (e: Exception) {
            p.edit().putString("bgErr", (e.javaClass.simpleName + " " + (e.message ?: "")).take(120)).apply()
        }
        return Result.success()
    }
}
