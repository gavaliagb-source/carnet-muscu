package app.runelift.wear

import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import com.google.android.gms.wearable.DataMapItem
import com.google.android.gms.wearable.Wearable
import org.json.JSONArray
import org.json.JSONObject

/* État partagé de la montre.
   - phone : la séance (ou les routines) envoyée par le téléphone.
   - local : une séance faite sur la montre seule (téléphone loin ou appli fermée), gardée sur la montre
     puis envoyée au téléphone à la fin. */
object WS {
    private var base: JSONObject? = null    // dernier état du téléphone, tel quel
    private var phone: JSONObject? = null   // ce qui est affiché : base + ordres pas encore confirmés (Cmds)
    private var local: JSONObject? = null
    val st: JSONObject? get() = local ?: phone
    val pending = HashMap<String, Long>()
    val halfP = HashMap<String, Long>()   // premier côté validé, en attente de la réponse du téléphone
    var restEnd = 0L
    var restTot = 0
    var restBuzzed = 0L
    var bpm = 0
    var bpmT = 0L
    var exSel = -1
    var selE = -1; var selS = -1 // série choisie avec les flèches (prioritaire tant que non cochée)
    data class SetEdit(val weight: Double? = null, val reps: Int? = null) {
        fun applyTo(target: JSONObject) {
            weight?.let { target.put("w", it) }
            reps?.let { target.put("r", it) }
        }
    }
    val edits = HashMap<String, SetEdit>()
    var lastState = 0L
    @Volatile var ver = 0          // change à chaque modification de la séance (évite de tout recalculer)
    private var lastFlush = 0L
    private var hrl = JSONArray()
    private var startWait: String? = null
    private var startTag = 0L
    private var endedId: String? = null   // séance du téléphone terminée/abandonnée depuis la montre
    private var app: Context? = null
    private val ui = ArrayList<() -> Unit>()
    private val main = Handler(Looper.getMainLooper())

    fun isLocal() = local != null

    /* Mode démo (tests sur émulateur seulement : lancé avec l'option rl_demo). */
    fun demo(ctx: Context) { init(ctx); local = null; saveLocal(); update(Demo.JSON) }
    /* Test émulateur : cardio sur tapis lancé « depuis le téléphone ». */
    fun demoCardio(ctx: Context, k: String) {
        init(ctx); local = null; saveLocal()
        val now = System.currentTimeMillis()
        val o = JSONObject(Demo.JSON).put("on", 1).put("id", "cardio-$now").put("st", java.time.Instant.ofEpochMilli(now).toString())
            .put("cl", JSONObject().put("t0", now).put("pms", 0).put("pat", 0).put("g", 1).put("sp", 1).put("k", k).put("st", 1).put("km", 0).put("kc", 0).put("mx", 190))
        update(o.toString())
    }

    /* Test émulateur : séance d'étirements, minuteur ou chronomètre menée « par le téléphone ». */
    fun demoRb(ctx: Context, k: String) {
        init(ctx); local = null; saveLocal()
        val now = System.currentTimeMillis()
        val rb = when (k) {
            "tm" -> JSONObject().put("k", "tm").put("n", "Burpees").put("s", "2/8 · Tabata").put("p", 0).put("nx", 1).put("x", "12 réps")
            "ch" -> JSONObject().put("k", "ch").put("n", "").put("s", "Tour 3").put("p", 0).put("nx", 1).put("t0", now - 754000)
            "pz" -> JSONObject().put("k", "st").put("n", "Étirement des ischio-jambiers debout").put("s", "Côté droit · 3/9").put("p", 1).put("nx", 1).put("l", 17)
            else -> JSONObject().put("k", "st").put("n", "Étirement des ischio-jambiers debout").put("s", "Côté gauche · 3/9").put("p", 0).put("nx", 1).put("e", now + 42000)
        }
        update(JSONObject(Demo.JSON).put("on", 0).put("rb", rb).toString())
    }

    /* À appeler au démarrage de chaque composant : récupère la séance locale et le dernier état du téléphone. */
    fun init(ctx: Context) {
        if (app != null) return
        app = ctx.applicationContext
        val p = prefs()
        try { p.getString("local", null)?.let { local = JSONObject(it) } } catch (e: Exception) {}
        try { p.getString("hrl", null)?.let { hrl = JSONArray(it) } } catch (e: Exception) {}
        try { Cmds.load(p.getString("cmds", null)) } catch (e: Exception) {}
        try { if (base == null) p.getString("phone", null)?.let { base = JSONObject(it); phone = Cmds.view(base) } } catch (e: Exception) {}
    }
    private fun prefs() = app!!.getSharedPreferences("rl_ws", Context.MODE_PRIVATE)
    private fun saveLocal() {
        ver++
        val a = app ?: return
        a.getSharedPreferences("rl_ws", Context.MODE_PRIVATE).edit()
            .putString("local", local?.toString()).putString("hrl", hrl.toString()).apply()
    }

    fun onUi(f: () -> Unit) { ui.add(f) }
    fun offUi(f: () -> Unit) { ui.remove(f) }
    private var lastTile = 0L
    fun changed() {
        main.post { ui.toList().forEach { it() } }
        val c = app ?: return
        restArm(c)
        RbOngoing.sync(c)
        val now = System.currentTimeMillis()
        if (now - lastTile > 5000) { lastTile = now; RLTile.refresh(c) }
    }
    fun on() = if (local != null) true else phoneOn()
    fun phoneOn() = phone?.optInt("on", 0) == 1 && phone?.optInt("ended", 0) != 1 && (endedId == null || phone?.optString("id") != endedId)
    fun en() = st?.optString("lang") == "en"
    fun t(fr: String, en: String) = if (en()) en else fr
    fun routines(): JSONArray? = phone?.optJSONArray("rts")
    fun mine(): JSONArray? = phone?.optJSONArray("mine")

