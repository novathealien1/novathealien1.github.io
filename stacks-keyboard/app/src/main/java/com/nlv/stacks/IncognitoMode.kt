// STACKS Keyboard — Copyright (c) 2026 Christopher Leigh Mann / NOVA INC
package com.nlv.stacks

import android.text.InputType
import android.view.inputmethod.EditorInfo

/** Decides when the keyboard must not remember anything (passwords, private fields, user toggle). */
object IncognitoMode {
    var userEnabled = false

    fun isSensitive(info: EditorInfo?): Boolean {
        if (info == null) return false
        val cls = info.inputType and InputType.TYPE_MASK_CLASS
        val variation = info.inputType and InputType.TYPE_MASK_VARIATION
        val password = (cls == InputType.TYPE_CLASS_TEXT && (variation == InputType.TYPE_TEXT_VARIATION_PASSWORD ||
                variation == InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD ||
                variation == InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD)) ||
                (cls == InputType.TYPE_CLASS_NUMBER && variation == InputType.TYPE_NUMBER_VARIATION_PASSWORD)
        val noLearning = (info.imeOptions and EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING) != 0
        return password || noLearning
    }

    fun active(info: EditorInfo?) = userEnabled || isSensitive(info)
}
