// STACKS Keyboard — Copyright (c) 2026 Christopher Leigh Mann / NOVA INC
package com.nlv.stacks

/** Where key presses go. The service writes to Android's InputConnection; tests use a fake. */
interface KeyOutput {
    fun commit(text: String)
    fun deleteBackward()
    fun editorAction(action: Int)
}

/** All key behaviour in plain Kotlin so it can be unit-tested without a phone. Nothing is stored or sent. */
class KeyHandler(private val out: KeyOutput) {
    var shift = false; private set
    var symbolMode = false; private set
    var userIncognito = false; private set
    private var sensitiveField = false
    private var imeOptions = 0

    val incognito get() = userIncognito || sensitiveField

    /** Call when a text field gains focus. */
    fun startField(inputType: Int, imeOptions: Int) {
        this.imeOptions = imeOptions
        sensitiveField = IncognitoMode.isSensitive(inputType, imeOptions)
        shift = false
        symbolMode = false
        if (incognito) ClipboardVault.clear()
    }

    fun press(code: String) {
        when (code) {
            SHIFT -> shift = !shift
            DELETE -> out.deleteBackward()
            SYMBOLS -> symbolMode = true
            LETTERS -> symbolMode = false
            SPACE -> out.commit(" ")
            ENTER -> {
                val action = imeOptions and IME_MASK_ACTION
                val noEnterAction = (imeOptions and IME_FLAG_NO_ENTER_ACTION) != 0
                if (!noEnterAction && action != IME_ACTION_UNSPECIFIED && action != IME_ACTION_NONE) out.editorAction(action)
                else out.commit("\n")
            }
            INCOGNITO -> {
                userIncognito = !userIncognito
                if (incognito) ClipboardVault.clear()
            }
            else -> {
                out.commit(if (shift) code.uppercase() else code)
                shift = false
            }
        }
    }

    companion object {
        const val SHIFT = "⇧"; const val DELETE = "⌫"; const val SYMBOLS = "?123"; const val LETTERS = "ABC"
        const val SPACE = "space"; const val ENTER = "⏎"; const val INCOGNITO = "👽"
        // Same values as android.view.inputmethod.EditorInfo
        const val IME_MASK_ACTION = 0x000000ff
        const val IME_ACTION_UNSPECIFIED = 0
        const val IME_ACTION_NONE = 1
        const val IME_FLAG_NO_ENTER_ACTION = 0x40000000
    }
}
