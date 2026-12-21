package app.runelift.wear

import android.content.Context
import androidx.wear.protolayout.ActionBuilders
import androidx.wear.protolayout.ColorBuilders.argb
import androidx.wear.protolayout.DimensionBuilders.dp
import androidx.wear.protolayout.DimensionBuilders.expand
import androidx.wear.protolayout.DimensionBuilders.sp
import androidx.wear.protolayout.DimensionBuilders.wrap
import androidx.wear.protolayout.LayoutElementBuilders
import androidx.wear.protolayout.ModifiersBuilders
import androidx.wear.protolayout.ResourceBuilders
import androidx.wear.protolayout.TimelineBuilders
import androidx.wear.tiles.RequestBuilders
import androidx.wear.tiles.TileBuilders
import androidx.wear.tiles.TileService
import androidx.concurrent.futures.CallbackToFutureAdapter
import com.google.common.util.concurrent.ListenableFuture

/* Tuile Runelift : glisse à gauche depuis le cadran.
   Hors séance : routine du jour + « Commencer ». Pendant la séance : séries faites + « Ouvrir ». */
class RLTile : TileService() {
    companion object {
        fun refresh(ctx: Context) { try { getUpdater(ctx).requestUpdate(RLTile::class.java) } catch (e: Exception) {} }
    }

    private fun text(s: String, size: Float, color: Int, bold: Boolean = false, lines: Int = 2) =
        LayoutElementBuilders.Text.Builder().setText(s).setMaxLines(lines)
            .setFontStyle(LayoutElementBuilders.FontStyle.Builder().setSize(sp(size)).setColor(argb(color))
                .setWeight(if (bold) LayoutElementBuilders.FONT_WEIGHT_BOLD else LayoutElementBuilders.FONT_WEIGHT_NORMAL).build())
            .build()

    private fun button(label: String, bg: Int, fg: Int, extra: String?): LayoutElementBuilders.LayoutElement {
        val act = ActionBuilders.AndroidActivity.Builder().setPackageName(packageName).setClassName("app.runelift.wear.WatchActivity")
        if (extra != null) act.addKeyToExtraMapping("start", ActionBuilders.AndroidStringExtra.Builder().setValue(extra).build())
        val click = ModifiersBuilders.Clickable.Builder().setId("go").setOnClick(ActionBuilders.LaunchAction.Builder().setAndroidActivity(act.build()).build()).build()
        return LayoutElementBuilders.Box.Builder().setWidth(wrap()).setHeight(dp(44f))
            .setHorizontalAlignment(LayoutElementBuilders.HORIZONTAL_ALIGN_CENTER).setVerticalAlignment(LayoutElementBuilders.VERTICAL_ALIGN_CENTER)
            .setModifiers(ModifiersBuilders.Modifiers.Builder().setClickable(click)
                .setBackground(ModifiersBuilders.Background.Builder().setColor(argb(bg)).setCorner(ModifiersBuilders.Corner.Builder().setRadius(dp(22f)).build()).build())
                .setPadding(ModifiersBuilders.Padding.Builder().setStart(dp(22f)).setEnd(dp(22f)).build()).build())
            .addContent(text(label, 15f, fg, true, 1)).build()
    }

    /* Bouton qui reste sur la tuile (LoadAction) : un nouvel identifiant à chaque dessin, pour qu'un même toucher ne compte qu'une fois. */
    private fun tapBtn(label: String, bg: Int, fg: Int, id: String): LayoutElementBuilders.LayoutElement {
        val click = ModifiersBuilders.Clickable.Builder().setId(id).setOnClick(ActionBuilders.LoadAction.Builder().build()).build()
        return LayoutElementBuilders.Box.Builder().setWidth(wrap()).setHeight(dp(40f))
            .setHorizontalAlignment(LayoutElementBuilders.HORIZONTAL_ALIGN_CENTER).setVerticalAlignment(LayoutElementBuilders.VERTICAL_ALIGN_CENTER)
            .setModifiers(ModifiersBuilders.Modifiers.Builder().setClickable(click)
                .setBackground(ModifiersBuilders.Background.Builder().setColor(argb(bg)).setCorner(ModifiersBuilders.Corner.Builder().setRadius(dp(20f)).build()).build())
                .setPadding(ModifiersBuilders.Padding.Builder().setStart(dp(16f)).setEnd(dp(16f)).build()).build())
            .addContent(text(label, 14f, fg, true, 1)).build()
    }

    private fun space(h: Float) = LayoutElementBuilders.Spacer.Builder().setHeight(dp(h)).build()

