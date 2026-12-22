package app.runelift.wear

/* Écart entre l'horloge de la montre et celle du téléphone (off = montre moins téléphone). Aucun appel Android ici : testé seul par native/clocktest.kt.
   Mesure précise : la montre envoie « ping », le téléphone répond avec son heure. La moitié de l'aller-retour est le délai de transmission ; la réponse la plus
   rapide d'une rafale est la plus juste. Avant, l'écart venait de l'état reçu : le délai Bluetooth (et l'âge d'un état rechargé) comptait comme un écart
   d'horloge, et tous les minuteurs de la montre étaient en retard d'autant. */
object Clock {
    var off = 0L; private set
    var synced = false; private set
    private var best = Long.MAX_VALUE; private var gen = -1
    private var low = Long.MAX_VALUE; private var n = 0

    fun reset() { off = 0L; synced = false; best = Long.MAX_VALUE; gen = -1; low = Long.MAX_VALUE; n = 0 }
    /* t0 = départ (montre), p = heure du téléphone, now = retour (montre), g = numéro de rafale. Rend le changement d'écart. */
    fun pong(t0: Long, p: Long, now: Long, g: Int): Long {
        val rtt = now - t0
        if (p <= 0L || rtt < 0L || rtt > 4000L || g < gen) return 0L
        if (synced && rtt > 1500L) return 0L
        if (g == gen && rtt >= best) return 0L
        val o = now - rtt / 2 - p; val d = o - off
        gen = g; best = rtt; off = o; synced = true
        return d
    }
    /* Vieille appli sur le téléphone (ne répond pas) : seule l'heure d'envoi de l'état est connue. Reçu « avant » d'être envoyé : la montre retarde vraiment.
       Reçu après : c'est presque toujours le délai ; on ne croit à un écart que si quatre états de suite ont plus de 3 s. */
    fun sample(pn: Long, now: Long): Long {
        if (synced || pn <= 0L) return 0L
        val s = now - pn; if (kotlin.math.abs(s) > 60_000L) return 0L
        n++; if (s < low) low = s
        val o = if (low < 0L || (n >= 4 && low > 3000L)) low else 0L
        val d = o - off; off = o; return d
    }
    /* Millisecondes avant le prochain changement de chiffre : l'écran se redessine à ce moment-là, pas jusqu'à une demi-seconde plus tard. */
    fun nextDown(left: Long): Long = if (left <= 0L) 500L else left % 1000L
    fun nextUp(el: Long): Long = if (el < 0L) 500L else 1000L - el % 1000L
}
