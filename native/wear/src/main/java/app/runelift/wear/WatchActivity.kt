package app.runelift.wear

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.content.res.ColorStateList
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.TextUtils
import android.util.TypedValue
import android.view.GestureDetector
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.InputDevice
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import org.json.JSONObject
import kotlin.math.abs

/* Trois pages pendant une séance. Les onglets et les gestes donnent accès aux mêmes écrans.
   Page 0 = tous les exercices, page 1 = série en cours, page 2 = options. */
class WatchActivity : androidx.activity.ComponentActivity() {
    companion object { @Volatile var visible = false; @Volatile var demoMode = false }

    private val BG = Color.parseColor("#101214")
    private val MUTED = Color.parseColor("#A8B0BA")
    private val HEART = Color.parseColor("#EF5A6F")
    private val CARD = Color.parseColor("#282D33")
    private val ACC get() = WS.acc()
    private val ON_ACC get() = WS.onAcc()

    private lateinit var scroll: LockScroll
    private lateinit var halo: Halo
    private var home = 0                    // accueil : 0 = Muscu, 1 = Cardio, 2 = Méditation
    private var peek = false                // pendant le repos : préparer la série suivante
    private var breathT0 = 0L; private var breathEnd = 0L; private var breathPh = -1
    private lateinit var col: LinearLayout
    private val h = Handler(Looper.getMainLooper())
    private val uiCb: () -> Unit = { paint() }
    /* Prochain passage : juste après le prochain changement de chiffre du minuteur affiché. */
    private fun beat(): Long {
        val now = System.currentTimeMillis(); var d = 500L
        if (WS.on()) {
            if (!WS.isLocal()) WS.sync(this)
            val c = WS.cl()
            if (WS.restEnd > now) d = minOf(d, Clock.nextDown(WS.restEnd - now))
            d = minOf(d, Clock.nextUp(if (c != null) clMs(c) else WS.elapsedMs()))
        } else WS.rb()?.let { rb ->
            WS.sync(this)
            val e = WS.ptime(rb.optLong("e", 0L)); val t0 = WS.ptime(rb.optLong("t0", 0L))
            if (e > now) d = minOf(d, Clock.nextDown(e - now)) else if (t0 > 0L) d = minOf(d, Clock.nextUp(now - t0))
        }
        return (d + 4L).coerceIn(20L, 500L)
    }
    /* Écran tamisé (ambiant), comme les applis d'entraînement : quand l'écran s'éteint, Runelift reste affiché en sombre
       (rien de coloré, texte gris) au lieu de laisser la place au cadran. Mis à jour une fois par minute par le système. */
    private var amb = false
    private val ambCb = object : androidx.wear.ambient.AmbientLifecycleObserver.AmbientLifecycleCallback {
        override fun onEnterAmbient(ambientDetails: androidx.wear.ambient.AmbientLifecycleObserver.AmbientDetails) { amb = true; h.removeCallbacks(loop); halo.visibility = View.GONE; ambDraw() }
        override fun onUpdateAmbient() { ambDraw() }
        override fun onExitAmbient() { amb = false; halo.visibility = View.VISIBLE; scroll.setBackgroundColor(BG); sig = ""; paint(); h.removeCallbacks(loop); h.post(loop) }
    }
    private fun ambDraw() {
        col.removeAllViews(); scroll.setBackgroundColor(Color.BLACK); scroll.scrollTo(0, 0)
        col.gravity = Gravity.CENTER; col.minimumHeight = scroll.height
        val G = Color.parseColor("#B8BEC6"); val now = System.currentTimeMillis()
        val rb = WS.rb()
        if (WS.on()) {
            WS.cur()?.let { (e, s) -> add(tv(WS.ex(e)?.optString("n") ?: "", 15f, G, true).apply { maxLines = 2; ellipsize = TextUtils.TruncateAt.END }, 0f); add(tv(WS.t("Série ${s + 1}/${WS.nSets(e)}", "Set ${s + 1}/${WS.nSets(e)}"), 12f, G), 4f) }
            val left = WS.restEnd - now
            if (left > 0) { val m = ((left + 59999) / 60000).toInt(); add(tv(WS.t("Repos", "Rest") + " · " + (if (left < 60000) WS.t("moins d'1 min", "under 1 min") else "$m min"), 17f, Color.WHITE, true), 10f) }
            add(tv(clock(WS.elapsedMs()).let { it.substring(0, it.lastIndexOf(':')) }, 12f, G), 8f)
        } else if (rb != null) {
            add(tv(rb.optString("n"), 15f, G, true).apply { maxLines = 2; ellipsize = TextUtils.TruncateAt.END }, 0f)
            if (rb.optString("s").isNotEmpty()) add(tv(rb.optString("s"), 13f, Color.WHITE, true).apply { maxLines = 2; ellipsize = TextUtils.TruncateAt.END }, 6f)
            add(tv(if (rb.optInt("p", 0) == 1) WS.t("En pause", "Paused") else WS.t("En cours", "In progress"), 11f, G), 6f)
        } else add(tv("Runelift", 15f, G, true), 0f)
    }
    private val loop = object : Runnable {
        override fun run() {
            if (amb) return
            WS.checkRest(this@WatchActivity)
            if (WS.prFlash) { WS.prFlash = false; halo.flash(WS.t("Record", "Record"), ACC, ON_ACC); WS.buzz(this@WatchActivity, longArrayOf(0, 70, 110, 70)) }
            breathTick(); paintLight(); haloSync()
            h.postDelayed(this, if (breathEnd > 0) 60L else beat())
        }
    }
    private var page = 1
    private var detail: String? = null      // routine ouverte (avant de commencer)
    private var field = 0                   // 0 = charge, 1 = répétitions
    private var arm = ""                    // bouton qui attend une confirmation
    private var armT = 0L
    private var sig = ""
    private var tvClock: TextView? = null
    private var tvCl: TextView? = null; private var tvZ: TextView? = null; private var tvD: TextView? = null; private var tvK: TextView? = null
    private var tvHr: TextView? = null
    private var tvBig: TextView? = null
    private var restProgress: ProgressBar? = null
    private var dragging = false
    private var askAb = false      // page « Es-tu sûr de vouloir abandonner ? »
    private var swapFor = -1       // liste pour remplacer un exercice
    private lateinit var gd: GestureDetector