    /* Remplacer un exercice (machine prise, etc.). */
    /* Tes exercices (pour « Remplacer ») : liste envoyée par le téléphone, sinon ceux de tes routines. */
    fun mineList(): List<Pair<String, String>> {
        val out = ArrayList<Pair<String, String>>(); val seen = HashSet<String>()
        fun add(n: String, i: String) { if (n.isNotEmpty() && seen.add(n.lowercase())) out.add(n to i) }
        val m = mine()
        if (m != null) for (k in 0 until m.length()) { val o = m.optJSONObject(k); if (o != null) add(o.optString("n"), o.optString("i")) else add(m.optString(k), imgOf(m.optString(k))) }
        val rts = routines()
        if (rts != null) for (r in 0 until rts.length()) { val ex = rts.optJSONObject(r)?.optJSONArray("ex") ?: continue; for (k in 0 until ex.length()) { val o = ex.optJSONObject(k) ?: continue; add(o.optString("n"), o.optString("i")) } }
        return out
    }
    /* Exercices similaires : ceux de la séance, sinon ceux connus dans tes routines pour le même exercice. */
    fun altOf(e: Int): JSONArray? {
        val x = ex(e) ?: return null
        x.optJSONArray("alt")?.let { if (it.length() > 0) return it }
        val n = x.optString("n"); val rts = routines() ?: return null
        for (r in 0 until rts.length()) { val ex = rts.optJSONObject(r)?.optJSONArray("ex") ?: continue; for (k in 0 until ex.length()) { val o = ex.optJSONObject(k) ?: continue; if (o.optString("n") == n) o.optJSONArray("alt")?.let { if (it.length() > 0) return it } } }
        return null
    }
    fun imgOf(n: String): String {
        val rts = routines() ?: return ""
        for (r in 0 until rts.length()) { val ex = rts.optJSONObject(r)?.optJSONArray("ex") ?: continue; for (k in 0 until ex.length()) { val o = ex.optJSONObject(k) ?: continue; if (o.optString("n") == n && o.optString("i").isNotEmpty()) return o.optString("i") } }
        return ""
    }

    fun swap(ctx: Context, e: Int, n: String, l: String?, img: String = "") {
        if (queued()) { val m = JSONObject().put("nn", n); if (!l.isNullOrEmpty()) m.put("l", l); order(ctx, "swap", e, -1, m); changed(); return }
        if (local == null) { val m = JSONObject().put("a", "swap").put("e", e).put("n", n); if (!l.isNullOrEmpty()) m.put("l", l); send(ctx, m); return }
        val x = ex(e) ?: return
        x.put("n", n).put("i", img).put("alt", JSONArray())
        val ss = x.optJSONArray("s") ?: JSONArray()
        for (k in 0 until ss.length()) { val y = ss.optJSONObject(k) ?: continue; if (y.optInt("d", 0) != 1) y.put("w", "").put("p", "") }
        edits.keys.removeIf { it.startsWith("$e:") }
        saveLocal(); changed()
    }

    fun ex(e: Int): JSONObject? = st?.optJSONArray("ex")?.optJSONObject(e)
    fun nEx() = st?.optJSONArray("ex")?.length() ?: 0
    fun nSets(e: Int) = ex(e)?.optJSONArray("s")?.length() ?: 0
    fun set(e: Int, s: Int): JSONObject? = ex(e)?.optJSONArray("s")?.optJSONObject(s)
    fun isDone(e: Int, s: Int) = set(e, s)?.optInt("d", 0) == 1 || pending.containsKey("$e:$s")
    fun doneCount(): Pair<Int, Int> { var d = 0; var n = 0; for (e in 0 until nEx()) for (s in 0 until nSets(e)) { n++; if (isDone(e, s)) d++ }; return d to n }

    /* Série en cours : la première non cochée, en partant de l'exercice choisi. */
    fun cur(): Pair<Int, Int>? {
        val n = nEx(); if (n == 0) return null
        if (selE == exSel && exSel in 0 until n && selS in 0 until nSets(exSel) && !isDone(exSel, selS)) return exSel to selS
        val order = if (exSel in 0 until n) (exSel until n) + (0 until exSel) else (0 until n)
        for (e in order) for (s in 0 until nSets(e)) if (!isDone(e, s)) return e to s
        return null
    }

    /* Toute heure du téléphone (repos, étape, départ de séance) passe par ptime() avant d'être comparée à l'heure de la montre ; phoneNow() = l'heure du téléphone. */
    fun ptime(x: Long): Long = if (x > 0L) x + Clock.off else x
    fun phoneNow(): Long = System.currentTimeMillis() - Clock.off
    private var pingT = 0L; private var pingG = 0; private var pongG = 0; private var miss = 0
    /* Rafale de 4 « ping » : à l'ouverture, puis toutes les 3 min pendant une séance (10 min si le téléphone ne répond pas : vieille appli). */
    fun sync(ctx: Context, force: Boolean = false) {
        val el = android.os.SystemClock.elapsedRealtime(); val wait = if (miss > 1) 600_000L else if (force) 5_000L else 180_000L
        if (pingT != 0L && el - pingT < wait) return
        miss = if (pingG != 0 && pongG != pingG) miss + 1 else 0
        pingT = el; pingG = (el / 1000L).toInt() + 1; val g = pingG; val a = ctx.applicationContext
        for (k in 0 until 4) main.postDelayed({
            Wearable.getNodeClient(a).connectedNodes.addOnSuccessListener { nodes -> nodes.forEach {
                /* l'heure est prise au tout dernier moment, juste avant l'envoi */
                Wearable.getMessageClient(a).sendMessage(it.id, "/rl/cmd", JSONObject().put("a", "ping").put("g", g).put("t", System.currentTimeMillis()).toString().toByteArray(Charsets.UTF_8))
            } }
        }, k * 300L)
    }
    fun pong(o: JSONObject, now: Long) {
        val g = o.optInt("g"); if (g != pingG) return
        pongG = g; miss = 0
        reclock(Clock.pong(o.optLong("t"), o.optLong("p"), now, g))
    }
    /* L'écart a changé : le repos et le réveil d'étape déjà posés sont décalés d'autant. */
    private fun reclock(d: Long) {
        if (kotlin.math.abs(d) < 15L) return
        if (local == null && restPhone && restEnd > 0L) { val same = restBuzzed == restEnd; restEnd += d; if (same) restBuzzed = restEnd }
        phone?.let { rbChanged(it, it) }
        changed()
    }
    private var restPhone = false   // restEnd vient du téléphone (et non d'une série cochée ici à l'instant)

