// STACKS Keyboard — Copyright (c) 2026 Christopher Leigh Mann / NOVA INC
package com.nlv.stacks

import android.inputmethodservice.InputMethodService
import android.view.KeyEvent
import android.view.View
import android.view.inputmethod.EditorInfo

/** STACKS Keyboard input service. Works fully offline; nothing typed is logged, saved or sent. */
class MyInputMethod : InputMethodService(), MyKeyboardView.Listener {

    private var view: MyKeyboardView? = null
    private var editorInfo: EditorInfo? = null

    override fun onCreateInputView(): View {
        val v = layoutInflater.inflate(R.layout.input, null) as MyKeyboardView
        v.listener = this
        view = v
        return v
    }

    override fun onStartInputView(info: EditorInfo?, restarting: Boolean) {
        super.onStartInputView(info, restarting)
        editorInfo = info
        view?.incognito = IncognitoMode.active(info)
        view?.symbolMode = false
        view?.shift = false
    }

    override fun onFinishInput() {
        super.onFinishInput()
        ClipboardVault.clear()
    }

    override fun onKey(code: String) {
        val ic = currentInputConnection ?: return
        val v = view ?: return
        when (code) {
            "⌫" -> {
                val selected = ic.getSelectedText(0)
                if (!selected.isNullOrEmpty()) ic.commitText("", 1)
                else ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_DEL)).also {
                    ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_DEL))
                }
            }
            "⇧" -> v.shift = !v.shift
            "?123" -> v.symbolMode = true
            "ABC" -> v.symbolMode = false
            "space" -> ic.commitText(" ", 1)
            "⏎" -> {
                val action = (editorInfo?.imeOptions ?: 0) and EditorInfo.IME_MASK_ACTION
                if (action != EditorInfo.IME_ACTION_NONE && action != EditorInfo.IME_ACTION_UNSPECIFIED) ic.performEditorAction(action)
                else ic.commitText("\n", 1)
            }
            "👽" -> {
                IncognitoMode.userEnabled = !IncognitoMode.userEnabled
                v.incognito = IncognitoMode.active(editorInfo)
                if (v.incognito) ClipboardVault.clear()
            }
            else -> {
                ic.commitText(if (v.shift) code.uppercase() else code, 1)
                if (v.shift) v.shift = false
            }
        }
    }
}