    private fun dp(v: Float) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, resources.displayMetrics).toInt()
    private fun tv(text: String, sp: Float, color: Int, bold: Boolean = false) = TextView(this).apply {
        this.text = text; setTextSize(TypedValue.COMPLEX_UNIT_SP, sp); setTextColor(color); gravity = Gravity.CENTER
        if (bold) typeface = Typeface.DEFAULT_BOLD
    }
    private fun bg(color: Int, r: Float, stroke: Int = 0) = GradientDrawable().apply { setColor(color); cornerRadius = dp(r).toFloat(); if (stroke != 0) setStroke(dp(2f), stroke) }
    private fun pill(text: String, bgc: Int, fg: Int, sp: Float = 14f, padV: Float = 10f, click: (View) -> Unit) = tv(text, sp, fg, true).apply {
        background = bg(bgc, 40f)
        setPadding(dp(14f), dp(padV), dp(14f), dp(padV))
        isClickable = true
        setOnClickListener { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); click(v) }
    }
    /* Action qui efface quelque chose : pas de couleur imposée, un contour, une croix et une confirmation. */
    private fun danger(text: String, sp: Float, padV: Float, click: (View) -> Unit) =
        pill("✕  $text", BG, Color.WHITE, sp, padV, click).apply { background = bg(BG, 40f, MUTED) }
    private fun action(label: String, desc: String, color: Int, fg: Int, frac: Float, click: () -> Unit) =
        tp(label, frac, fg, true).apply {
            background = RippleDrawable(ColorStateList.valueOf(0x30FFFFFF), bg(color, 40f), null)
            contentDescription = desc
            isClickable = true
            setOnClickListener {
                performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
                click()
            }
        }

    private fun add(v: View, top: Float = 6f, full: Boolean = true) {
        col.addView(v, LinearLayout.LayoutParams(if (full) -1 else -2, -2).apply { topMargin = dp(top); gravity = Gravity.CENTER_HORIZONTAL })
    }
    private fun marquee(text: String, sp: Float, color: Int) = tv(text, sp, color, true).apply {
        isSingleLine = true
        ellipsize = TextUtils.TruncateAt.MARQUEE
        marqueeRepeatLimit = -1
        setHorizontallyScrolling(true)
        isSelected = true
    }
    /* Image ronde de l'exercice ; tant qu'elle n'est pas là, une lettre de couleur. */
    private fun img(key: String?, name: String, size: Float): View {
        val fr = android.widget.FrameLayout(this)
        fr.layoutParams = LinearLayout.LayoutParams(dp(size), dp(size))
        fr.background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(Color.parseColor("#3A424E")) }
        fr.clipToOutline = true
        fr.addView(tv(name.trim().take(1).uppercase(), size * 0.42f, ACC, true), android.widget.FrameLayout.LayoutParams(-1, -1))
        val iv = ImageView(this).apply { scaleType = ImageView.ScaleType.CENTER_CROP }
        fr.addView(iv, android.widget.FrameLayout.LayoutParams(-1, -1))
        if (!key.isNullOrEmpty()) Img.load(this, key) { b -> iv.background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(Color.WHITE) }; iv.setImageBitmap(b) }
        else Img.empty++
        return fr
    }
    private fun withImg(key: String?, name: String, content: View, size: Float = 44f): LinearLayout = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
        addView(img(key, name, size))
        addView(content, LinearLayout.LayoutParams(0, -2, 1f).apply { leftMargin = dp(8f) })
    }
    private fun armed(k: String) = arm == k && System.currentTimeMillis() - armT < 4000
    private fun confirmOr(k: String, run: () -> Unit) {
        if (armed(k)) { arm = ""; run() } else { arm = k; armT = System.currentTimeMillis(); h.postDelayed({ paint() }, 4100) }
        paint()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WS.init(this)
        try { lifecycle.addObserver(androidx.wear.ambient.AmbientLifecycleObserver(this, ambCb)) } catch (e: Exception) {}
        if (intent?.getBooleanExtra("rl_demo", false) == true) { demoMode = true; WS.demo(this) }
        intent?.getStringExtra("rl_rb")?.let { demoMode = true; WS.demoRb(this, it) }
        if (intent?.getBooleanExtra("rl_cardio", false) == true) { demoMode = true; WS.demoCardio(this, intent?.getStringExtra("rl_k") ?: "walk") }
        fromTile(intent)
        scroll = LockScroll(this).apply { setBackgroundColor(BG); isVerticalScrollBarEnabled = false; isFocusable = true; isFocusableInTouchMode = true }
        col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL
            val w = resources.displayMetrics.widthPixels
            setPadding((w * 0.14).toInt(), (w * 0.17).toInt(), (w * 0.14).toInt(), (w * 0.30).toInt())
            minimumHeight = resources.displayMetrics.heightPixels
        }
        /* Écran rond : ce qui arrive en haut ou en bas d'une liste s'efface en douceur au lieu d'être coupé par le bord. */
        scroll.isVerticalFadingEdgeEnabled = true
        scroll.setFadingEdgeLength((resources.displayMetrics.heightPixels * 0.2f).toInt())
        scroll.addView(col)
        halo = Halo(this)
        setContentView(android.widget.FrameLayout(this).apply {
            setBackgroundColor(BG)
            addView(scroll, android.widget.FrameLayout.LayoutParams(-1, -1))
            addView(halo, android.widget.FrameLayout.LayoutParams(-1, -1))
        })
        gd = GestureDetector(this, object : GestureDetector.SimpleOnGestureListener() {
            override fun onFling(e1: MotionEvent?, e2: MotionEvent, vx: Float, vy: Float): Boolean {
                if (e1 == null || dragging || askAb || swapFor >= 0) return false
                val dx = e2.x - e1.x; val dy = e2.y - e1.y
                /* Cartes empilées d'Aujourd'hui et de Nutrition : balayer vers le haut = carte suivante. */
                if (cardPage() && abs(dy) > dp(40f) && abs(dy) > abs(dx) * 1.2f) { vcMove(if (dy < 0) 1 else -1); return true }
                if (abs(dx) < dp(45f) || abs(dx) < abs(dy) * 1.4f) return false
                if (!WS.on()) {
                    /* Accueil : trois pages côte à côte. Le balayage du bord ne ferme pas l'appli (windowSwipeToDismiss = false). */
                    if (detail != null) return false
                    val nh = if (dx < 0) (home + 1).coerceAtMost(WS.pagesShown().size - 1) else (home - 1).coerceAtLeast(0)
                    if (nh != home) { home = nh; scroll.scrollTo(0, 0); scroll.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK); paint() }
                    return true
                }
                val lo = if (WS.cl() != null) 1 else 0
                val np = if (dx < 0) (page + 1).coerceAtMost(2) else (page - 1).coerceAtLeast(lo)
                if (np != page) showPage(np)
                return true
            }
        })
    }

    private fun fromTile(i: Intent?) {
        val rid = i?.getStringExtra("start") ?: return
        i.removeExtra("start")
        if (!WS.on() && rid.isNotEmpty()) { WS.load(this); h.postDelayed({ WS.start(this, rid) }, 400) }
    }
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent); setIntent(intent); fromTile(intent)
        // Tests sur émulateur seulement : « touche » le bouton qui contient ce texte.
        val t = intent.getStringExtra("rl_tap")
        if (demoMode && !t.isNullOrEmpty()) h.postDelayed({ tapText(t) }, 300)
        if (demoMode) intent.getStringExtra("rl_live")?.let { WS.live(it) }
    }
    private fun tapText(t: String) {
        fun find(v: View): View? {
            if (v is TextView && v.text.toString().contains(t)) return v
            if (v.contentDescription?.toString()?.contains(t) == true) return v
            if (v is android.view.ViewGroup) for (i in 0 until v.childCount) find(v.getChildAt(i))?.let { return it }
            return null
        }
        var v: View? = find(col)
        while (v != null && !v.isClickable) v = v.parent as? View
        android.util.Log.i("RLWatchTest", "tap $t: ${v?.performClick() == true}")
    }

    /* Lunette tactile / couronne : on la prend avant la liste qui défile, pour monter ou descendre les chiffres. */
    override fun dispatchGenericMotionEvent(ev: MotionEvent): Boolean {
        if (ev.action == MotionEvent.ACTION_SCROLL && ev.isFromSource(InputDevice.SOURCE_ROTARY_ENCODER) && onGenericMotionEvent(ev)) return true
        return super.dispatchGenericMotionEvent(ev)
    }

    override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
        if (gd.onTouchEvent(ev)) {
            val c = MotionEvent.obtain(ev); c.action = MotionEvent.ACTION_CANCEL; super.dispatchTouchEvent(c); c.recycle()
            return true
        }
        return super.dispatchTouchEvent(ev)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (askAb || swapFor >= 0) { askAb = false; swapFor = -1; paint(); return }
        if (!WS.on() && detail != null) { breathStop(); detail = null; paint(); return }
        if (!WS.on() && home != 0) { home = 0; scroll.scrollTo(0, 0); paint(); return }
        if (WS.on() && page == 1 && peek) { peek = false; paint(); return }
        if (WS.on() && page != 1) { showPage(1); return }
        @Suppress("DEPRECATION") super.onBackPressed()
    }

    /* Lunette / couronne : ajuste la charge ou les répétitions de la série en cours. */
    private var rotAcc = 0f
    override fun onGenericMotionEvent(ev: MotionEvent): Boolean {
        if (ev.action == MotionEvent.ACTION_SCROLL && ev.isFromSource(InputDevice.SOURCE_ROTARY_ENCODER) && !WS.on() && WS.rb() == null) {
            val v = -ev.getAxisValue(MotionEvent.AXIS_SCROLL)
            if (detail == "#kcal") { if (v != 0f) { qaAdj(if (v > 0) 1 else -1); scroll.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK) }; return true }
            if (cardPage()) { rotAcc += v; if (abs(rotAcc) >= 0.9f) { vcMove(if (rotAcc > 0) 1 else -1); rotAcc = 0f }; return true }
        }
        if (ev.action == MotionEvent.ACTION_SCROLL && ev.isFromSource(InputDevice.SOURCE_ROTARY_ENCODER) && WS.on() && page == 1 && !askAb && swapFor < 0 && WS.cl() == null && (peek || WS.restEnd <= System.currentTimeMillis())) {
            val c = WS.cur()
            if (c != null && WS.ex(c.first)?.optInt("c", 0) != 1) {
                val v = -ev.getAxisValue(MotionEvent.AXIS_SCROLL)
                if (v == 0f) return true
                // Lunette = réglage précis : un cran à la fois.
                WS.adjust(c.first, c.second, field, if (v > 0) 1.0 else -1.0)
                scroll.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
                return true
            }
        }
        return super.onGenericMotionEvent(ev)
    }

    /* Flèches ‹ › : série précédente / suivante (pas l'exercice entier). */
    private fun move(d: Int) {
        val n = WS.nEx(); if (n == 0) return
        val all = ArrayList<Pair<Int, Int>>()
        for (e in 0 until n) for (s in 0 until WS.nSets(e)) if (!WS.isDone(e, s)) all.add(e to s)
        if (all.isEmpty()) return
        val c = WS.cur() ?: all[0]
        val i = all.indexOf(c).let { if (it < 0) 0 else it }
        val t = all[((i + d) % all.size + all.size) % all.size]
        WS.exSel = t.first; WS.selE = t.first; WS.selS = t.second; field = 0; paint()
    }

    private var permT0 = 0L
    private fun perms() {
        val need = mutableListOf<String>()
        if (checkSelfPermission(Manifest.permission.BODY_SENSORS) != PackageManager.PERMISSION_GRANTED) need.add(Manifest.permission.BODY_SENSORS)
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) need.add(Manifest.permission.POST_NOTIFICATIONS)
        if (Build.VERSION.SDK_INT >= 36 && checkSelfPermission("android.permission.health.READ_HEART_RATE") != PackageManager.PERMISSION_GRANTED) need.add("android.permission.health.READ_HEART_RATE")
        val p = getSharedPreferences("rl", MODE_PRIVATE)
        val actOk = Build.VERSION.SDK_INT < 29 || checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED
        val clT0 = WS.cl()?.optLong("t0") ?: 0L // pendant un cardio : on redemande à chaque nouveau cardio, sinon aucun pas n'est compté
        if (!actOk && (if (clT0 > 0) p.getLong("askedActT0", 0L) != clT0 else !p.getBoolean("askedAct", false))) { p.edit().putBoolean("askedAct", true).putLong("askedActT0", clT0).apply(); need.add(Manifest.permission.ACTIVITY_RECOGNITION); requestPermissions(need.toTypedArray(), 3); return }
        if (need.isNotEmpty() && !p.getBoolean("asked", false)) { p.edit().putBoolean("asked", true).apply(); requestPermissions(need.toTypedArray(), 3) }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        service()
    }

    private fun service() {
        val i = Intent(this, HrService::class.java)
        if (WS.on() && checkSelfPermission(Manifest.permission.BODY_SENSORS) == PackageManager.PERMISSION_GRANTED) {
            try { startForegroundService(i) } catch (e: Exception) {}
        } else if (!WS.on()) {
            try { stopService(i) } catch (e: Exception) {}
        }
    }

    override fun onResume() {
        super.onResume()
        visible = true
        try { getSystemService(android.app.NotificationManager::class.java).cancel(5) } catch (e: Exception) {}   // la notification « Séance lancée » ne sert plus une fois l'appli ouverte
        WS.onUi(uiCb)
        WS.load(this)
        WS.send(this, JSONObject().put("a", "hello"))
        if (Img.ok == 0) WS.send(this, JSONObject().put("a", "imgs"))
        perms()
        sig = ""; paint()
        scroll.requestFocus()
        h.post(loop)
    }

    override fun onPause() {
        visible = false
        WS.offUi(uiCb)
        h.removeCallbacks(loop)
        super.onPause()
    }

    private fun clock(ms: Long): String { val s = (ms / 1000).coerceAtLeast(0); return if (s >= 3600) String.format("%d:%02d:%02d", s / 3600, s / 60 % 60, s % 60) else String.format("%d:%02d", s / 60, s % 60) }
    private fun hrLine(): String {
        val now = System.currentTimeMillis()
        val hr = if (WS.bpm > 0 && now - WS.bpmT < 20000) "♥ ${WS.bpm}   " else ""
        return "$hr${WS.kcal()} kcal"
    }

    private fun paintLight() {
        if (WS.on() != lastOn) { paint(); return }
        if (!WS.on()) { rbTick(); return }
        WS.cl()?.let { clUpdate(it) }
        tvClock?.let { set(it, clock(WS.elapsedMs())) }
        tvHr?.let { set(it, hrPrefix + hrLine()) }
        val now = System.currentTimeMillis()
        if (WS.restEnd > now) {
            val remaining = WS.restEnd - now
            tvBig?.let { set(it, clock(remaining + 999)) }
            restProgress?.progress = (remaining * 100 / (WS.restTot.coerceAtLeast(1) * 1000L)).toInt().coerceIn(0, 100)
        }
        else if (sig.contains("|rest|")) paint()
    }

    private fun set(t: TextView, s: String) { if (t.text.toString() != s) t.text = s }
    private var hrPrefix = ""
    private var lastOn = false
    private fun paint() { if (amb) { ambDraw(); return }; paintAll(); haloSync() }

    /* Anneau du bord : séries faites, repos qui se vide, souffle ; points de page sur l'accueil. */
    private fun haloSync() {
        val now = System.currentTimeMillis()
        if (!WS.on()) {
            if (breathEnd > now) { val t = (now - breathT0) % 10000; halo.pages(0, 0); halo.ring(if (t < 4000) t / 4000f else 1f - (t - 4000) / 6000f, ACC) }
            else { val pg = WS.pagesShown(); home = home.coerceIn(0, pg.size - 1); halo.vpages(if (cardPage()) vcN else 0, vc[vcKey()] ?: 0); halo.ring(-1f, if (detail == null && WS.rb() == null) pcol(pg[home]) else ACC); halo.pages(if (detail == null && WS.rb() == null && pg.size > 1) pg.size else 0, home) }
            return
        }
        halo.pages(0, 0); halo.vpages(0, 0)
        if (askAb || swapFor >= 0 || WS.cl() != null || page != 1) { halo.ring(-1f, ACC); return }
        if (WS.restEnd > now) halo.ring(((WS.restEnd - now).toFloat() / (WS.restTot.coerceAtLeast(1) * 1000f)).coerceIn(0f, 1f), ACC)
        else { val dn = WS.doneCount(); halo.ring(if (dn.second > 0) dn.first.toFloat() / dn.second else 0f, ACC) }
    }

    /* ---------- Respiration guidée par vibration (montre seule) ---------- */
    private fun breathStart(min: Int) {
        breathT0 = System.currentTimeMillis(); breathEnd = breathT0 + min * 60000L; breathPh = -1
        detail = "#breath"; scroll.scrollTo(0, 0); paint()
    }
    private fun breathStop() { if (breathEnd > 0) { breathEnd = 0; breathPh = -1 } }
    private fun breathTick() {
        if (breathEnd <= 0) return
        val now = System.currentTimeMillis()
        if (now >= breathEnd) { breathStop(); detail = null; home = WS.pagesShown().indexOf("d").coerceAtLeast(0); WS.buzz(this, longArrayOf(0, 200, 150, 200)); paint(); return }
        val ph = if ((now - breathT0) % 10000 < 4000) 0 else 1
        if (ph != breathPh) { breathPh = ph; WS.buzz(this, if (ph == 0) longArrayOf(0, 60) else longArrayOf(0, 170)) }
        tvBig?.let { set(it, if (ph == 0) WS.t("Inspire", "Breathe in") else WS.t("Expire", "Breathe out")) }
        tvClock?.let { set(it, clock(breathEnd - now + 999)) }
    }
    private fun breathView() {
        col.gravity = Gravity.CENTER
        tvBig = tp(WS.t("Inspire", "Breathe in"), 0.11f, Color.WHITE, true).also { col.addView(it, lp(-2, -2, 0f)) }
        tvClock = tp(clock(breathEnd - System.currentTimeMillis() + 999), 0.07f, MUTED, true).also { col.addView(it, lp(-2, -2, 0.02f)) }
        col.addView(pill(WS.t("Arrêter", "Stop"), CARD, Color.WHITE, 14f, 9f) { breathStop(); detail = null; paint() }, lp(-2, -2, 0.06f))
    }

    private fun paintAll() {
        if (dragging) return
        if (detail == "#kcal" && qaBuilt && !WS.on() && WS.rb() == null) return /* saisie en cours : on garde les champs et le clavier */
        val on = WS.on()
        if (on != lastOn) { lastOn = on; service(); page = 1; detail = null; askAb = false; swapFor = -1; peek = false; breathStop() }
        val now = System.currentTimeMillis()
        val c = WS.cur()
        val resting = on && WS.restEnd > now
        if (!resting || c == null) peek = false
        if (!on && detail == "#breath" && breathEnd <= 0) detail = null
        if ((on && WS.awake()) || breathEnd > 0 || (!on && WS.rb() != null && WS.awake())) window.addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        else window.clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val ns = listOf(on, page, detail, WS.cl()?.optLong("pat") ?: -1L, WS.cl() != null, if (resting) "|rest|" else "|set|", c, field, WS.ver, WS.pending.keys.sorted(), WS.halfP.keys.sorted(), c?.let { WS.half(it.first, it.second) }, WS.edits.toMap(), if (armed(arm)) arm else "", WS.exSel, Img.version, WS.isLocal(), askAb, swapFor, home, peek, breathEnd, WS.awake(), WS.bigTap(), vc.toString(), rbStop, WS.pageOrder().joinToString(""), WS.pageHidden().sorted()).joinToString("#")
        if (ns == sig) { paintLight(); return }
        sig = ns
        col.removeAllViews(); tvClock = null; tvHr = null; tvBig = null; tvCl = null; tvZ = null; tvD = null; tvK = null; restProgress = null; hrPrefix = ""
        col.gravity = if (on && page == 1) Gravity.CENTER else Gravity.CENTER_HORIZONTAL
        val sw = resources.displayMetrics.widthPixels; val shh = resources.displayMetrics.heightPixels
        if (on && page == 1 && !askAb && swapFor < 0) col.setPadding((sw * 0.07).toInt(), (shh * 0.04).toInt(), (sw * 0.07).toInt(), (shh * 0.04).toInt())
        else col.setPadding((sw * 0.14).toInt(), (shh * 0.17).toInt(), (sw * 0.14).toInt(), (shh * 0.30).toInt())
        val compact = on && page == 1 && !askAb && swapFor < 0
        scroll.locked = compact
        if (compact) col.post {
            if (sig == ns) scroll.locked = col.height <= scroll.height
        }
        if (!on && cardPage()) { col.gravity = Gravity.CENTER; scroll.locked = true; col.setPadding((sw * 0.12).toInt(), (shh * 0.1).toInt(), (sw * 0.12).toInt(), (shh * 0.1).toInt()) }
        if (!on) { val rb = WS.rb(); if (rb == null) { rbKey = ""; rbStop = false }; if (rb != null && detail == null) rbView(rb) else if (detail == "#order") orderView() else if (detail == "#kcal") kcalView() else if (detail != null) routineDetail(detail!!) else idle(); return }
        if (askAb) { col.gravity = Gravity.CENTER; abandonView(); return }
        if (swapFor >= 0) { swapView(swapFor); return }
        val cl = WS.cl()
        if (cl != null && cl.optLong("t0") != permT0) { permT0 = cl.optLong("t0"); perms() }
        if (cl != null) { if (page < 1) page = 1; col.gravity = Gravity.CENTER; col.setPadding((sw * 0.07).toInt(), (shh * 0.05).toInt(), (sw * 0.07).toInt(), (shh * 0.05).toInt()); tabs(WS.t("Cardio", "Cardio"), cardio = true); if (page == 2) clControls(cl) else clView(cl); return }
        tabs(if (resting) WS.t("Repos", "Rest") else WS.t("Série", "Set"))
        when (page) {
            0 -> overview()
            2 -> options(c)
            else -> if (resting && !peek) rest(c) else if (c == null) allDone() else setView(c.first, c.second)
        }
    }

    private fun showPage(next: Int) {
        page = next
        top()
    }
    /* Nouvel écran : toujours en haut, même si un bouton gardait le focus plus bas. */
    private fun top() {
        scroll.scrollTo(0, 0)
        paint()
        col.post { scroll.scrollTo(0, 0) }
    }

    private fun tabs(center: String, cardio: Boolean = false) {
        val labels = if (cardio) listOf(center, WS.t("Options", "Controls"))
            else listOf(WS.t("Exos", "Workout"), center, WS.t("Options", "Options"))
        val first = if (cardio) 1 else 0
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            background = bg(BG, 40f)
        }
        labels.forEachIndexed { i, label ->
            val target = i + first
            val selected = page == target
            val tab = action(label, label, if (selected) CARD else BG, if (selected) ACC else MUTED, 0.044f) {
                if (page != target) showPage(target)
            }
            tab.isSelected = selected
            bar.addView(tab, LinearLayout.LayoutParams(0, (W * 0.125f).toInt(), 1f))
        }
        /* Barre étroite : tout en haut d'un écran rond, il n'y a que 60 % de la largeur. */
        col.addView(bar, lp((W * (if (cardio) 0.46f else 0.60f)).toInt(), -2))
    }

    /* ---------- Cardio en direct (lancé depuis le téléphone) ---------- */
    private fun clMs(c: org.json.JSONObject): Long {
        val pat = c.optLong("pat"); val end = if (pat > 0) pat else WS.phoneNow()
        return (end - c.optLong("t0") - c.optLong("pms")).coerceAtLeast(0)
    }
    private fun clZone(b: Int, mx: Int): Pair<String, Int> {
        val f = b.toFloat() / mx.coerceAtLeast(100)
        return when {
            f >= .9f -> "Z5" to Color.parseColor("#ef4444")
            f >= .8f -> "Z4" to Color.parseColor("#fb923c")
            f >= .7f -> "Z3" to Color.parseColor("#facc15")
            f >= .6f -> "Z2" to Color.parseColor("#4ade80")
            else -> "Z1" to Color.parseColor("#7dd3fc")
        }
    }

    /* Page « commandes » : Pause / Reprendre, Terminer, Abandonner */
    private fun clControls(c: org.json.JSONObject) {
        val paused = c.optLong("pat") > 0
        col.addView(pill(if (paused) WS.t("Reprendre", "Resume") else "Pause", CARD, Color.WHITE, 15f, 10f) { WS.clPause(this) }, lp(-2, -2, 0.03f))
        col.addView(pill(if (armed("clfin")) WS.t("Confirmer", "Confirm") else WS.t("Terminer", "Finish"), ACC, ON_ACC, 15f, 10f) { confirmOr("clfin") { WS.clFinish(this) } }, lp(-2, -2, 0.025f))
        col.addView(danger(WS.t("Abandonner", "Discard"), 13f, 9f) { askAb = true; top() }, lp(-2, -2, 0.025f))
    }
    private fun clUpdate(c: org.json.JSONObject) {
        val ms = clMs(c); val now = System.currentTimeMillis()
        tvCl?.let { set(it, clock(ms)) }
        tvZ?.let {
            if (WS.bpm > 0 && now - WS.bpmT < 20000) { val z = clZone(WS.bpm, c.optInt("mx", 190)); set(it, "♥ ${WS.bpm}  ${z.first}"); it.setTextColor(z.second) }
            else { set(it, "♥ –"); it.setTextColor(Color.WHITE) }
        }
        val km = c.optDouble("km", 0.0)
        tvD?.let {
            val txt = if (c.optInt("sp", 0) == 1) String.format(java.util.Locale.FRANCE, "%.2f km · %.1f km/h", km, if (km > 0.05) km / (ms / 3600000.0) else 0.0)
            else { val pace = if (km > 0.05) { val pm = ms / 60000.0 / km; String.format("%d:%02d", pm.toInt(), ((pm - pm.toInt()) * 60).toInt()) } else "–"; String.format(java.util.Locale.FRANCE, "%.2f km · %s /km", km, pace) }
            set(it, txt)
        }
        tvK?.let { set(it, "${c.optInt("kc", 0)} kcal") }
    }
    private fun clView(c: org.json.JSONObject) {
        val paused = c.optLong("pat") > 0
        tvCl = tp(clock(clMs(c)), 0.19f, if (paused) MUTED else Color.WHITE, true).also { col.addView(it, lp(-2, -2, 0f)) }
        tvZ = tp("♥ –", 0.10f, Color.WHITE, true).also { col.addView(it, lp(-2, -2, 0.01f)) }
        if (c.optInt("g", 0) == 1) tvD = tp("", 0.05f, Color.WHITE, false).also { col.addView(it, lp(-2, -2, 0.012f)) }
        tvK = tp("", 0.05f, MUTED, false).also { col.addView(it, lp(-2, -2, 0.008f)) }
        clUpdate(c)
    }

    /* ---------- Hors séance : routines ---------- */
    /* Accueil (12.274.0) : quatre pages côte à côte. Aujourd'hui et Nutrition sont des cartes empilées (balayer vers le haut ou le bas,
       ou tourner la lunette), une chose par écran ; Entraînement et Récup sont des listes courtes. */
    private fun idle() { val pg = WS.pagesShown(); when (pg[home.coerceIn(0, pg.size - 1)]) { "t" -> homeToday(); "n" -> homeNutri(); "r" -> homeRecup(); else -> homeTrain() } }
    private fun cardPage(): Boolean { if (WS.on() || detail != null || WS.rb() != null || breathEnd > 0) return false; val pg = WS.pagesShown(); return pg[home.coerceIn(0, pg.size - 1)] in listOf("t", "n") }
    private val vc = HashMap<String, Int>()
    private var vcN = 1
    private fun vcKey() = WS.pagesShown().let { it[home.coerceIn(0, it.size - 1)] }
    private fun vcMove(d: Int): Boolean {
        val k = vcKey(); val i = (vc[k] ?: 0); val j = (i + d).coerceIn(0, (vcN - 1).coerceAtLeast(0))
        if (j == i) return false
        vc[k] = j; scroll.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK); paint(); return true
    }
    /* Montre la carte i parmi la liste (les cartes finies ne sont pas dans la liste). */
    private fun cards(k: String, list: List<() -> Unit>) {
        vcN = list.size.coerceAtLeast(1)
        val i = (vc[k] ?: 0).coerceIn(0, vcN - 1); vc[k] = i
        if (list.isNotEmpty()) list[i]()
    }

    /* Couleur de chaque page : une nuance de la couleur d'accent du thème (plus claire ou plus foncée), toujours la même pour une page. */
    private fun pcol(k: String): Int {
        val f = when (k) { "t" -> 0f; "e" -> 0.32f; "r" -> -0.3f; "n" -> 0.5f; else -> 0.16f }
        val c = ACC; val r = Color.red(c); val g = Color.green(c); val b = Color.blue(c)
        fun mx(x: Int) = if (f >= 0f) (x + (255 - x) * f).toInt() else (x * (1f + f)).toInt()
        return Color.rgb(mx(r), mx(g), mx(b))
    }
    private val PAGE_NAMES = mapOf("t" to listOf("Aujourd'hui", "Today"), "e" to listOf("Entraînement", "Training"), "r" to listOf("Récup", "Recovery"), "n" to listOf("Nutrition", "Nutrition"))
    private fun pname(k: String) = PAGE_NAMES[k]?.let { WS.t(it[0], it[1]) } ?: k
    private fun onCol(c: Int) = if (Color.red(c) * 0.299 + Color.green(c) * 0.587 + Color.blue(c) * 0.114 > 150) Color.parseColor("#101214") else Color.WHITE
    private fun big(text: String, top: Float, sp: Float = 21f) = add(tv(text, sp, Color.WHITE, true).apply { maxLines = 2; ellipsize = TextUtils.TruncateAt.END }, top)
    private fun startBtn(label: String, k: String, go: () -> Unit) = add(pill(label, pcol(k), onCol(pcol(k)), 15f, 11f) { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); go(); (v as TextView).text = WS.t("Démarrage…", "Starting…") }, 14f)

    /* ---------- Aujourd'hui : une carte par activité du jour ; une activité finie disparaît, le lendemain amène la suivante du plan ---------- */
    private fun actCard(label: String, name: String, go: () -> Unit) = {
        add(tv(label, 12f, pcol("t"), true), 0f)
        big(name, 4f)
        startBtn(WS.t("Démarrer", "Start"), "t", go)
    }
    private fun homeToday() {
        val d = WS.day()
        if (d == null) { add(tv(pname("t"), 15f, pcol("t"), true), 0f); add(tv(WS.t("Ouvre Runelift sur ton téléphone.", "Open Runelift on your phone."), 13f, MUTED), 8f); vcN = 1; return }
        val L = ArrayList<() -> Unit>()
        var rest = false
        d.optJSONObject("mu")?.let { m -> if (m.optInt("rest", 0) == 1) rest = true else if (m.optInt("d", 0) == 0) { val id = m.optString("id"); L.add(actCard(WS.t("Musculation", "Strength"), m.optString("n")) { WS.start(this, id) }) } }
        d.optJSONObject("st")?.let { x -> if (x.optInt("d", 0) == 0) { val id = x.optString("id"); L.add(actCard(WS.t("Étirements", "Stretching"), x.optString("n")) { WS.rbStart(this, "st", id) }) } }
        d.optJSONObject("md")?.let { x -> if (x.optInt("d", 0) == 0) { val id = x.optString("id"); L.add(actCard(WS.t("Méditation", "Meditation"), x.optString("n")) { WS.rbStart(this, "md", id) }) } }
        val order = { add(pill(WS.t("Ordre des pages", "Page order"), CARD, MUTED, 11f, 6f) { detail = "#order"; scroll.scrollTo(0, 0); paint() }, 14f) }
        if (L.isEmpty()) L.add {
            add(tv(pname("t"), 12f, pcol("t"), true), 0f)
            big(if (rest) WS.t("Jour de repos", "Rest day") else WS.t("Journée terminée", "Day complete"), 4f)
            add(tv(WS.t("Tout est fait pour aujourd'hui.", "Everything is done for today."), 12f, MUTED), 4f)
            order()
        } else { val lastC = L.removeAt(L.size - 1); L.add { lastC(); order() } }
        cards("t", L)
    }

    /* ---------- Nutrition, comme sur MyFitnessPal : calories restantes, eau, aliments fréquents, ajout rapide ---------- */
    private val qa = intArrayOf(200, 0, 0, 0)
    private val added = HashMap<String, Long>()
    private var qaBuilt = false
    private val qaEt = arrayOfNulls<android.widget.EditText>(4)
    private fun ringV(frac: Float, bigT: String, smallT: String, tap: (() -> Unit)? = null) = add(Ring(this, frac, pcol("n"), CARD, bigT, smallT).apply { sizePx = (W * 0.5f).toInt(); if (tap != null) { isClickable = true; setOnClickListener { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); tap() } } }, 4f, false)
    private fun qaOpen() { qa[0] = 0; qa[1] = 0; qa[2] = 0; qa[3] = 0; qaBuilt = false; detail = "#kcal"; scroll.scrollTo(0, 0); paint() }
    private fun homeNutri() {
        val f = WS.day()?.optJSONObject("fd")
        if (f == null) { add(tv(pname("n"), 15f, pcol("n"), true), 0f); add(tv(WS.t("Ouvre Runelift sur ton téléphone.", "Open Runelift on your phone."), 13f, MUTED), 8f); vcN = 1; return }
        val L = ArrayList<() -> Unit>()
        L.add {
            val k = f.optInt("k"); val g = f.optInt("g")
            add(tv(WS.t("Calories", "Calories"), 12f, pcol("n"), true), 0f)
            if (g > 0) ringV(k.toFloat() / g, "${g - k}", if (g - k >= 0) WS.t("restantes", "left") else WS.t("de trop", "over")) { qaOpen() } else ringV(0f, "$k", "kcal") { qaOpen() }
            add(LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER
                for ((key, gk, lab) in listOf(Triple("p", "pg", WS.t("P", "P")), Triple("c", "cg", WS.t("G", "C")), Triple("f", "fg", WS.t("L", "F")))) {
                    val v = f.optInt(key); val gv = f.optInt(gk)
                    addView(tv("$lab " + (if (gv > 0) "$v/$gv" else "$v"), 11f, Color.WHITE, true), LinearLayout.LayoutParams(-2, -2).apply { rightMargin = (W * 0.025f).toInt() })
                }
            }, 6f)
        }
        L.add {
            val w = f.optInt("w"); val wg = f.optInt("wg", 2000)
            fun Lt(x: Int) = String.format(java.util.Locale.FRANCE, "%.2f", x / 1000f).trimEnd('0').trimEnd(',', '.')
            add(tv(WS.t("Eau", "Water"), 12f, pcol("n"), true), 0f)
            ringV(if (wg > 0) w.toFloat() / wg else 0f, Lt(w) + " L", WS.t("sur ${Lt(wg)} L", "of ${Lt(wg)} L"))
            add(LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER
                if (w > 0) addView(pill("−", CARD, Color.WHITE, 15f, 8f) { v -> v.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK); WS.dayCmd(this@WatchActivity, "water", -1) }, LinearLayout.LayoutParams(-2, -2).apply { rightMargin = (W * 0.03f).toInt() })
                addView(pill(WS.t("+ 1 verre", "+ 1 glass"), pcol("n"), onCol(pcol("n")), 15f, 8f) { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); WS.dayCmd(this@WatchActivity, "water", 1) })
            }, 6f)
        }
        val top = f.optJSONArray("top")
        val n = top?.length() ?: 0
        for (part in 0 until (n + 2) / 3) L.add {
            add(tv(WS.t("Souvent", "Frequent"), 12f, pcol("n"), true), 0f)
            for (i in part * 3 until minOf(n, part * 3 + 3)) {
                val o = top!!.optJSONObject(i) ?: continue; val id = o.optString("i"); val kc = o.optInt("k")
                add(LinearLayout(this).apply {
                    orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER
                    background = bg(CARD, 22f); setPadding(dp(10f), dp(6f), dp(10f), dp(6f)); isClickable = true
                    val t1 = tv(o.optString("n"), 13f, Color.WHITE, true).apply { maxLines = 1; ellipsize = TextUtils.TruncateAt.END }
                    val ok = System.currentTimeMillis() - (added[id] ?: 0L) < 5000
                    val t2 = tv(if (ok) WS.t("Ajouté", "Added") else "${o.optString("l")} · $kc kcal", 10f, if (ok) pcol("n") else MUTED).apply { maxLines = 1; ellipsize = TextUtils.TruncateAt.END }
                    addView(t1); addView(t2)
                    setOnClickListener { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); added[id] = System.currentTimeMillis(); WS.dayFood(this@WatchActivity, id, kc); t2.text = WS.t("Ajouté", "Added"); t2.setTextColor(pcol("n")) }
                }, 6f)
            }
        }
        L.add {
            add(tv(WS.t("Ajout rapide", "Quick add"), 12f, pcol("n"), true), 0f)
            big(WS.t("Calories et macros", "Calories and macros"), 4f, 16f)
            add(pill(WS.t("Ajouter", "Add"), pcol("n"), onCol(pcol("n")), 15f, 11f) { qaOpen() }, 14f)
        }
        cards("n", L)
    }
    /* Ajout rapide : calories obligatoires, puis protéines, glucides et lipides au choix (un écran chacun, Passer = 0). Lunette ou − / +. */
    /* Lunette : les calories montent ou descendent de 10 (le chiffre reste modifiable au clavier). */
    private fun qaAdj(d: Int) { qa[0] = (qa[0] + d * 10).coerceIn(0, 5000); qaEt[0]?.let { it.setText(if (qa[0] > 0) "${qa[0]}" else ""); it.setSelection(it.text.length) } }
    private fun qaSend() {
        for (i in 0..3) qa[i] = qaEt[i]?.text?.toString()?.trim()?.toIntOrNull() ?: qa[i]
        if (qa[0] <= 0) { halo.flash(WS.t("Écris les calories", "Enter the calories"), CARD, Color.WHITE); qaEt[0]?.requestFocus(); return }
        WS.dayKcal(this, qa[0].coerceAtMost(5000), qa[1].coerceIn(0, 500), qa[2].coerceIn(0, 500), qa[3].coerceIn(0, 500))
        qaBuilt = false; detail = null; vc["n"] = 0; paint(); halo.flash(WS.t("Ajouté", "Added"), pcol("n"), onCol(pcol("n")))
    }
    /* Champ chiffré : le toucher ouvre le pavé numérique de la montre (comme l'ajout rapide de MyFitnessPal). */
    private fun qaField(i: Int, sp: Float, hint: String, next: Boolean): android.widget.EditText = android.widget.EditText(this).apply {
        inputType = android.text.InputType.TYPE_CLASS_NUMBER
        imeOptions = android.view.inputmethod.EditorInfo.IME_ACTION_DONE /* Valider ferme le pavé : on touche ensuite le champ suivant (la flèche « suivant » ne disait pas quel champ venait) */
        setSingleLine(true); gravity = Gravity.CENTER; setTextColor(Color.WHITE); setHintTextColor(Color.parseColor("#5C646E"))
        setTextSize(TypedValue.COMPLEX_UNIT_SP, sp); typeface = android.graphics.Typeface.DEFAULT_BOLD; this.hint = hint
        filters = arrayOf(android.text.InputFilter.LengthFilter(if (i == 0) 4 else 3))
        background = bg(CARD, 18f); setPadding(dp(6f), dp(5f), dp(6f), dp(5f))
        if (qa[i] > 0) setText("${qa[i]}")
        addTextChangedListener(object : android.text.TextWatcher {
            override fun beforeTextChanged(x: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun onTextChanged(x: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun afterTextChanged(e: android.text.Editable?) { qa[i] = e?.toString()?.toIntOrNull() ?: 0 }
        })
        qaEt[i] = this
    }
    /* Ajout rapide sur un seul écran : les calories en gros, protéines, glucides et lipides (facultatifs) juste en dessous. */
    private fun kcalView() {
        qaBuilt = true
        add(tv(WS.t("Ajout rapide", "Quick add"), 13f, pcol("n"), true), 0f)
        add(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            addView(qaField(0, 24f, "0", true), LinearLayout.LayoutParams((W * 0.36f).toInt(), -2))
            addView(tv("kcal", 13f, MUTED, true), LinearLayout.LayoutParams(-2, -2).apply { leftMargin = dp(6f) })
        }, 6f, false)
        add(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER
            for ((i, l) in listOf(1 to WS.t("Prot.", "Protein"), 2 to WS.t("Gluc.", "Carbs"), 3 to WS.t("Lip.", "Fat"))) addView(LinearLayout(this@WatchActivity).apply {
                orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL
                addView(tv(l, 10f, MUTED, true))
                addView(qaField(i, 15f, "g", i < 3), LinearLayout.LayoutParams((W * 0.2f).toInt(), -2).apply { topMargin = dp(2f) })
            }, LinearLayout.LayoutParams(-2, -2).apply { leftMargin = dp(3f); rightMargin = dp(3f) })
        }, 8f)
        add(pill(WS.t("Ajouter", "Add"), pcol("n"), onCol(pcol("n")), 14f, 9f) { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); qaSend() }, 10f)
        add(pill(WS.t("‹ Retour", "‹ Back"), CARD, MUTED, 12f, 6f) { qaBuilt = false; detail = null; paint() }, 8f, false)
    }
    /* Ordre des pages : monter, descendre, cacher. */
    private fun orderView() {
        add(tv(WS.t("Ordre des pages", "Page order"), 15f, Color.WHITE, true), 0f)
        val l = WS.pageOrder(); val h = WS.pageHidden()
        for ((i, k) in l.withIndex()) {
            val hid = k in h
            add(tv(pname(k) + if (hid) WS.t(" (cachée)", " (hidden)") else "", 14f, if (hid) MUTED else pcol(k), true), 10f)
            add(LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER
                val lp = { LinearLayout.LayoutParams(-2, -2).apply { rightMargin = (W * 0.02f).toInt() } }
                if (i > 0) addView(pill("▲", CARD, Color.WHITE, 13f, 6f) { WS.pageMove(k, -1); paint() }, lp())
                if (i < l.size - 1) addView(pill("▼", CARD, Color.WHITE, 13f, 6f) { WS.pageMove(k, 1); paint() }, lp())
                addView(pill(if (hid) WS.t("Afficher", "Show") else WS.t("Cacher", "Hide"), CARD, Color.WHITE, 12f, 6f) { WS.pageToggle(k); paint() })
            }, 4f)
        }
        add(pill(WS.t("‹ Retour", "‹ Back"), CARD, Color.WHITE, 13f, 7f) { detail = null; home = 0; paint() }, 12f, false)
    }

    private fun section(t: String, k: String, top: Float = 14f) = add(tv(t, 11f, pcol(k), true), top)
    private fun rbPill(label: String, k: String, id: String, top: Float) {
        add(pill(label, CARD, Color.WHITE, 13f, 8f) { v ->
            v.performHapticFeedback(HapticFeedbackConstants.CONFIRM)
            WS.rbStart(this, k, id)
            (v as TextView).text = WS.t("Démarrage…", "Starting…")
        }, top)
    }
    /* ---------- Récup : étirements, respiration sur la montre, chronomètre et minuteurs ---------- */
    private fun homeRecup() {
        add(tv(pname("r"), 17f, pcol("r"), true), 0f)
        val l = WS.sts()
        if (l != null && l.length() > 0) { section(WS.t("Étirements", "Stretching"), "r", 8f); for (i in 0 until l.length()) { val r = l.optJSONObject(i) ?: continue; rbPill(r.optString("n"), "st", r.optString("id"), 6f) } }
        section(WS.t("Respiration", "Breathing"), "r")
        add(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER
            for (m in listOf(1, 3, 5)) addView(pill("$m min", CARD, Color.WHITE, 13f, 8f) { breathStart(m) }, LinearLayout.LayoutParams(-2, -2).apply { rightMargin = (W * 0.02f).toInt() })
        }, 6f)
        section(WS.t("Minuteurs", "Timers"), "r")
        rbPill(WS.t("Chronomètre", "Stopwatch"), "ch", "", 6f)
        val t = WS.tms()
        for (i in 0 until (t?.length() ?: 0)) { val r = t!!.optJSONObject(i) ?: continue; rbPill(r.optString("n"), "tm", r.optString("id"), 6f) }
        if (l == null) add(tv(WS.t("Ouvre Runelift sur ton téléphone pour voir tes étirements.", "Open Runelift on your phone to see your stretches."), 11f, MUTED), 10f)
    }

    private fun routineBox(r: JSONObject): View {
        val today = r.optInt("td", 0) == 1
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER
            background = bg(CARD, 24f, if (today) pcol("e") else 0)
            setPadding(dp(12f), dp(9f), dp(12f), dp(9f))
            isClickable = true
            setOnClickListener { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); detail = r.optString("id"); scroll.scrollTo(0, 0); paint() }
            if (today) addView(tv(WS.t("Aujourd'hui", "Today"), 11f, pcol("e"), true))
            addView(tv(r.optString("n"), 14f, Color.WHITE, true).apply { maxLines = 2; ellipsize = TextUtils.TruncateAt.END })
        }
    }
    private val CL_KINDS = listOf(
        Triple("run", 1, listOf("Course dehors", "Outdoor run")), Triple("walk", 1, listOf("Marche dehors", "Outdoor walk")), Triple("bike", 1, listOf("Vélo dehors", "Outdoor bike")),
        Triple("run", 0, listOf("Tapis : course", "Treadmill run")), Triple("walk", 0, listOf("Tapis : marche", "Treadmill walk")), Triple("bike", 0, listOf("Vélo stationnaire", "Stationary bike")),
        Triple("ell", 0, listOf("Elliptique", "Elliptical")), Triple("stair", 0, listOf("Escaliers", "Stairs")), Triple("row", 0, listOf("Rameur", "Rowing")), Triple("rope", 0, listOf("Corde à sauter", "Jump rope")))
    /* ---------- Entraînement : routines (celle du jour en premier) et cardio ---------- */
    private fun homeTrain() {
        add(tv(pname("e"), 17f, pcol("e"), true), 0f)
        val ob = WS.outboxCount()
        if (ob > 0) add(tv(WS.t("$ob séance(s) en attente d’envoi", "$ob workout(s) waiting to sync"), 11f, ACC), 4f)
        val rts = WS.routines()
        if (rts == null || rts.length() == 0) add(tv(WS.t("Ouvre Runelift sur ton téléphone pour voir tes routines.", "Open Runelift on your phone to see your routines."), 11f, MUTED), 8f)
        else {
            section(WS.t("Musculation", "Strength"), "e", 8f)
            val all = (0 until rts.length()).mapNotNull { rts.optJSONObject(it) }.sortedByDescending { it.optInt("td", 0) }
            for (r in all) add(routineBox(r), 6f)
        }
        section(WS.t("Cardio", "Cardio"), "e")
        for (k in CL_KINDS) add(pill(WS.t(k.third[0], k.third[1]), CARD, Color.WHITE, 13f, 8f) { v ->
            v.performHapticFeedback(HapticFeedbackConstants.CONFIRM)
            WS.send(this, JSONObject().put("a", "clstart").put("k", k.first).put("gps", k.second).put("t", WS.phoneNow()))
            (v as TextView).text = WS.t("Démarrage…", "Starting…")
        }, 6f)
    }

    private fun routineDetail(id: String) {
        if (id == "#breath") { breathView(); return }
        val rts = WS.routines() ?: run { detail = null; idle(); return }
        var r: JSONObject? = null
        for (i in 0 until rts.length()) if (rts.optJSONObject(i)?.optString("id") == id) r = rts.optJSONObject(i)
        if (r == null) { detail = null; idle(); return }
        add(tv(r.optString("n"), 15f, Color.WHITE, true), 0f)
        add(pill(WS.t("Commencer", "Start"), ACC, ON_ACC, 15f) { v -> WS.start(this, id); (v as TextView).text = WS.t("Démarrage…", "Starting…") }, 8f)
        val ex = r.optJSONArray("ex")
        add(tv(WS.t("${ex?.length() ?: 0} exercices", "${ex?.length() ?: 0} exercises"), 13f, Color.WHITE, true), 10f)
        for (i in 0 until (ex?.length() ?: 0)) {
            val e = ex!!.optJSONObject(i) ?: continue
            val n = e.optInt("s", 0)
            add(withImg(e.optString("i"), e.optString("n"), tv(e.optString("n") + (if (n > 0) "\n" + WS.t("$n séries", "$n sets") else "") + (e.optString("ss").takeIf { it.isNotEmpty() }?.let { " · Superset $it" } ?: ""), 12f, Color.WHITE).apply { gravity = Gravity.START }), 7f)
        }
        add(pill(WS.t("‹ Retour", "‹ Back"), CARD, Color.WHITE, 13f, 7f) { detail = null; paint() }, 12f, false)
    }

    /* ---------- Page 0 : vue d'ensemble ---------- */
    private fun overview() {
        add(marquee(WS.st?.optString("n") ?: "", 14f, Color.WHITE), 4f)
        tvClock = tv(clock(WS.elapsedMs()), 24f, Color.WHITE, true).also { add(it, 2f) }
        tvHr = tv(hrLine(), 13f, HEART, true).also { add(it, 0f) }
        if (WS.isLocal()) add(tv(WS.t("Montre seule · envoyée au téléphone à la fin", "Watch only · sent to the phone at the end"), 10f, MUTED), 2f)
        val cur = WS.cur()?.first
        for (e in 0 until WS.nEx()) {
            val x = WS.ex(e) ?: continue
            val n = WS.nSets(e); val d = (0 until n).count { WS.isDone(e, it) }
            val box = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL; gravity = Gravity.START
                background = bg(CARD, 22f, if (e == cur) ACC else 0)
                setPadding(dp(8f), dp(7f), dp(12f), dp(7f))
                isClickable = true
                setOnClickListener { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); WS.exSel = e; WS.selE = -1; field = 0; page = 1; scroll.scrollTo(0, 0); paint() }
            }
            val txt = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL
                addView(tv(x.optString("n"), 13f, Color.WHITE, true).apply { gravity = Gravity.START; maxLines = 2 })
                addView(tv(WS.t("$d/$n séries", "$d/$n sets") + (WS.ssOf(e).takeIf { it.isNotEmpty() }?.let { " · Superset $it" } ?: ""), 11f, if (d == n && n > 0) ACC else MUTED).apply { gravity = Gravity.START }) }
            box.addView(withImg(x.optString("i"), x.optString("n"), txt))
            add(box, 7f)
        }
        add(pill(if (armed("fin")) WS.t("Confirmer : terminer", "Confirm: finish") else WS.t("Terminer l'entraînement", "Finish workout"), ACC, ON_ACC, 13f, 9f) { confirmOr("fin") { WS.finish(this) } }, 12f)
        add(danger(WS.t("Abandonner", "Discard"), 13f, 9f) { askAb = true; top() }, 6f)
    }

    /* ---------- Page 1 : série en cours ---------- */
    private fun rest(c: Pair<Int, Int>?) {
        val remaining = WS.restEnd - System.currentTimeMillis()
        tvBig = tp(clock(remaining + 999), 0.19f, Color.WHITE, true).also { col.addView(it, lp(-2, -2, 0.01f)) }
        if (WS.phoneMode() && WS.bigTap()) tvBig?.apply { isClickable = true; contentDescription = WS.t("Grand chrono sur le téléphone", "Big timer on phone")
            setOnClickListener { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); WS.bigTimer(this@WatchActivity) } }
        tvHr = tp(hrLine(), 0.05f, HEART, true).also { col.addView(it, lp(-2, -2, 0.01f)) }
        val next = if (c != null) WS.t("Ensuite : ", "Next: ") + (if (WS.half(c.first, c.second)) WS.t("côté 2 · ", "side 2 · ") else "") + (WS.ex(c.first)?.optString("n") ?: "") + (WS.set(c.first, c.second)?.optString("p", "")?.takeIf { it.isNotEmpty() }?.let { WS.t(" · dernière fois : ", " · last time: ") + it } ?: "") else WS.t("Dernière série faite", "Last set done")
        col.addView(tp(next + if (c != null) "  ›" else "", 0.048f, Color.WHITE, true).apply {
            maxLines = 2
            ellipsize = TextUtils.TruncateAt.END
            if (c != null) {
                /* Le repos continue : on peut déjà régler la série suivante. */
                contentDescription = WS.t("Préparer la série suivante", "Prepare the next set")
                background = bg(BG, 16f, CARD); setPadding(dp(8f), dp(5f), dp(8f), dp(5f))
                isClickable = true
                setOnClickListener { v -> v.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK); peek = true; field = 0; paint() }
            }
        }, lp((W * 0.74f).toInt(), -2, 0.02f))
        val bh = (W * 0.15f).toInt()
        col.addView(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER
            addView(tp("+15 s", 0.055f, Color.WHITE, true).apply { background = bg(CARD, 40f); gravity = Gravity.CENTER; isClickable = true
                setOnClickListener { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); WS.restAdd(this@WatchActivity) } }, LinearLayout.LayoutParams((W * 0.27f).toInt(), bh).apply { rightMargin = (W * 0.025f).toInt() })
            addView(tp(WS.t("Passer", "Skip"), 0.055f, ON_ACC, true).apply { background = bg(ACC, 40f); gravity = Gravity.CENTER; isClickable = true
                setOnClickListener { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); WS.restSkip(this@WatchActivity) } }, LinearLayout.LayoutParams((W * 0.30f).toInt(), bh).apply { leftMargin = (W * 0.025f).toInt() })
        }, lp(-2, -2, 0.04f))
        /* « Chrono sur le téléphone » est dans Options : ici il sortait de l'écran rond. */
    }

    /* ---------- Séance du téléphone hors musculation : étirements, minuteur d'intervalles, méditation, chronomètre ----------
       Le téléphone mène ; la montre montre l'étape et le temps (compté ici, à partir de l'heure de fin reçue), vibre à chaque changement, et envoie Pause et Suivant. */
    private var rbKey = ""
    private var rbStop = false   // écran « Arrêter » ouvert (Terminer / Abandonner)
    private fun rbClock(rb: JSONObject): String {
        val x = rb.optString("x", ""); if (x.isNotEmpty()) return x
        val now = System.currentTimeMillis()
        if (rb.has("l")) return clock(rb.optLong("l") * 1000L)
        val e = WS.ptime(rb.optLong("e", 0L)); if (e > 0L) return clock((e - now).coerceAtLeast(0L) + 999)
        val t0 = WS.ptime(rb.optLong("t0", 0L)); return if (t0 > 0L) clock((now - t0).coerceAtLeast(0L)) else ""
    }
    private fun rbTick() { val rb = WS.rb() ?: return; tvBig?.let { set(it, rbClock(rb)) } }
    private fun rbView(rb: JSONObject) {
        val sw = resources.displayMetrics.widthPixels; val shh = resources.displayMetrics.heightPixels
        col.gravity = Gravity.CENTER; col.setPadding((sw * 0.07).toInt(), (shh * 0.05).toInt(), (sw * 0.07).toInt(), (shh * 0.05).toInt()); scroll.locked = true
        val k = rb.optString("k"); val paused = rb.optInt("p", 0) == 1
        val key = k + "|" + rb.optString("n") + "|" + rb.optString("s")
        /* La vibration de nouvelle étape est donnée par WS.rbChanged : elle marche aussi quand cet écran n'est pas affiché. */
        rbKey = key
        val title = when (k) { "st" -> WS.t("Étirements", "Stretching"); "tm" -> WS.t("Minuteur", "Timer"); "md" -> WS.t("Méditation", "Meditation"); else -> WS.t("Chronomètre", "Stopwatch") }
        col.addView(tp(title + (if (paused) WS.t(" · en pause", " · paused") else ""), 0.05f, MUTED, true), lp(-2, -2, 0f))
        if (rbStop) {
            col.setPadding((sw * 0.12).toInt(), (shh * 0.12).toInt(), (sw * 0.12).toInt(), (shh * 0.12).toInt())
            /* 12.273.0 : arrêter depuis la montre. Étirements et méditation : terminer (enregistrée) ou abandonner ; minuteur : arrêter ; chrono : remettre à zéro. */
            if (k == "st" || k == "md") add(pill(WS.t("Terminer et enregistrer", "Finish and save"), ACC, ON_ACC, 13f, 8f) { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); rbStop = false; WS.rbCmd(this, "end") }, 8f)
            add(danger(if (k == "ch") WS.t("Remettre à zéro", "Reset") else if (k == "tm") WS.t("Arrêter le minuteur", "Stop the timer") else WS.t("Abandonner", "Discard"), 13f, 8f) { rbStop = false; WS.rbCmd(this, "quit") }, 6f)
            add(pill(WS.t("‹ Continuer", "‹ Keep going"), CARD, Color.WHITE, 13f, 7f) { rbStop = false; paint() }, 6f, false)
            return
        }
        tvBig = tp(rbClock(rb), 0.19f, Color.WHITE, true).also { col.addView(it, lp(-2, -2, 0.01f)) }
        val n = rb.optString("n"); val s = rb.optString("s")
        if (k != "ch" && n.isNotEmpty()) col.addView(tp(n, 0.058f, Color.WHITE, true).apply { maxLines = 2; ellipsize = TextUtils.TruncateAt.END }, lp((W * 0.74f).toInt(), -2, 0.015f))
        if (s.isNotEmpty()) col.addView(tp(s, 0.048f, MUTED, true), lp(-2, -2, 0.01f))
        val bh = (W * 0.15f).toInt()
        val reps = rb.optString("x", "").isNotEmpty()
        col.addView(LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER
            val main = if (reps) WS.t("Fait", "Done") else if (paused) WS.t("Reprendre", "Resume") else WS.t("Pause", "Pause")
            addView(tp(main, 0.055f, ON_ACC, true).apply { background = bg(ACC, 40f); gravity = Gravity.CENTER; isClickable = true
                setOnClickListener { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); WS.rbCmd(this@WatchActivity, "pause") } }, LinearLayout.LayoutParams((W * 0.34f).toInt(), bh).apply { rightMargin = (W * 0.025f).toInt() })
            if (rb.optInt("nx", 0) == 1) addView(tp(if (k == "ch") WS.t("Tour", "Lap") else WS.t("Suivant", "Next"), 0.055f, Color.WHITE, true).apply { background = bg(CARD, 40f); gravity = Gravity.CENTER; isClickable = true
                setOnClickListener { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); WS.rbCmd(this@WatchActivity, "next") } }, LinearLayout.LayoutParams((W * 0.30f).toInt(), bh).apply { leftMargin = (W * 0.025f).toInt() })
        }, lp(-2, -2, 0.04f))
        col.addView(pill(WS.t("Arrêter", "Stop"), CARD, MUTED, 12f, 6f) { rbStop = true; paint() }, lp(-2, -2, 0.025f))
    }

    private fun allDone() {
        add(tv(WS.t("Tout est fait !", "All done!"), 17f, ACC, true), 10f)
        tvHr = tv(hrLine(), 12f, HEART, true).also { add(it, 2f) }
        add(pill(if (armed("fin")) WS.t("Confirmer", "Confirm") else WS.t("Terminer l'entraînement", "Finish workout"), ACC, ON_ACC, 13f) { confirmOr("fin") { WS.finish(this) } }, 12f)
    }

    /* Tailles calculées sur la largeur de l'écran : tout tient dans le rond, quelle que soit la taille du texte de la montre. */
    private val W get() = resources.displayMetrics.widthPixels.toFloat()
    private fun tp(text: String, frac: Float, color: Int, bold: Boolean = false) = tv(text, 10f, color, bold).apply { setTextSize(TypedValue.COMPLEX_UNIT_PX, W * frac); includeFontPadding = false }
    private fun lp(w: Int, h: Int, top: Float = 0f) = LinearLayout.LayoutParams(w, h).apply { topMargin = (W * top).toInt(); gravity = Gravity.CENTER_HORIZONTAL }

    private fun setView(e: Int, s: Int) {
        val exercise = WS.ex(e) ?: return
        val set = WS.set(e, s) ?: return
        val name = exercise.optString("n")
        col.addView(tp(name, 0.062f, Color.WHITE, true).apply {
            maxLines = 2
            ellipsize = TextUtils.TruncateAt.END
            contentDescription = name
        }, lp((W * 0.76f).toInt(), -2, 0.012f))

        val kind = if (set.optString("t") == "W") WS.t("Échauffement", "Warm-up") else WS.t("Série", "Set")
        val (doneCount, total) = WS.doneCount()
        val ssK = WS.ssOf(e)
        val uni = WS.uni(e); val side2 = uni && WS.half(e, s)
        hrPrefix = (if (ssK.isNotEmpty()) "Superset $ssK · " else "") + "$kind ${s + 1}/${WS.nSets(e)} · " +
            (if (uni) WS.t(if (side2) "côté 2/2" else "côté 1/2", if (side2) "side 2/2" else "side 1/2") + " · " else if (ssK.isEmpty()) "$doneCount/$total · " else "")
        if (peek) {
            /* Série préparée pendant le repos : le temps restant reste visible, un toucher revient au repos. */
            tvBig = tp(clock(WS.restEnd - System.currentTimeMillis() + 999), 0.05f, ACC, true).apply {
                contentDescription = WS.t("Retour au repos", "Back to rest")
                isClickable = true
                setOnClickListener { peek = false; paint() }
            }.also { col.addView(it, lp(-2, -2, 0.008f)) }
        } else tvHr = tp(hrPrefix + hrLine(), 0.041f, MUTED).also {
            col.addView(it, lp((W * 0.81f).toInt(), -2, 0.01f))
        }

        if (exercise.optInt("c", 0) == 1) {
            col.addView(tp(WS.t("Suis cet exercice sur le téléphone.", "Track this exercise on your phone."), 0.05f, MUTED), lp((W * 0.66f).toInt(), -2, 0.025f))
            col.addView(pill(WS.t("Série suivante", "Next set"), ACC, ON_ACC, 14f) { move(1) }, lp(-2, -2, 0.04f))
            return
        }

        val unit = WS.st?.optString("u", "lb") ?: "lb"
        val weightLabel = WS.t("Charge", "Weight")
        val repsLabel = WS.t("Reps", "Reps")
        fun metric(f: Int): View {
            val selected = f == field
            val label = if (f == 0) weightLabel else repsLabel
            val view = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER
                background = bg(CARD, 18f, if (selected) ACC else 0)
                alpha = if (selected) 1f else 0.72f
                isClickable = true
                isSelected = selected
                setOnClickListener {
                    field = f
                    performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
                    paint()
                }
            }
            val value = tp("", 0.105f, Color.WHITE, true).apply { isSingleLine = true }
            fun refresh() {
                val shown = if (f == 1) WS.num(WS.r(e, s)) else if (WS.hasW(e, s)) WS.num(WS.w(e, s)) else WS.t("PDC", "BW")
                value.text = shown
                view.contentDescription = if (f == 0 && WS.hasW(e, s)) "$label $shown $unit" else "$label $shown"
            }
            view.addView(tp(if (f == 0) "$label · $unit" else label, 0.043f, if (selected) ACC else MUTED, true))
            view.addView(value)
            refresh()

            val stepPx = dp(20f).coerceAtLeast(1)
            var lastY = 0f
            var downX = 0f
            var moved = false
            view.setOnTouchListener { v, event ->
                when (event.actionMasked) {
                    MotionEvent.ACTION_DOWN -> {
                        lastY = event.y
                        downX = event.x
                        moved = false
                    }
                    MotionEvent.ACTION_MOVE -> {
                        val delta = lastY - event.y
                        if (abs(delta) >= stepPx && (moved || abs(delta) > abs(event.x - downX) * 1.4f)) {
                            moved = true
                            dragging = true
                            v.parent.requestDisallowInterceptTouchEvent(true)
                            val steps = (delta / stepPx).toInt()
                            lastY -= steps * stepPx
                            WS.adjust(e, s, f, steps.toDouble(), quiet = true)
                            refresh()
                            v.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
                        }
                    }
                    MotionEvent.ACTION_CANCEL, MotionEvent.ACTION_UP -> {
                        v.parent.requestDisallowInterceptTouchEvent(false)
                        dragging = false
                        if (moved) { field = f; paint() }
                        else if (event.actionMasked == MotionEvent.ACTION_UP) v.performClick()
                    }
                }
                true
            }
            return view
        }
        col.addView(LinearLayout(this).apply {
            gravity = Gravity.CENTER
            for (f in 0..1) addView(metric(f), LinearLayout.LayoutParams((W * 0.35f).toInt(), (W * 0.20f).toInt()).apply {
                marginStart = (W * 0.012f).toInt()
                marginEnd = (W * 0.012f).toInt()
            })
        }, lp(-2, -2, 0.02f))

        /* Plus de boutons − et + : on glisse le doigt sur un chiffre (ou on tourne la lunette) pour le changer. */
        val prev = set.optString("p").takeIf { it.isNotEmpty() }
        if (prev != null) col.addView(tp(WS.t("Précédent · ", "Previous · ") + prev, 0.045f, Color.WHITE).apply {
            isSingleLine = true; ellipsize = TextUtils.TruncateAt.END
            /* Un toucher : la série reprend la charge et les répétitions de la dernière fois. */
            contentDescription = WS.t("Copier la dernière fois", "Copy last time")
            background = bg(BG, 40f, CARD)
            isClickable = true
            setOnClickListener { v -> if (WS.copyPrev(e, s)) v.performHapticFeedback(HapticFeedbackConstants.CONFIRM) }
        }, lp((W * 0.60f).toInt(), (W * 0.10f).toInt(), 0.016f))

        col.addView(LinearLayout(this).apply {
            gravity = Gravity.CENTER
            /* Tout en bas d'un écran rond il reste peu de largeur : rangée courte, et l'anneau doit rester libre. */
            val side = (W * 0.12f).toInt()
            val height = (W * 0.125f).toInt()
            addView(action("‹", WS.t("Série précédente", "Previous set"), CARD, Color.WHITE, 0.090f) { move(-1) },
                LinearLayout.LayoutParams(side, height).apply { marginEnd = (W * 0.013f).toInt() })
            val doneLabel = WS.t("Valider", "Log set")
            /* Un côté à la fois : le bouton dit quel côté on valide. */
            val doneText = if (uni) WS.t(if (side2) "Côté 2" else "Côté 1", if (side2) "Side 2" else "Side 1") else doneLabel
            addView(action(doneText, doneLabel, ACC, ON_ACC, 0.056f) { field = 0; peek = false; WS.buzz(this@WatchActivity, longArrayOf(0, 45)); WS.done(this@WatchActivity, e, s) },
                LinearLayout.LayoutParams((W * 0.29f).toInt(), height))
            addView(action("›", WS.t("Série suivante", "Next set"), CARD, Color.WHITE, 0.090f) { move(1) },
                LinearLayout.LayoutParams(side, height).apply { marginStart = (W * 0.013f).toInt() })
        }, lp(-2, -2, 0.016f))
    }

    /* ---------- Abandonner : demande de confirmation ---------- */
    private fun abandonView() {
        add(tv(WS.t("Abandonner la séance ?", "Discard the workout?"), 16f, Color.WHITE, true), 0f)
        add(tv(WS.t("Elle ne sera pas enregistrée.", "It won't be saved."), 12f, MUTED), 4f)
        add(danger(WS.t("Oui, abandonner", "Yes, discard"), 14f, 10f) { askAb = false; page = 1; WS.cmd(this, "cancel") }, 12f)
        add(pill(WS.t("Non, continuer", "No, keep going"), CARD, Color.WHITE, 14f, 10f) { askAb = false; paint() }, 8f)
    }

    /* ---------- Remplacer un exercice : similaires d'abord, puis les autres ---------- */
    private fun swapView(e: Int) {
        val x = WS.ex(e) ?: run { swapFor = -1; paint(); return }
        val cur = x.optString("n")
        add(tv(WS.t("Remplacer", "Replace"), 12f, MUTED), 0f)
        add(marquee(cur, 14f, Color.WHITE), 2f)
        val seen = HashSet<String>(); seen.add(cur.lowercase())
        fun item(n: String, l: String?, i: String) {
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
                background = bg(CARD, 22f); setPadding(dp(6f), dp(5f), dp(12f), dp(5f)); isClickable = true
                setOnClickListener { v -> v.performHapticFeedback(HapticFeedbackConstants.CONFIRM); WS.swap(this@WatchActivity, e, n, l, i); swapFor = -1; page = 1; WS.exSel = e; WS.selE = -1; paint() }
            }
            row.addView(withImg(i, n, tv(n, 12f, Color.WHITE, true).apply { gravity = Gravity.START; maxLines = 2 }, 36f), LinearLayout.LayoutParams(-1, -2))
            add(row, 6f)
        }
        val alt = WS.altOf(e)
        if (alt != null && alt.length() > 0) {
            add(tv(WS.t("Similaires", "Similar"), 12f, ACC, true), 10f)
            for (k in 0 until alt.length()) { val a = alt.optJSONObject(k) ?: continue; val n = a.optString("n"); if (n.isEmpty() || !seen.add(n.lowercase())) continue; item(n, a.optString("l"), a.optString("i")) }
        }
        val mine = WS.mineList().filter { seen.add(it.first.lowercase()) }
        if (mine.isNotEmpty()) {
            add(tv(WS.t("Mes exercices", "My exercises"), 12f, ACC, true), 10f)
            mine.forEach { item(it.first, null, it.second) }
        }
        if ((alt == null || alt.length() == 0) && mine.isEmpty()) add(tv(WS.t("Ouvre Runelift sur le téléphone une fois pour recevoir ta liste d'exercices.", "Open Runelift on the phone once to get your exercise list."), 12f, MUTED), 8f)
        add(pill(WS.t("Annuler", "Cancel"), CARD, MUTED, 13f, 8f) { swapFor = -1; paint() }, 12f, false)
    }

    /* ---------- Page 2 : options ---------- */
    private fun options(c: Pair<Int, Int>?) {
        if (c != null) {
            val (e, s) = c
            add(tv(WS.t("Série", "Set"), 13f, MUTED, true), 4f)
            add(pill(WS.t("Ajouter une série", "Add a set"), CARD, Color.WHITE, 13f, 9f) { WS.cmd(this, "add-set", e) }, 6f)
            val t = WS.set(e, s)?.optString("t") ?: ""
            val types = listOf("" to WS.t("Normale", "Normal"), "W" to WS.t("Échauffement", "Warm-up"), "D" to "Dropset", "F" to WS.t("Échec", "Failure"))
            val i = types.indexOfFirst { it.first == t }.coerceAtLeast(0)
            add(pill(WS.t("Type : ", "Type: ") + types[i].second, CARD, Color.WHITE, 13f, 9f) { WS.cmd(this, "type", e, s, types[(i + 1) % types.size].first) }, 6f)
            if (WS.nSets(e) > 1) add(danger(if (armed("del")) WS.t("Confirmer", "Confirm") else WS.t("Supprimer la série", "Delete set"), 13f, 9f) { confirmOr("del") { WS.cmd(this, "del-set", e, s) } }, 6f)
            add(tv(WS.t("Exercice", "Exercise"), 13f, MUTED, true), 12f)
            add(pill(WS.t("Remplacer l'exercice", "Replace exercise"), CARD, Color.WHITE, 13f, 9f) { swapFor = e; scroll.scrollTo(0, 0); paint() }, 6f)
            add(pill(WS.t("Exercice suivant", "Next exercise"), CARD, Color.WHITE, 13f, 9f) { move(1); page = 1; paint() }, 6f)
        }
        add(pill(if (armed("fin")) WS.t("Confirmer : terminer", "Confirm: finish") else WS.t("Terminer l'entraînement", "Finish workout"), ACC, ON_ACC, 13f, 10f) { confirmOr("fin") { WS.finish(this) } }, 14f)
        if (WS.phoneMode()) add(pill(WS.t("Chrono sur le téléphone : ", "Timer on phone: ") + if (WS.bigTap()) WS.t("oui", "yes") else WS.t("non", "no"), CARD, Color.WHITE, 13f, 9f) { WS.bigTapTog() }, 14f)
        add(pill(WS.t("Écran allumé : ", "Screen on: ") + if (WS.awake()) WS.t("oui", "yes") else WS.t("non", "no"), CARD, Color.WHITE, 13f, 9f) { WS.awakeTog() }, 14f)
        /* Wear OS 5 et plus : c'est le joueur qui permet les réveils exacts (écran « Alarmes et rappels » de la montre). Sans eux, la vibration peut tarder quand Runelift est fermée. */
        if (WS.exactAsk(this)) add(pill(WS.t("Vibrer à la seconde : autoriser", "Vibrate on the second: allow"), CARD, Color.WHITE, 13f, 9f) { WS.exactOpen(this) }, 14f)
        add(danger(WS.t("Abandonner", "Discard"), 13f, 9f) { askAb = true; top() }, 6f)
    }
}
