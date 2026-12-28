// STACKS Keyboard — Copyright (c) 2026 Christopher Leigh Mann / NOVA INC
package com.nlv.stacks

/** Decides which fields are private (passwords, apps that ask for no learning). Pure Kotlin, unit-tested. */
object IncognitoMode {
    // Same values as android.text.InputType and android.view.inputmethod.EditorInfo
    private const val TYPE_MASK_CLASS = 0x0000000f
    private const val TYPE_MASK_VARIATION = 0x00000ff0
    private const val TYPE_CLASS_TEXT = 0x00000001
    private const val TYPE_CLASS_NUMBER = 0x00000002
    private const val TEXT_PASSWORD = 0x00000080
    private const val TEXT_VISIBLE_PASSWORD = 0x00000090
    private const val TEXT_WEB_PASSWORD = 0x000000e0
    private const val NUMBER_PASSWORD = 0x00000010
    private const val IME_FLAG_NO_PERSONALIZED_LEARNING = 0x01000000

    fun isSensitive(inputType: Int, imeOptions: Int): Boolean {
        val cls = inputType and TYPE_MASK_CLASS
        val variation = inputType and TYPE_MASK_VARIATION
        val password = (cls == TYPE_CLASS_TEXT && variation in setOf(TEXT_PASSWORD, TEXT_VISIBLE_PASSWORD, TEXT_WEB_PASSWORD)) ||
                (cls == TYPE_CLASS_NUMBER && variation == NUMBER_PASSWORD)
        return password || (imeOptions and IME_FLAG_NO_PERSONALIZED_LEARNING) != 0
    }
}
