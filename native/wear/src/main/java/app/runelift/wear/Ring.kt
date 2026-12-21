package app.runelift.wear

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.view.View

/* Anneau de la page Nutrition (comme MyFitnessPal) : piste sombre, arc de la couleur de la page, un grand chiffre et un mot au centre. */
class Ring(ctx: Context, private val frac: Float, private val color: Int, private val track: Int, private val big: String, private val small: String) : View(ctx) {
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val box = RectF()
    var sizePx = 200
    override fun onMeasure(w: Int, h: Int) = setMeasuredDimension(sizePx, sizePx)
    override fun onDraw(c: Canvas) {
        val w = width.toFloat(); val h = height.toFloat(); val s = minOf(w, h); val sw = s * 0.085f
        box.set((w - s) / 2 + sw / 2, (h - s) / 2 + sw / 2, (w + s) / 2 - sw / 2, (h + s) / 2 - sw / 2)
        p.style = Paint.Style.STROKE; p.strokeCap = Paint.Cap.ROUND; p.strokeWidth = sw
        p.color = track; c.drawArc(box, 0f, 360f, false, p)
        p.color = color; if (frac > 0.004f) c.drawArc(box, -90f, 360f * frac.coerceIn(0f, 1f), false, p)
        p.style = Paint.Style.FILL; p.textAlign = Paint.Align.CENTER
        p.color = android.graphics.Color.WHITE; p.typeface = Typeface.DEFAULT_BOLD; p.textSize = s * 0.24f
        c.drawText(big, w / 2, h / 2 + s * 0.04f, p)
        p.typeface = Typeface.DEFAULT; p.textSize = s * 0.1f; p.color = android.graphics.Color.parseColor("#A8B0BA")
        c.drawText(small, w / 2, h / 2 + s * 0.2f, p)
    }
}