    override fun onTileRequest(requestParams: RequestBuilders.TileRequest): ListenableFuture<TileBuilders.Tile> {
        WS.init(this)
        /* Tuile « Aujourd'hui » : le toucher sur « + Eau » arrive ici (identifiant w<heure du dessin>), compté une seule fois. */
        try {
            val cid = requestParams.currentState.lastClickableId
            val p = getSharedPreferences("rl_tile", Context.MODE_PRIVATE)
            if (cid.startsWith("w") && cid != p.getString("done", "")) { p.edit().putString("done", cid).apply(); WS.dayCmd(this, "water", 1) }
        } catch (e: Exception) {}
        val acc = WS.acc(); val onAcc = WS.onAcc()
        val white = 0xFFFFFFFF.toInt(); val muted = 0xFF8A93A0.toInt()
        val col = LayoutElementBuilders.Column.Builder().setWidth(expand()).setHorizontalAlignment(LayoutElementBuilders.HORIZONTAL_ALIGN_CENTER)
        col.addContent(text("Runelift", 13f, acc, true, 1)).addContent(space(6f))
        if (WS.on()) {
            val (d, n) = WS.doneCount()
            col.addContent(text(WS.st?.optString("n") ?: "", 16f, white, true))
            col.addContent(space(4f))
            col.addContent(text(WS.t("$d/$n séries", "$d/$n sets"), 14f, muted, false, 1))
            col.addContent(space(10f))
            col.addContent(button(WS.t("Ouvrir", "Open"), acc, onAcc, null))
        } else if (WS.day() != null) {
            val d = WS.day()!!
            col.addContent(text(WS.t("Aujourd'hui", "Today"), 12f, muted, false, 1))
            val mu = d.optJSONObject("mu")
            val what = when { mu == null -> WS.t("Rien de prévu", "Nothing planned"); mu.optInt("rest", 0) == 1 -> WS.t("Repos", "Rest day"); mu.optInt("d", 0) == 1 -> mu.optString("n") + " ✓"; else -> mu.optString("n") }
            col.addContent(text(what, 16f, white, true, 1))
            d.optJSONObject("fd")?.let { f ->
                val k = f.optInt("k"); val g = f.optInt("g"); val w = f.optInt("w"); val wg = f.optInt("wg", 2000)
                col.addContent(space(4f)).addContent(text((if (g > 0) "$k / $g kcal" else "$k kcal") + "  ·  " + String.format(java.util.Locale.FRANCE, "%.1f / %.1f L", w / 1000f, wg / 1000f), 12f, muted, false, 1))
            }
            col.addContent(space(8f))
            val row = LayoutElementBuilders.Row.Builder().setVerticalAlignment(LayoutElementBuilders.VERTICAL_ALIGN_CENTER)
            if (d.optJSONObject("fd") != null) row.addContent(tapBtn(WS.t("+ Eau", "+ Water"), 0xFF2A3342.toInt(), white, "w" + System.currentTimeMillis())).addContent(LayoutElementBuilders.Spacer.Builder().setWidth(dp(6f)).build())
            row.addContent(button(if (mu?.optString("id").isNullOrEmpty() || mu?.optInt("d", 0) == 1) WS.t("Ouvrir", "Open") else WS.t("Go", "Go"), acc, onAcc, if (mu?.optString("id").isNullOrEmpty() || mu?.optInt("d", 0) == 1) null else mu?.optString("id")))
            col.addContent(row.build())
        } else {
            val rts = WS.routines()
            val r = rts?.optJSONObject(0)
            if (r == null) {
                col.addContent(text(WS.t("Ouvre Runelift sur ton téléphone", "Open Runelift on your phone"), 14f, white))
                col.addContent(space(10f)).addContent(button(WS.t("Ouvrir", "Open"), acc, onAcc, null))
            } else {
                val today = r.optInt("td", 0) == 1
                col.addContent(text(if (today) WS.t("Aujourd'hui", "Today") else WS.t("Prochaine routine", "Next routine"), 12f, muted, false, 1))
                col.addContent(text(r.optString("n"), 17f, white, true))
                col.addContent(text(WS.t("${r.optJSONArray("ex")?.length() ?: 0} exercices", "${r.optJSONArray("ex")?.length() ?: 0} exercises"), 12f, muted, false, 1))
                col.addContent(space(10f))
                col.addContent(button(WS.t("Commencer", "Start"), acc, onAcc, r.optString("id")))
            }
        }
        val root = LayoutElementBuilders.Box.Builder().setWidth(expand()).setHeight(expand())
            .setHorizontalAlignment(LayoutElementBuilders.HORIZONTAL_ALIGN_CENTER).setVerticalAlignment(LayoutElementBuilders.VERTICAL_ALIGN_CENTER)
            .addContent(col.build()).build()
        val tile = TileBuilders.Tile.Builder().setResourcesVersion("1")
            .setFreshnessIntervalMillis(if (WS.on()) 60_000L else 30 * 60_000L)
            .setTileTimeline(TimelineBuilders.Timeline.fromLayoutElement(root)).build()
        return done(tile)
    }

    override fun onTileResourcesRequest(requestParams: RequestBuilders.ResourcesRequest): ListenableFuture<ResourceBuilders.Resources> =
        done(ResourceBuilders.Resources.Builder().setVersion("1").build())

    /* Réponse immédiate (sans la grosse bibliothèque Guava, pour une appli plus légère). */
    private fun <T> done(v: T): ListenableFuture<T> = CallbackToFutureAdapter.getFuture { c -> c.set(v); "runelift" }
}
