package org.json
/* Petit org.json pour jouer les tests de calcul sans Android (jamais mis dans l'appli). */
class JSONException(m: String) : Exception(m)
private class P(val s: String) {
    var i = 0
    fun ws() { while (i < s.length && s[i].isWhitespace()) i++ }
    fun v(): Any? { ws(); return when (s[i]) {
        '{' -> { i++; val o = JSONObject(); ws(); if (s[i] == '}') { i++; return o }; while (true) { ws(); val k = str(); ws(); i++; o.m[k] = v(); ws(); if (s[i++] == '}') break }; o }
        '[' -> { i++; val a = JSONArray(); ws(); if (s[i] == ']') { i++; return a }; while (true) { a.l.add(v()); ws(); if (s[i++] == ']') break }; a }
        '"' -> str(); 't' -> { i += 4; true }; 'f' -> { i += 5; false }; 'n' -> { i += 4; null }
        else -> { val b = i; while (i < s.length && s[i] in "+-.eE0123456789") i++; val t = s.substring(b, i); if (t.any { it in ".eE" }) t.toDouble() else t.toLong().let { if (it in Int.MIN_VALUE..Int.MAX_VALUE) it.toInt() else it } } } }
    fun str(): String { val b = StringBuilder(); i++; while (s[i] != '"') { if (s[i] == '\\') { i++; when (s[i]) { 'n' -> b.append('\n'); 't' -> b.append('\t'); 'r' -> b.append('\r'); 'u' -> { b.append(s.substring(i + 1, i + 5).toInt(16).toChar()); i += 4 }; else -> b.append(s[i]) } } else b.append(s[i]); i++ }; i++; return b.toString() }
}
private fun q(x: Any?): String = when (x) { null -> "null"; is String -> "\"" + x.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n") + "\""; is Double -> if (x == Math.rint(x) && Math.abs(x) < 1e15) x.toLong().toString() else x.toString(); else -> x.toString() }
class JSONObject() {
    val m = LinkedHashMap<String, Any?>()
    constructor(s: String) : this() { val o = try { P(s).v() } catch (e: Exception) { throw JSONException("$e") }; m.putAll((o as? JSONObject ?: throw JSONException("objet")).m) }
    fun has(k: String) = m.containsKey(k); fun keys() = m.keys.toList().iterator(); fun opt(k: String) = m[k]
    fun put(k: String, v: Any?): JSONObject { if (v == null) m.remove(k) else m[k] = v; return this }
    fun remove(k: String) = m.remove(k)
    fun optInt(k: String, d: Int = 0) = (m[k] as? Number)?.toInt() ?: (m[k] as? String)?.toDoubleOrNull()?.toInt() ?: d
    fun optLong(k: String, d: Long = 0L) = (m[k] as? Number)?.toLong() ?: d
    fun optString(k: String, d: String = "") = m[k]?.toString() ?: d
    fun optJSONArray(k: String) = m[k] as? JSONArray; fun optJSONObject(k: String) = m[k] as? JSONObject
    override fun toString() = m.entries.joinToString(",", "{", "}") { q(it.key) + ":" + q(it.value) }
}
class JSONArray() {
    val l = ArrayList<Any?>()
    fun length() = l.size; fun put(v: Any?): JSONArray { l.add(v); return this }; fun remove(i: Int): Any? = l.removeAt(i)
    fun optJSONObject(i: Int) = l.getOrNull(i) as? JSONObject; fun opt(i: Int) = l.getOrNull(i)
    override fun toString() = l.joinToString(",", "[", "]") { q(it) }
}