    /* Petit message « live » : seulement les heures des minuteurs, reçu bien avant l'état complet. Ignoré si la montre n'a pas encore cette séance. */
    private var liveO: JSONObject? = null
    /* a est parti du téléphone avant b (au-delà d'une minute : l'horloge du téléphone a été changée, on ne compare plus). */
    private fun older(a: JSONObject, b: JSONObject?): Boolean { val d = (b?.optLong("pn", 0L) ?: 0L) - a.optLong("pn", 0L); return a.optLong("pn", 0L) > 0L && d in 1L..60_000L }
    private fun sameWo(a: JSONObject, b: JSONObject) = a.optInt("on", 0) == b.optInt("on", 0) && (a.optInt("on", 0) == 0 || a.optString("id") == b.optString("id"))
    private fun over(o: JSONObject, l: JSONObject): JSONObject {
        if (l.optInt("on", 0) == 1) {
            o.put("re", l.optLong("re", 0L)).put("rt", l.optInt("rt", 0))
            val c = o.optJSONObject("cl"); val n = l.optJSONObject("cl")
            if (c != null && n != null) for (k in listOf("t0", "pms", "pat")) c.put(k, n.optLong(k))
        } else { val r = l.optJSONObject("rb"); if (r != null) o.put("rb", r) else o.remove("rb") }
        return o.put("pn", l.optLong("pn", 0L))
    }
    fun live(j: String) {
        val l = try { JSONObject(j) } catch (e: Exception) { return }
        if (older(l, liveO)) return
        liveO = l
        val p = base ?: return
        if (older(l, p) || !sameWo(p, l)) return
        update(over(JSONObject(p.toString()), l).toString())
    }

    /* fresh = reçu à l'instant (et non relu à l'ouverture : son âge n'est pas un écart d'horloge). */
    fun update(j: String, fresh: Boolean = true) {
        val o = try { JSONObject(j) } catch (e: Exception) { return }
        /* État complet parti avant le dernier petit message : les heures du message, plus récentes, gagnent. */
        liveO?.let { if (older(o, it) && sameWo(o, it)) over(o, it) }
        if (fresh) Clock.sample(o.optLong("pn", 0L), System.currentTimeMillis())
        val old = phone
        val exK = if (exSel >= 0) ex(exSel)?.optString("k") ?: "" else ""
        Cmds.ack(o); base = o; phone = Cmds.view(o); keepCmds()
        /* Un exercice déplacé au téléphone : celui choisi sur la montre reste choisi. */
        if (local == null && exK.isNotEmpty() && ex(exSel)?.optString("k") != exK) { val was = exSel; exSel = (0 until nEx()).firstOrNull { ex(it)?.optString("k") == exK } ?: -1; if (selE == was) selE = -1 }
        rbChanged(old, o)
        ver++
        app?.let { try { it.getSharedPreferences("rl_ws", Context.MODE_PRIVATE).edit().putString("phone", o.toString()).apply() } catch (e: Exception) {} }
        val now = System.currentTimeMillis()
        lastState = now
        val pt = o.optLong("pr", 0L)
        if (pt > 0 && pt != prSeen) { prSeen = pt; if (now - pt in 0L..20000L) prFlash = true }
        if (phone?.optInt("on", 0) != 1) endedId = null
        if (phoneOn()) startWait = null
        if (Cmds.size() > 0) app?.let { if (now - pumpT > 1500) pump(it) } else main.removeCallbacks(pumpRun)
        if (now - lastFlush > 20000) app?.let { lastFlush = now; flush(it) }
        if (local != null) { changed(); return }   // séance sur la montre seule : on garde la nôtre
        if (old == null || old.optString("id") != o.optString("id")) { exSel = -1; pending.clear(); halfP.clear(); edits.clear() }
        pending.entries.removeIf { (k, t0) ->
            val p = k.split(":"); val e = p[0].toInt(); val s = p[1].toInt()
            set(e, s)?.optInt("d", 0) == 1 || now - t0 > 30000
        }
        halfP.entries.removeIf { (k, t0) ->
            val p = k.split(":"); val x = set(p[0].toInt(), p[1].toInt())
            x == null || x.optInt("h", 0) == 1 || x.optInt("d", 0) == 1 || now - t0 > 30000
        }
        val re = ptime(o.optLong("re", 0))
        if (re > now) { restEnd = re; restPhone = true; restTot = o.optInt("rt", restTot) }
        else if (pending.isEmpty() && halfP.isEmpty() && Cmds.size() == 0 && restEnd > now) restEnd = 0
        if (!on()) { restEnd = 0; pending.clear(); halfP.clear(); exSel = -1; edits.clear() }
        changed()
    }

    fun load(ctx: Context) {
        init(ctx)
        Wearable.getDataClient(ctx).dataItems.addOnSuccessListener { buf ->
            var j: String? = null
            for (it in buf) if (it.uri.path == "/rl/state") j = DataMapItem.fromDataItem(it).dataMap.getString("j")
            buf.release()
            if (j != null) update(j, false)
        }
        flush(ctx); if (Cmds.size() > 0) pump(ctx.applicationContext); sync(ctx, true)
    }

    fun send(ctx: Context, body: JSONObject) {
        val data = body.toString().toByteArray(Charsets.UTF_8)
        val a = ctx.applicationContext
        Wearable.getNodeClient(a).connectedNodes.addOnSuccessListener { nodes ->
            nodes.forEach { Wearable.getMessageClient(a).sendMessage(it.id, "/rl/cmd", data) }
        }
    }

    /* ---------- Ordres numérotés (Cmds) : renvoyés jusqu'à la réponse du téléphone ---------- */
    private fun queued() = local == null && Cmds.can(base)
    private fun keepCmds() { try { app?.getSharedPreferences("rl_ws", Context.MODE_PRIVATE)?.edit()?.putString("cmds", Cmds.save())?.apply() } catch (e: Exception) {} }
    private var pumpT = 0L; private var pumpN = 0
    private val pumpRun = Runnable { app?.let { pump(it) } }
    private fun pump(ctx: Context) {
        val m = Cmds.message() ?: return
        pumpT = System.currentTimeMillis(); send(ctx, m)
        /* 3 s, 6 s, 12 s, puis toutes les 20 s ; et tout de suite dès qu'un état du téléphone arrive ou que l'écran se rouvre. */
        main.removeCallbacks(pumpRun); main.postDelayed(pumpRun, minOf(20_000L, 3_000L shl minOf(pumpN, 3))); pumpN++
    }
    private fun order(ctx: Context, a: String, e: Int = -1, s: Int = -1, more: JSONObject? = null) {
        val b = base ?: return
        Cmds.add(b, a, e, s, System.currentTimeMillis(), phoneNow(), more)
        phone = Cmds.view(b); keepCmds(); ver++; pumpN = 0; pump(ctx.applicationContext)
    }
    /* Les réglages faits sur la montre suivent la série (son identifiant), pas sa position. */
    private fun key(e: Int, s: Int): String = set(e, s)?.optString("k")?.takeIf { it.isNotEmpty() } ?: "$e:$s"

