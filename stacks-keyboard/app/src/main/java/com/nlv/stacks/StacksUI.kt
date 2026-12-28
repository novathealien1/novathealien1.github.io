// STACKS Keyboard — Copyright (c) 2026 Christopher Leigh Mann / NOVA INC
package com.nlv.stacks

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.inputmethod.InputMethodManager
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView

/** Setup screen: turn the keyboard on, switch to it, and try it. */
class StacksUI : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val neon = 0xFFE8FF3A.toInt(); val navy = 0xFF0B1230.toInt()
        val pad = (20 * resources.displayMetrics.density).toInt()
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(navy); setPadding(pad, pad * 2, pad, pad) }
        fun label(t: String, size: Float) = TextView(this).apply { text = t; textSize = size; setTextColor(neon); gravity = Gravity.CENTER_HORIZONTAL; setPadding(0, 0, 0, pad / 2) }
        root.addView(label("👽 STACKS Keyboard", 28f))
        root.addView(label("We come in peace. We ship in bricks.", 14f))
        root.addView(label("Test build 0.1.1 · works offline · no internet permission", 12f))
        root.addView(Button(this).apply { text = "1. Turn on STACKS Keyboard"; setOnClickListener { startActivity(Intent(Settings.ACTION_INPUT_METHOD_SETTINGS)) } })
        root.addView(Button(this).apply { text = "2. Switch to STACKS Keyboard"; setOnClickListener { (getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager).showInputMethodPicker() } })
        root.addView(EditText(this).apply { hint = "3. Tap here and try typing"; setTextColor(neon); setHintTextColor(0xFF2DE2C4.toInt()) })
        root.addView(label("Tap 👽 on the keyboard for incognito mode. Password fields are always incognito.", 12f))
        root.addView(label("© 2026 Christopher Leigh Mann / NOVA INC", 11f))
        setContentView(root)
    }
}
