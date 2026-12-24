import app.runelift.wear.Cmds
import org.json.JSONArray
import org.json.JSONObject

/* Sans argument : vérifie Cmds.kt. Avec « parle » : la vraie logique de la montre répond ligne par ligne à tests/montre-chaos-browser.js (branche main). */
fun check(ok: Boolean, m: String) { if (!ok) { System.err.println("RATÉ : $m"); kotlin.system.exitProcess(1) } }
fun main(args: Array<String>) {
    var base: JSONObject? = null
    if (args.firstOrNull() == "parle") {
        while (true) {
            val c = JSONObject(readLine() ?: return); val o: Any? = when (c.optString("f")) {
                "neuf" -> { Cmds.load(null); base = null; null }
                "recu" -> { base = JSONObject(c.optString("j")); Cmds.ack(base!!); null }
                "vue" -> Cmds.view(base)
                "ordre" -> Cmds.add(base!!, c.optString("a"), c.optInt("e", -1), c.optInt("s", -1), System.currentTimeMillis(), System.currentTimeMillis(), c.optJSONObject("o"))
                "message" -> Cmds.message()
                "redemarre" -> { val s = Cmds.save(); Cmds.load(s); null }
                else -> Cmds.size() }
            println(o?.toString() ?: "null"); System.out.flush()
        }
    }
    base = JSONObject("""{"on":1,"id":"A","wq":5,"ex":[{"k":"e1","n":"Squat","s":[{"k":"s1","w":100,"r":5,"d":0,"t":""},{"k":"s2","w":100,"r":5,"d":0,"t":""}]}]}""")
    fun d(s: Int) = Cmds.view(base)!!.optJSONArray("ex")!!.optJSONObject(0)!!.optJSONArray("s")!!.optJSONObject(s)?.optInt("d", 0)
    val c1 = Cmds.add(base!!, "done", 0, 0, 1000L, 1000L); check(d(0) == 1 && d(1) == 0, "cochée tout de suite")
    Cmds.add(base!!, "done", 0, 1, 900L, 900L); check(Cmds.message()!!.optJSONArray("q")!!.optJSONObject(1)!!.optLong("n") > c1.optLong("n"), "numéros croissants même si l'horloge recule")
    Cmds.load(Cmds.save()); check(Cmds.size() == 2 && d(1) == 1, "gardés après un redémarrage")
    Cmds.ack(base!!); check(Cmds.size() == 2, "un vieil état ne confirme rien")
    base!!.put("wq", c1.optLong("n")); Cmds.ack(base!!); check(Cmds.size() == 1 && d(0) == 0, "confirmée : l'état du téléphone décide")
    Cmds.add(base!!, "finish", -1, -1, 2000L, 2000L); check(Cmds.view(base)!!.optInt("ended") == 1, "terminée tout de suite")
    Cmds.ack(JSONObject("""{"on":1,"id":"B","wq":0}""")); check(Cmds.size() == 0, "une autre séance : rien ne la touche")
    check(!Cmds.can(JSONObject("""{"on":1,"id":"B"}""")), "vieux téléphone reconnu"); println("Ordres de la montre : OK")
}