    /* Charge et répétitions affichées : celles modifiées sur la montre, sinon celles de la séance. */
    fun w(e: Int, s: Int): Double = edits[key(e, s)]?.weight ?: set(e, s)?.optDouble("w", 0.0) ?: 0.0
    fun r(e: Int, s: Int): Double = edits[key(e, s)]?.reps?.toDouble() ?: set(e, s)?.optDouble("r", 0.0) ?: 0.0
    fun hasW(e: Int, s: Int) = edits[key(e, s)]?.weight != null || (set(e, s)?.optString("w") ?: "").isNotEmpty()
    fun step() = 0.5
    fun adjust(e: Int, s: Int, field: Int, d: Double, quiet: Boolean = false) {
        if (isDone(e, s) || set(e, s) == null) return
        val k = key(e, s)
        val edit = edits[k] ?: SetEdit()
        edits[k] = if (field == 0) edit.copy(weight = maxOf(0.0, Math.round((w(e, s) + d * step()) * 100) / 100.0))
            else edit.copy(reps = maxOf(1, (r(e, s) + d).toInt()))
        if (!quiet) changed()
    }

    /* Couleur principale choisie sur le téléphone (thème Runelift). */
    fun acc(): Int {
        val a = (st?.optString("acc") ?: phone?.optString("acc") ?: "").trim()
        try {
            if (a.startsWith("#")) {
                val h = if (a.length == 4) "#" + a[1] + a[1] + a[2] + a[2] + a[3] + a[3] else a
                return android.graphics.Color.parseColor(h)
            }
            val m = Regex("rgba?\\(([^)]+)\\)").find(a)
            if (m != null) { val p = m.groupValues[1].split(",").map { it.trim().toFloat().toInt() }; return android.graphics.Color.rgb(p[0], p[1], p[2]) }
        } catch (e: Exception) {}
        return android.graphics.Color.parseColor("#C6F135")
    }
    fun onAcc(): Int { val c = acc(); val l = 0.299 * android.graphics.Color.red(c) + 0.587 * android.graphics.Color.green(c) + 0.114 * android.graphics.Color.blue(c); return if (l > 150) android.graphics.Color.BLACK else android.graphics.Color.WHITE }
    fun startMs(): Long = try { java.time.Instant.parse(st?.optString("st")).toEpochMilli().let { if (local == null) ptime(it) else it } } catch (e: Exception) { System.currentTimeMillis() }
    /* Séance cardio en direct lancée depuis le téléphone (null sinon) */
    fun cl(): JSONObject? = if (local == null) phone?.optJSONObject("cl") else null
    /* Séance du téléphone hors musculation (étirements, minuteur d'intervalles, méditation, chronomètre) : la montre la suit. */
    fun rb(): JSONObject? = if (local == null && !phoneOn()) phone?.optJSONObject("rb") else null
    fun rbCmd(ctx: Context, c: String) { val k = rb()?.optString("k") ?: return; send(ctx, JSONObject().put("a", "rb").put("k", k).put("c", c).put("t", phoneNow())) }
    fun clPause(ctx: Context) { send(ctx, JSONObject().put("a", "clpause")) }
    fun clFinish(ctx: Context) { if (queued()) order(ctx, "clfinish") else send(ctx, JSONObject().put("a", "clfinish")) }
    fun elapsedMs(): Long = System.currentTimeMillis() - startMs()
    fun kcal(): Int = (5.0 * (st?.optInt("kg", 75) ?: 75) * elapsedMs() / 3600000.0).toInt()

    /* ---------- Démarrer : avec le téléphone si son appli répond, sinon seule ---------- */
    fun start(ctx: Context, rid: String) {
        init(ctx)
        if (local != null) return
        val a = ctx.applicationContext
        Wearable.getNodeClient(a).connectedNodes
            .addOnSuccessListener { nodes ->
                if (nodes.isEmpty()) { goLocal(a, rid); return@addOnSuccessListener }
                startWait = rid
                if (Cmds.size() > 0) pump(a)   // « terminer » de la séance d'avant passe en premier
                val t0 = System.currentTimeMillis()
                startTag = t0
                send(a, JSONObject().put("a", "start").put("rid", rid).put("t", t0))
                main.postDelayed({
                    if (startWait == rid && !phoneOn()) {
                        // Le téléphone n'a pas répondu à temps : la montre continue seule,
                        // et on dit au téléphone d'oublier ce démarrage s'il le reçoit plus tard.
                        send(a, JSONObject().put("a", "start-cancel").put("t", t0))
                        goLocal(a, rid)
                    }
                }, 6000)
            }
            .addOnFailureListener { goLocal(a, rid) }
    }

    /* Le téléphone répond que son appli est fermée : la montre continue seule. */
    fun noPhone(ctx: Context) { val r = startWait ?: return; goLocal(ctx.applicationContext, r) }

