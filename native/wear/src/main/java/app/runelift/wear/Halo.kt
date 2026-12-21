package app.runelift.wear

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.view.View

/* Calque posé par-dessus l'écran rond : anneau de progression au bord, points de page en bas,
   éclair d'un record. Il ne prend aucun toucher. */
class Halo(ctx: Context) : View(ctx) {
    private var frac = -1f
    private var color = Color.WHITE
    private var onColor = Color.BLACK
    private var dots = 0
    private var dot = 0
    private var label = ""
    private var flashT = 0L
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val box = RectF()

    fun ring(f: Float, c: Int) { if (f != frac || c != color) { frac = f; color = c; invalidate() } }
    fun pages(n: Int, i: Int) { if (n != dots || i != dot) { dots = n; dot = i; invalidate() } }
    /* Cartes empilées (balayer vers le haut ou le bas) : points à droite. */
    private var vdots = 0; private var vdot = 0
    fun vpages(n: Int, i: Int) { if (n != vdots || i != vdot) { vdots = n; vdot = i; invalidate() } }
    fun flash(text: String, c: Int, on: Int) { label = text; color = c; onColor = on; flashT = System.currentTimeMillis(); invalidate() }

    override fun onDraw(c: Canvas) {
        val w = width.toFloat(); val h = height.toFloat()
        if (w <= 0f || h <= 0f) return
        val sw = w * 0.02f
        val age = System.currentTimeMillis() - flashT
        box.set(sw, sw, w - sw, h - sw)
        p.typeface = Typeface.DEFAULT
        p.style = Paint.Style.STROKE; p.strokeCap = Paint.Cap.ROUND
        if (frac >= 0f) {
            p.strokeWidth = sw; p.color = color; p.alpha = 46
            c.drawArc(box, 0f, 360f, false, p)
            p.alpha = 255
            if (frac > 0.004f) c.drawArc(box, -90f, 360f * frac.coerceIn(0f, 1f), false, p)
        }
        if (age in 0L..1600L) {
            val a = 1f - age / 1600f
            p.strokeWidth = sw * 2.4f; p.color = color; p.alpha = (255 * a).toInt()
            c.drawArc(box, 0f, 360f, false, p)
            if (label.isNotEmpty()) {
                p.style = Paint.Style.FILL; p.textAlign = Paint.Align.CENTER; p.textSize = w * 0.058f; p.typeface = Typeface.DEFAULT_BOLD
                val tw = p.measureText(label); val cy = h * 0.115f; val ph = w * 0.045f
                p.color = color; p.alpha = (255 * a).toInt()
                c.drawRoundRect(w / 2 - tw / 2 - ph, cy - ph, w / 2 + tw / 2 + ph, cy + ph, ph, ph, p)
                p.color = onColor; p.alpha = (255 * a).toInt()
                c.drawText(label, w / 2, cy - (p.descent() + p.ascent()) / 2, p)
            }
            postInvalidateOnAnimation()
        }
        if (dots > 1) {
            p.style = Paint.Style.FILL; p.color = Color.WHITE
            val gap = w * 0.05f; val r = w * 0.011f; val y = h * 0.945f
            val x0 = w / 2 - gap * (dots - 1) / 2
            /* Fond sombre : les points restent lisibles par-dessus une liste qui défile. */
            p.color = Color.parseColor("#101214"); p.alpha = 235
            c.drawRoundRect(x0 - gap, y - r * 3.2f, x0 + gap * dots, y + r * 3.2f, r * 3.2f, r * 3.2f, p)
            p.color = Color.WHITE
            for (i in 0 until dots) { p.alpha = if (i == dot) 255 else 80; c.drawCircle(x0 + gap * i, y, if (i == dot) r * 1.35f else r, p) }
        }
        if (vdots > 1) {
            p.style = Paint.Style.FILL; p.color = Color.WHITE
            val gap = w * 0.045f; val r = w * 0.01f; val x = w * 0.945f; val y0 = h / 2 - gap * (vdots - 1) / 2
            for (i in 0 until vdots) { p.alpha = if (i == vdot) 255 else 80; c.drawCircle(x, y0 + gap * i, if (i == vdot) r * 1.35f else r, p) }
        }
    }
}
