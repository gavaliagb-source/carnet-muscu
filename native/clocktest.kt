import app.runelift.wear.Clock

/* Essai de l'horloge de la montre, sans émulateur : bash native/clocktest.sh. Téléphone et montre simulés, délais Bluetooth au hasard. */
fun main() {
    val r = java.util.Random(7); var worst = 0L
    for (skew in listOf(0L, 40L, -900L, 2500L, -45_000L, 600_000L)) for (essai in 0 until 200) {
        Clock.reset(); var phone = 1_800_000_000_000L
        for (g in 1..2) for (k in 0 until 4) {
            val a = 25L + r.nextInt(if (k == 0) 900 else 120); val b = 25L + r.nextInt(120)
            val t0 = phone + skew; Clock.pong(t0, phone + a, t0 + a + b, g); phone += 300
        }
        worst = maxOf(worst, kotlin.math.abs(Clock.off - skew))
    }
    check(worst < 80) { "écart restant $worst ms" }
    /* vieille appli : le délai (400 ms) ou l'âge d'un état relu (30 s) ne retarde plus la montre ; une montre vraiment en retard est corrigée */
    Clock.reset(); Clock.sample(1_000_000L, 1_000_400L); check(Clock.off == 0L); Clock.sample(1_000_000L, 1_030_000L); check(Clock.off == 0L)
    Clock.reset(); Clock.sample(1_000_000L, 998_000L); check(Clock.off == -2000L)
    Clock.reset(); repeat(4) { Clock.sample(1_000_000L, 1_008_000L) }; check(Clock.off == 8000L)
    /* une réponse trop lente ou d'une vieille rafale ne compte pas */
    Clock.reset(); Clock.pong(1000L, 1050L, 1100L, 5); check(Clock.off == 0L && Clock.synced)
    check(Clock.pong(1000L, 500L, 3900L, 6) == 0L && Clock.pong(1000L, 500L, 1010L, 4) == 0L)
    /* le chiffre change à la seconde près : après nextDown, l'affichage (arrondi vers le haut) a baissé de 1 */
    for (left in listOf(5001L, 5999L, 4321L)) { val n = Clock.nextDown(left); check((left + 999) / 1000 - (left - n + 999) / 1000 == 1L) }
    check(Clock.nextUp(12_345L) == 655L)
    println("Horloge de la montre : écart retrouvé à $worst ms près au pire")
}
