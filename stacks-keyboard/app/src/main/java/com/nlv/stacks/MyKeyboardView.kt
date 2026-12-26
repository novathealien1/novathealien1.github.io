// STACKS Keyboard — Copyright (c) 2026 Christopher Leigh Mann / NOVA INC
package com.nlv.stacks

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.util.AttributeSet
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.view.accessibility.AccessibilityEvent
import kotlin.math.min

/** Draws the neon alien keyboard and reports key presses. No text is stored here. */
class MyKeyboardView @JvmOverloads constructor(ctx: Context, attrs: AttributeSet? = null) : View(ctx, attrs) {

    interface Listener { fun onKey(code: String) }
    var listener: Listener? = null

    private val letters = listOf("qwertyuiop", "asdfghjkl", "⇧zxcvbnm⌫", "?123|👽|space|.|⏎")
    private val symbols = listOf("1234567890", "@#\$_&-+()/", "=*\"':;!?⌫", "ABC|,|space|.|⏎")
    var shift = false; set(v) { field = v; invalidate() }
    var symbolMode = false; set(v) { field = v; if (width > 0) layoutKeys() }
    var incognito = false; set(v) { field = v; invalidate() }

    private data class Key(val code: String, val rect: RectF)
    private val keys = mutableListOf<Key>()
    private var pressed: Key? = null

    private val navy = 0xFF0B1230.toInt()
    private val keyFill = 0xFF16204A.toInt()
    private val neon = 0xFFE8FF3A.toInt()
    private val teal = 0xFF2DE2C4.toInt()
    private val bg = Paint().apply { color = navy }
    private val keyPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val border = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 2f }
    private val text = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER; isFakeBoldText = true }

    private fun rows() = if (symbolMode) symbols else letters
    private fun split(row: String) = if (row.contains("|")) row.split("|") else row.codePoints().toArray().map { String(Character.toChars(it)) }

    override fun onMeasure(w: Int, h: Int) {
        val width = MeasureSpec.getSize(w)
        val dm = resources.displayMetrics
        val keyH = (if (dm.widthPixels > dm.heightPixels) 44 else 54) * dm.density
        setMeasuredDimension(width, (keyH * 4 + 16 * dm.density).toInt())
    }

    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) = layoutKeys()

    private fun layoutKeys() {
        keys.clear()
        val pad = 4 * resources.displayMetrics.density
        val rowH = (height - pad * 2) / 4f
        rows().forEachIndexed { r, row ->
            val items = split(row)
            val weights = items.map { if (it == "space") 4f else if (it.length > 1 && it != "👽") 1.5f else 1f }
            val unit = (width - pad * 2) / weights.sum()
            var x = pad
            items.forEachIndexed { i, code ->
                val kw = unit * weights[i]
                keys += Key(code, RectF(x + 3, pad + r * rowH + 3, x + kw - 3, pad + (r + 1) * rowH - 3))
                x += kw
            }
        }
        invalidate()
    }

    override fun onDraw(c: Canvas) {
        if (keys.isEmpty()) layoutKeys()
        c.drawRect(0f, 0f, width.toFloat(), height.toFloat(), bg)
        val radius = 10 * resources.displayMetrics.density
        for (k in keys) {
            keyPaint.color = if (k == pressed) teal else keyFill
            border.color = if (k.code == "👽" && incognito) neon else teal
            c.drawRoundRect(k.rect, radius, radius, keyPaint)
            c.drawRoundRect(k.rect, radius, radius, border)
            val label = when {
                k.code == "space" -> if (incognito) "INCOGNITO" else "STACKS"
                k.code.length == 1 && shift -> k.code.uppercase()
                else -> k.code
            }
            text.color = if (k == pressed) navy else neon
            text.textSize = min(k.rect.height() * 0.42f, if (label.length > 3) k.rect.height() * 0.3f else 999f)
            c.drawText(label, k.rect.centerX(), k.rect.centerY() - (text.descent() + text.ascent()) / 2, text)
        }
    }

    override fun onTouchEvent(e: MotionEvent): Boolean {
        val hit = keys.firstOrNull { it.rect.contains(e.x, e.y) }
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> { pressed = hit; performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP); invalidate() }
            MotionEvent.ACTION_UP -> {
                val k = pressed; pressed = null; invalidate()
                if (k != null && k == hit) {
                    listener?.onKey(k.code)
                    announceForAccessibility(if (k.code == "space") "space" else k.code)
                    sendAccessibilityEvent(AccessibilityEvent.TYPE_VIEW_CLICKED)
                }
            }
            MotionEvent.ACTION_CANCEL -> { pressed = null; invalidate() }
        }
        return true
    }
}