    private fun goLocal(ctx: Context, rid: String) {
        init(ctx)
        if (local != null || phoneOn()) return
        startWait = null
        val rts = routines() ?: return
        var r: JSONObject? = null
        for (i in 0 until rts.length()) if (rts.optJSONObject(i)?.optString("id") == rid) r = rts.optJSONObject(i)
        r ?: return
        val now = java.time.Instant.now().toString()
        val ex = JSONArray()
        val src = r.optJSONArray("ex") ?: JSONArray()
        for (i in 0 until src.length()) {
            val e = src.optJSONObject(i) ?: continue
            val sl = e.optJSONArray("sl")
            val sets = JSONArray()
            if (sl != null && sl.length() > 0) for (k in 0 until sl.length()) { val x = sl.optJSONObject(k) ?: continue; sets.put(JSONObject().put("w", x.opt("w") ?: "").put("r", x.optInt("r", 0)).put("t", x.optString("t")).put("p", x.optString("p")).put("d", 0)) }
            else for (k in 0 until maxOf(1, e.optInt("s", 3))) sets.put(JSONObject().put("w", "").put("r", 10).put("t", "").put("p", "").put("d", 0))
            ex.put(JSONObject().put("n", e.optString("n")).put("i", e.optString("i")).put("alt", e.optJSONArray("alt") ?: JSONArray()).put("rest", e.optInt("rest", 90)).put("c", e.optInt("c", 0)).put("ss", e.optString("ss", "")).put("un", e.optInt("un", 0)).put("ur", e.optInt("ur", 30)).put("s", sets))
        }
        local = JSONObject().put("on", 1).put("local", 1).put("id", now).put("st", now).put("rid", rid).put("n", r.optString("n"))
            .put("u", phone?.optString("u", "lb") ?: "lb").put("kg", phone?.optInt("kg", 75) ?: 75)
            .put("lang", phone?.optString("lang", "fr") ?: "fr").put("acc", phone?.optString("acc") ?: "").put("ex", ex)
        hrl = JSONArray(); exSel = -1; pending.clear(); halfP.clear(); edits.clear(); restEnd = 0
        saveLocal(); changed()
    }

    /* ---------- Actions (téléphone ou séance locale) ---------- */
    /* Exercice fait un côté à la fois (split squat, fentes…) : la série se valide en deux. */
    fun uni(e: Int) = ex(e)?.let { it.optInt("un", 0) == 1 && it.optInt("c", 0) != 1 } ?: false
    fun half(e: Int, s: Int) = set(e, s)?.optInt("h", 0) == 1 || halfP.containsKey("$e:$s")
    fun ssOf(e: Int): String = ex(e)?.optString("ss", "") ?: ""
    /* Exercices du même superset, dans l'ordre de la séance. */
    private fun ssGroup(e: Int): List<Int> { val k = ssOf(e); return if (k.isEmpty()) emptyList() else (0 until nEx()).filter { ssOf(it) == k } }

    fun done(ctx: Context, e: Int, s: Int) {
        val now = System.currentTimeMillis()
        if (uni(e) && !half(e, s) && !isDone(e, s)) {
            /* Premier côté : court repos, la série reste ouverte pour le deuxième côté. */
            if (local != null) { val x = set(e, s) ?: return; edits[key(e, s)]?.applyTo(x); x.put("h", 1); saveLocal() }
            else if (queued()) { val m = JSONObject().put("hf", 1); edits[key(e, s)]?.applyTo(m); order(ctx, "done", e, s, m) }
            else { halfP["$e:$s"] = now; val m = JSONObject().put("a", "done").put("e", e).put("s", s); edits[key(e, s)]?.applyTo(m); send(ctx, m); ver++ }
            val ur = ex(e)?.optInt("ur", 30) ?: 30
            if (ur > 0) { restTot = ur; restEnd = now + ur * 1000L; restPhone = false } else restEnd = 0
            exSel = e; selE = e; selS = s
            changed()
            return
        }
        halfP.remove("$e:$s")
        if (local != null) {
            val x = set(e, s) ?: return
            edits[key(e, s)]?.applyTo(x)
            x.put("d", 1); x.remove("h"); edits.remove(key(e, s)); saveLocal()
        } else if (queued()) {
            val m = JSONObject(); val k = key(e, s); edits[k]?.applyTo(m); edits.remove(k)
            order(ctx, "done", e, s, m)
        } else {
            pending["$e:$s"] = now
            val m = JSONObject().put("a", "done").put("e", e).put("s", s)
            edits[key(e, s)]?.applyTo(m)
            edits.remove(key(e, s))
            send(ctx, m); ver++
        }
        val x = ex(e)
        val tp = set(e, s)?.optString("t", "") ?: ""
        val rw = phone?.optInt("rw", 45)?.takeIf { it > 0 } ?: 45
        val rd = phone?.optInt("rd", 0) ?: 0
        val r = if (tp == "W") rw else if (tp == "D" && rd > 0) rd else (x?.optInt("rest", 90) ?: 90)
        /* Superset : on passe à l'exercice suivant du groupe, et le repos suit les mêmes règles que le téléphone
           (repos partagé à parts égales, sinon le repos « entre exercices d'un superset »). */
        val grp = ssGroup(e)
        var nx = -1
        if (grp.size > 1) { val pos = grp.indexOf(e); for (k in 1..grp.size) { val j = grp[(pos + k) % grp.size]; if ((0 until nSets(j)).any { !isDone(j, it) }) { nx = j; break } } }
        val smart = (phone?.optInt("ssm", 1) ?: 1) == 1
        val rss = phone?.optInt("rss", 0) ?: 0
        val rr = if (x?.optInt("c", 0) == 1) 0
            else if (grp.size > 1 && nx >= 0 && smart && tp != "W") (Math.round(r.toFloat() / grp.size)).let { if (it >= 5) it else 0 }
            else if (grp.size > 1 && e != grp[grp.size - 1]) rss
            else r
        if (rr > 0) { restTot = rr; restEnd = now + rr * 1000L; restPhone = false } else restEnd = 0
        if (nx >= 0 && nx != e) { exSel = nx; selE = -1 }
        else if (exSel == e && (0 until nSets(e)).all { isDone(e, it) }) exSel = -1
        changed()
    }

    fun cmd(ctx: Context, a: String, e: Int = -1, s: Int = -1, t: String? = null) {
        val l = local
        if (l == null && queued()) {
            order(ctx, a, e, s, if (t != null) JSONObject().put("v", t) else null)
            if (a == "cancel") { restEnd = 0; exSel = -1; edits.clear() }
            changed(); return
        }
        if (l == null) {
            val m = JSONObject().put("a", a); if (e >= 0) m.put("e", e); if (s >= 0) m.put("s", s); if (t != null) m.put("t", t)
            send(ctx, m)
            // Abandon : la montre arrête tout de suite, le téléphone suivra dès qu'il reçoit le message.
            if (a == "cancel") { endedId = phone?.optString("id"); restEnd = 0; exSel = -1; edits.clear(); pending.clear(); halfP.clear(); changed() }
            return
        }
        val sets = ex(e)?.optJSONArray("s")
        when (a) {
            "add-set" -> if (sets != null) { val last = sets.optJSONObject(sets.length() - 1); sets.put(JSONObject().put("w", last?.opt("w") ?: "").put("r", last?.optInt("r", 10) ?: 10).put("t", if (last?.optString("t") == "W") "" else last?.optString("t") ?: "").put("p", "").put("d", 0)) }
            "type" -> set(e, s)?.put("t", t ?: "")
            "del-set" -> if (sets != null && sets.length() > 1) { sets.remove(s); edits.clear() }
            "cancel" -> { local = null; hrl = JSONArray(); restEnd = 0; exSel = -1; edits.clear() }
        }
        saveLocal(); changed()
    }

