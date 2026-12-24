package app.runelift.wear

import org.json.JSONArray
import org.json.JSONObject

/* Ordres de la montre pendant une séance menée par le téléphone (série faite, ajoutée, retirée, terminer…).
   Chaque ordre a un numéro et reste ici, renvoyé, tant que l'état du téléphone ne dit pas « reçu jusqu'à n » (wq). Rien ne se perd si le Bluetooth coupe,
   si une appli est fermée ou si un message arrive deux fois. En attendant, vue() montre l'état du téléphone avec les ordres déjà appliqués.
   Aucune dépendance Android : testé par native/cmdstest.sh. Même calcul que tests/fausse-montre.js (branche main) ; côté téléphone : montre-file.js. */
object Cmds {
    private var list = ArrayList<JSONObject>()
    private var last = 0L

    @Synchronized fun save(): String { val a = JSONArray(); list.forEach { a.put(it) }; return JSONObject().put("list", a).put("last", last).toString() }
    @Synchronized fun load(s: String?) {
        list = ArrayList(); last = 0L
        try { val o = JSONObject(s ?: return); last = o.optLong("last", 0L); val a = o.optJSONArray("list") ?: return; for (i in 0 until a.length()) a.optJSONObject(i)?.let { list.add(it) } } catch (e: Exception) {}
    }
    /* @Synchronized : l'état arrive sur un autre fil que l'écran. */
    /* Une vieille version du téléphone n'annonce pas wq : la montre garde alors l'ancienne façon. */
    fun can(base: JSONObject?) = base != null && base.optInt("on", 0) == 1 && base.has("wq")
    @Synchronized fun size() = list.size
    @Synchronized fun forId(id: String?) = list.any { it.optString("id") == id }

    /* Nouvel état du téléphone : les ordres reçus partent. Séance finie ou remplacée : plus rien à envoyer. */
    @Synchronized fun ack(o: JSONObject) {
        val id = o.optString("id"); val wq = o.optLong("wq", 0L)
        if (o.optInt("on", 0) != 1) list.clear() else list.removeAll { it.optString("id") != id || it.optLong("n") <= wq }
    }

    private fun find(a: JSONArray?, k: String): JSONObject? { if (a == null || k.isEmpty()) return null; for (i in 0 until a.length()) { val x = a.optJSONObject(i); if (x != null && x.optString("k") == k) return x }; return null }
    private fun byName(a: JSONArray?, n: String): JSONObject? { if (a == null) return null; for (i in 0 until a.length()) { val x = a.optJSONObject(i); if (x != null && x.optString("n") == n) return x }; return null }

    @Synchronized fun view(base: JSONObject?): JSONObject? {
        if (base == null || list.isEmpty() || base.optInt("on", 0) != 1) return base
        val v = JSONObject(base.toString())
        for (c in list) {
            val a = c.optString("a")
            if (a == "finish" || a == "cancel") { v.put("ended", 1); continue }
            val e = find(v.optJSONArray("ex"), c.optString("ek")) ?: byName(v.optJSONArray("ex"), c.optString("nm")) ?: continue
            val ss = e.optJSONArray("s") ?: continue
            if (a == "swap") { e.put("n", c.optString("nn")); continue }
            if (a == "add-set") {
                val l = ss.optJSONObject(ss.length() - 1)
                ss.put(JSONObject().put("w", l?.opt("w") ?: "").put("r", l?.optInt("r", 10) ?: 10).put("t", if (l?.optString("t") == "F") "F" else "").put("p", "").put("d", 0).put("k", c.optString("nk"))); continue
            }
            val x = find(ss, c.optString("sk")) ?: continue
            when (a) {
                "del-set" -> if (ss.length() > 1) for (i in 0 until ss.length()) if (ss.optJSONObject(i) === x) { ss.remove(i); break }
                "type" -> x.put("t", c.optString("v"))
                "done" -> if (x.optInt("d", 0) != 1) {
                    c.opt("w")?.let { x.put("w", it) }; c.opt("r")?.let { x.put("r", it) }
                    if (c.optInt("hf", 0) == 1) x.put("h", 1) else { x.put("d", 1); x.remove("h") }
                }
            }
        }
        return v
    }

    /* now = heure de la montre (numéro), at = heure du téléphone au moment du geste. e et s = positions dans la vue affichée. */
    @Synchronized fun add(base: JSONObject, a: String, e: Int, s: Int, now: Long, at: Long, more: JSONObject? = null): JSONObject {
        val v = view(base) ?: base
        last = maxOf(last + 1, base.optLong("wq", 0L) + 1, now)
        val c = JSONObject()
        if (more != null) for (k in more.keys()) c.put(k, more.opt(k))
        c.put("a", a).put("id", v.optString("id")).put("n", last).put("t", at)
        val x = if (e >= 0) v.optJSONArray("ex")?.optJSONObject(e) else null
        if (x != null) {
            c.put("ek", x.optString("k")).put("nm", x.optString("n"))
            val y = if (s >= 0) x.optJSONArray("s")?.optJSONObject(s) else null
            if (y != null) { c.put("sk", y.optString("k")); if (y.optString("t") == "W") c.put("ty", "W") }
            if (a == "add-set") c.put("nk", "m" + java.lang.Long.toString(last % 46656L, 36))
        }
        list.add(c); return c
    }
    /* Tous les ordres en attente, dans l'ordre, en un seul message. */
    @Synchronized fun message(): JSONObject? { if (list.isEmpty()) return null; val q = JSONArray(); list.take(60).forEach { q.put(it) }; return JSONObject().put("a", "q").put("q", q) }
}