    fun finish(ctx: Context) {
        val l = local
        if (l == null && queued()) { order(ctx, "finish"); restEnd = 0; exSel = -1; edits.clear(); changed(); return }
        if (l == null) { send(ctx, JSONObject().put("a", "finish")); endedId = phone?.optString("id"); restEnd = 0; exSel = -1; edits.clear(); pending.clear(); halfP.clear(); changed(); return }
        val ex = JSONArray()
        val src = l.optJSONArray("ex") ?: JSONArray()
        for (i in 0 until src.length()) {
            val e = src.optJSONObject(i) ?: continue
            val sets = JSONArray(); val ss = e.optJSONArray("s") ?: JSONArray()
            for (k in 0 until ss.length()) { val x = ss.optJSONObject(k) ?: continue; sets.put(JSONObject().put("w", x.opt("w") ?: "").put("r", x.optInt("r", 0)).put("t", x.optString("t")).put("d", x.optInt("d", 0))) }
            ex.put(JSONObject().put("n", e.optString("n")).put("s", sets))
        }
        val payload = JSONObject().put("id", l.optString("id")).put("n", l.optString("n")).put("rid", l.optString("rid"))
            .put("st", l.optString("st")).put("end", System.currentTimeMillis()).put("ex", ex).put("hr", hrl)
        val p = prefs()
        val box = try { JSONArray(p.getString("outbox", "[]")) } catch (e: Exception) { JSONArray() }
        box.put(JSONObject().put("a", "import").put("s", payload).toString())
        p.edit().putString("outbox", box.toString()).apply()
        local = null; hrl = JSONArray(); restEnd = 0; exSel = -1; edits.clear(); pending.clear(); halfP.clear()
        saveLocal(); changed()
        flush(ctx)
    }

    /* Envoie au téléphone les séances faites sur la montre seule (réessaie tant que ce n'est pas passé). */
    fun flush(ctx: Context) {
        init(ctx)
        val p = prefs()
        val box = try { JSONArray(p.getString("outbox", "[]")) } catch (e: Exception) { JSONArray() }
        if (box.length() == 0) return
        val a = ctx.applicationContext
        Wearable.getNodeClient(a).connectedNodes.addOnSuccessListener { nodes ->
            val n = nodes.firstOrNull() ?: return@addOnSuccessListener
            for (i in 0 until box.length()) {
                val item = box.optString(i)
                Wearable.getMessageClient(a).sendMessage(n.id, "/rl/cmd", item.toByteArray(Charsets.UTF_8)).addOnSuccessListener {
                    val cur = try { JSONArray(p.getString("outbox", "[]")) } catch (e: Exception) { JSONArray() }
                    val keep = JSONArray(); for (k in 0 until cur.length()) if (cur.optString(k) != item) keep.put(cur.optString(k))
                    p.edit().putString("outbox", keep.toString()).apply()
                }
            }
        }
    }
    fun outboxCount(): Int = try { JSONArray(prefs().getString("outbox", "[]")).length() } catch (e: Exception) { 0 }

    /* Cardio : envoyé en direct au téléphone, ou gardé dans la séance locale. */
    fun hr(ctx: Context, b: Int, now: Long) {
        val l = local
        if (l == null) { send(ctx, JSONObject().put("a", "hr").put("bpm", b).put("t", now - Clock.off)); return }
        hrl.put(JSONArray().put((now - startMs()) / 1000).put(b))
        if (hrl.length() % 12 == 0) saveLocal()
    }

    fun restAdd(ctx: Context, sec: Int = 15) {
        val now = System.currentTimeMillis()
        if (restEnd > now) { restEnd += sec * 1000L; restTot += sec; if (local == null) send(ctx, JSONObject().put("a", "rest").put("add", sec)) }
        changed()
    }

    /* « Précédent » touché : la série reprend la charge et les répétitions de la dernière fois (texte « 100 lb × 8 » ou « × 8 »). */
    fun copyPrev(e: Int, s: Int): Boolean {
        if (isDone(e, s)) return false
        val p = set(e, s)?.optString("p") ?: return false
        val m = Regex("^\\s*(?:([0-9]+(?:[.,][0-9]+)?)\\s*\\S+\\s*)?×\\s*([0-9]+)").find(p) ?: return false
        val w = m.groupValues[1].replace(',', '.').toDoubleOrNull()
        val r = m.groupValues[2].toIntOrNull() ?: return false
        val old = edits[key(e, s)] ?: SetEdit()
        edits[key(e, s)] = SetEdit(w ?: old.weight, maxOf(1, r))
        changed()
        return true
    }

    /* Record annoncé par le téléphone (champ « pr » = heure) : l'écran le montre une seule fois. */
    @Volatile var prFlash = false
    private var prSeen = 0L

    /* Écran allumé pendant la séance (choix gardé sur la montre). */
    fun awake() = try { prefs().getBoolean("awake", false) } catch (e: Exception) { false }
    fun awakeTog() { try { prefs().edit().putBoolean("awake", !awake()).apply() } catch (e: Exception) {}; changed() }

    fun phoneMode() = local == null
    /* Option : toucher les chiffres du repos ouvre le grand chrono sur le téléphone (allumée au départ). */
    fun bigTap() = try { prefs().getBoolean("bigtap", true) } catch (e: Exception) { true }
    fun bigTapTog() { try { prefs().edit().putBoolean("bigtap", !bigTap()).apply() } catch (e: Exception) {}; changed() }
    fun bigTimer(ctx: Context) { send(ctx, JSONObject().put("a", "bigtimer")) }

    fun restSkip(ctx: Context) {
        restEnd = 0
        if (local == null) send(ctx, JSONObject().put("a", "rest").put("skip", 1))
        changed()
    }

    /* ---------- Vibrer à l'heure, sans la permission USE_EXACT_ALARM (audit du 2026-12-25, B8) ----------
       Trois voies pour la fin d'un repos ou d'une étape, et jamais deux vibrations pour la même fin :
       1) un rappel posé dans l'appli à l'heure exacte (restRun, rbRun) : à la seconde tant que la montre est éveillée. Pendant la muscu, le service
          de la séance (HrService) la garde éveillée ; sinon un verrou court (Wake) le fait jusqu'à l'échéance, quand Runelift est à l'écran ;
       2) le tour d'horloge du service de la séance (checkRest chaque seconde à l'approche de la fin) ;
       3) un réveil du système (RestAlarm, RbAlarm) pour le cas où l'appli dort : exact si la montre le permet (jusqu'à Wear OS 4, ou « Alarmes et
          rappels » accordé par le joueur dans les Options), sinon approximatif : il peut tarder. */
    fun exactOk(ctx: Context): Boolean = try { Build.VERSION.SDK_INT < 31 || ctx.getSystemService(android.app.AlarmManager::class.java).canScheduleExactAlarms() } catch (x: Exception) { false }
    private fun exactIntent(ctx: Context) = android.content.Intent("android.settings.REQUEST_SCHEDULE_EXACT_ALARM", android.net.Uri.parse("package:" + ctx.packageName))
    /* Options : la ligne « Vibrer à la seconde » ne paraît que si la montre refuse les réveils exacts et qu'elle a l'écran pour les accorder. */
    fun exactAsk(ctx: Context): Boolean = try { Build.VERSION.SDK_INT >= 31 && !exactOk(ctx) && exactIntent(ctx).resolveActivity(ctx.packageManager) != null } catch (x: Exception) { false }
    fun exactOpen(ctx: Context) { try { ctx.startActivity(exactIntent(ctx).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (x: Exception) {} }
    /* at = 0 : le réveil est retiré */
    private fun alarm(ctx: Context, code: Int, cls: Class<*>, at: Long) {
        try {
            val am = ctx.getSystemService(android.app.AlarmManager::class.java)
            val pi = android.app.PendingIntent.getBroadcast(ctx, code, android.content.Intent(ctx, cls), android.app.PendingIntent.FLAG_IMMUTABLE or android.app.PendingIntent.FLAG_UPDATE_CURRENT)
            am.cancel(pi)
            if (at > 0L) {
                try { if (exactOk(ctx)) am.setExactAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, at, pi) else am.setAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, at, pi) }
                catch (x: SecurityException) { am.setAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, at, pi) }
            }
        } catch (x: Exception) {}
    }
    /* Montre gardée éveillée jusqu'à une échéance proche (10 min au plus), pour que le rappel posé dans l'appli tombe à la seconde.
       Seulement quand Runelift est à l'écran, allumé ou tamisé : fermée, l'appli est mise en pause par le système et le verrou ne servirait à rien.
       Inutile quand le réveil exact est permis ou que le service de la séance tient déjà la montre éveillée. */
    private class Wake(val tag: String) {
        private var wl: android.os.PowerManager.WakeLock? = null
        fun hold(ctx: Context, ms: Long) {
            try {
                wl?.let { if (it.isHeld) it.release() }
                if (ms <= 0L || ms > 10 * 60_000L || !WatchActivity.visible || HrService.running || WS.exactOk(ctx)) return
                val w = wl ?: (ctx.applicationContext.getSystemService(Context.POWER_SERVICE) as android.os.PowerManager).newWakeLock(android.os.PowerManager.PARTIAL_WAKE_LOCK, tag).also { it.setReferenceCounted(false); wl = it }
                w.acquire(ms + 3000L)
            } catch (x: Exception) {}
        }
    }
    private val restWake = Wake("runelift:rest"); private val stepWake = Wake("runelift:step")

    /* Fin du repos de muscu */
    private val restRun = Runnable { app?.let { checkRest(it) } }
    private var restArmed = -1L
    private fun restArm(ctx: Context) {
        val now = System.currentTimeMillis()
        val e = if (restEnd > now && !buzzed()) restEnd else 0L
        if (e == restArmed) return
        restArmed = e
        main.removeCallbacks(restRun)
        if (e > 0L) main.postDelayed(restRun, maxOf(0L, e - now - 200L))
        if (e > 0L) android.util.Log.i("RLREST", "repos armé : fin dans ${e - now} ms")
        restWake.hold(ctx, if (e > 0L) e - now else 0L)
        alarm(ctx, 10, RestAlarm::class.java, e)
    }

    /* Le même repos peut revenir décalé de quelques millisecondes : jamais deux vibrations pour lui. */
    private fun buzzed() = kotlin.math.abs(restBuzzed - restEnd) < 1500L
    fun checkRest(ctx: Context) {
        val now = System.currentTimeMillis()
        if (restEnd > 0 && now >= restEnd - 300 && !buzzed()) {
            /* lu par l'essai sur émulateur (native/weartest.py) : la vibration tombe-t-elle à l'heure, écran éteint, sans réveil exact ? */
            android.util.Log.i("RLREST", "fin du repos : écart ${now - restEnd} ms, réveil exact ${exactOk(ctx)}")
            restBuzzed = restEnd
            buzz(ctx, longArrayOf(0, 350, 180, 350, 180, 700), true)
            changed()
        }
    }

    /* alarm = vibration de minuteur : Android laisse passer celle-là même quand l'appli n'est pas à l'écran (montre éteinte ou sur le cadran). */
    @Suppress("DEPRECATION")
    fun buzz(ctx: Context, p: LongArray, alarm: Boolean = false) {
        try {
            val v = ctx.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            if (alarm && Build.VERSION.SDK_INT >= 33) v.vibrate(VibrationEffect.createWaveform(p, -1), android.os.VibrationAttributes.createForUsage(android.os.VibrationAttributes.USAGE_ALARM))
            else if (alarm && Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(p, -1), android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_ALARM).build())
            else if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(p, -1)) else v.vibrate(p, -1)
        } catch (e: Exception) {}
    }

    /* ---------- Séance suivie du téléphone : vibrer à chaque étape, appli ouverte ou non ----------
       Deux voies : le nouvel état reçu du téléphone (rbChanged), et un réveil posé sur la montre à l'heure de fin de l'étape (RbAlarm),
       pour vibrer à l'heure même si le téléphone tarde. rbdone retient l'étape déjà signalée par le réveil : pas de double vibration. */
    private fun rbKeyOf(o: JSONObject?): String { if (o == null || o.optInt("on", 0) == 1) return ""; val r = o.optJSONObject("rb") ?: return ""; return r.optString("k") + "|" + r.optString("n") + "|" + r.optString("s") }
    private fun rbChanged(old: JSONObject?, o: JSONObject) {
        val ctx = app ?: return
        try {
            val ok = rbKeyOf(old); val nk = rbKeyOf(o); val p = prefs()
            if (ok.isNotEmpty() && nk.isNotEmpty() && ok != nk && local == null) {
                if ((p.getString("rbdone", "") ?: "").substringBeforeLast('@') != ok) buzz(ctx, longArrayOf(0, 180, 120, 180), true)
            }
            if (ok != nk) p.edit().remove("rbdone").apply()
            val r = if (nk.isEmpty() || local != null) null else o.optJSONObject("rb")
            val e = if (r != null && r.optInt("p", 0) == 0) ptime(r.optLong("e", 0L)) else 0L
            val left = e - System.currentTimeMillis()
            main.removeCallbacks(rbRun)
            if (left > 300) main.postDelayed(rbRun, left - 200L)
            stepWake.hold(ctx, if (left > 300) left else 0L)
            alarm(ctx, 9, RbAlarm::class.java, if (left > 300) e else 0L)
        } catch (x: Exception) {}
    }
    private val rbRun = Runnable { app?.let { rbAlarm(it) } }
    /* Appelé par le réveil : l'étape en cours vient de finir. */
    fun rbAlarm(ctx: Context) {
        init(ctx)
        val r = rb() ?: return
        if (r.optInt("p", 0) == 1 || kotlin.math.abs(ptime(r.optLong("e", 0L)) - System.currentTimeMillis()) > 20000) return
        /* le rappel de l'appli et le réveil du système visent la même fin : une seule vibration (l'étape et son heure de fin font la clé) */
        val k = rbKeyOf(phone) + "@" + r.optLong("e", 0L)
        try { if (prefs().getString("rbdone", "") == k) return; prefs().edit().putString("rbdone", k).apply() } catch (x: Exception) {}
        buzz(ctx, longArrayOf(0, 180, 120, 180), true)
    }
    fun sts(): JSONArray? = phone?.optJSONArray("sts")
    /* Page et tuile « Aujourd'hui » : état venu du téléphone (day). Un verre d'eau ou un ajout rapide est montré tout de suite, avant la réponse du téléphone. */
    fun day(): JSONObject? = if (phoneOn()) null else phone?.optJSONObject("day")
    /* Ajout rapide avec macros (glucides envoyés en c2 : c est le nom de la commande), et aliment fréquent touché. */
    fun dayKcal(ctx: Context, k: Int, p: Int, cb: Int, f: Int) {
        send(ctx, JSONObject().put("a", "day").put("c", "kcal").put("v", k).put("p", p).put("c2", cb).put("f", f).put("t", phoneNow()))
        try { val o = phone?.optJSONObject("day")?.optJSONObject("fd"); if (o != null) { o.put("k", o.optInt("k") + k); o.put("p", o.optInt("p") + p); o.put("c", o.optInt("c") + cb); o.put("f", o.optInt("f") + f) } } catch (e: Exception) {}
        ver++; changed(); app?.let { RLTile.refresh(it) }
    }
    fun dayFood(ctx: Context, id: String, k: Int) {
        send(ctx, JSONObject().put("a", "day").put("c", "food").put("v", id).put("t", phoneNow()))
        try { val o = phone?.optJSONObject("day")?.optJSONObject("fd"); if (o != null) o.put("k", o.optInt("k") + k) } catch (e: Exception) {}
        ver++; changed(); app?.let { RLTile.refresh(it) }
    }
    fun dayCmd(ctx: Context, c: String, v: Int) {
        send(ctx, JSONObject().put("a", "day").put("c", c).put("v", v).put("t", phoneNow()))
        try { val f = phone?.optJSONObject("day")?.optJSONObject("fd"); if (f != null) { if (c == "water") f.put("w", (f.optInt("w") + v * f.optInt("gl", 250)).coerceAtLeast(0)) else f.put("k", f.optInt("k") + v) } } catch (e: Exception) {}
        ver++; changed(); app?.let { RLTile.refresh(it) }
    }
    /* Ordre et pages cachées de l'accueil (Options > Ordre des pages). t = Aujourd'hui, m = Muscu, c = Cardio, d = Méditation, s = Étirements, i = Minuteurs. */
    val PAGES = listOf("t", "e", "r", "n")
    fun pageOrder(): List<String> { val p = try { prefs().getString("pgs", "") ?: "" } catch (e: Exception) { "" }; val l = p.split(",").filter { it in PAGES }.distinct(); return l + PAGES.filter { it !in l } }
    fun pageHidden(): Set<String> = try { (prefs().getString("pgh", "") ?: "").split(",").filter { it in PAGES }.toSet() } catch (e: Exception) { emptySet() }
    fun pagesShown(): List<String> { val h = pageHidden(); return pageOrder().filter { it !in h }.ifEmpty { listOf("m") } }
    fun pageMove(k: String, d: Int) { val l = pageOrder().toMutableList(); val i = l.indexOf(k); val j = i + d; if (i < 0 || j !in l.indices) return; l[i] = l[j]; l[j] = k; try { prefs().edit().putString("pgs", l.joinToString(",")).apply() } catch (e: Exception) {}; changed() }
    fun pageToggle(k: String) { val h = pageHidden().toMutableSet(); if (!h.remove(k)) { if (pagesShown().size <= 1) return; h.add(k) }; try { prefs().edit().putString("pgh", h.joinToString(",")).apply() } catch (e: Exception) {}; changed() }
    fun tms(): JSONArray? = phone?.optJSONArray("tms")
    fun rbStart(ctx: Context, k: String, id: String) { send(ctx, JSONObject().put("a", "rbstart").put("k", k).put("id", id).put("t", phoneNow())) }

    fun num(v: Any?): String {
        val d = (v as? Number)?.toDouble() ?: v?.toString()?.toDoubleOrNull() ?: return ""
        val text = String.format(java.util.Locale.US, "%.2f", d).trimEnd('0').trimEnd('.')
        return if (en()) text else text.replace('.', ',')
    }
}
