// STACKS Keyboard — Copyright (c) 2026 Christopher Leigh Mann / NOVA INC
package com.nlv.stacks

import android.inputmethodservice.InputMethodService
import android.view.KeyEvent
import android.view.View
import android.view.inputmethod.EditorInfo

/** STACKS Keyboard input service. Works fully offline; nothing typed is logged, saved or sent. */
class MyInputMethod : InputMethodService(), MyKeyboardView.Listener, KeyOutput {

    private var view: MyKeyboardView? = null
    private val keys = KeyHandler(this)

    override fun onCreateInputView(): View {
        val v = layoutInflater.inflate(R.layout.input, null) as MyKeyboardView
        v.listener = this
        view = v
        sync()
        return v
    }

    override fun onStartInputView(info: EditorInfo?, restarting: Boolean) {
        super.onStartInputView(info, restarting)
        keys.startField(info?.inputType ?: 0, info?.imeOptions ?: 0)
        sync()
    }

    override fun onFinishInput() {
        super.onFinishInput()
        ClipboardVault.clear()
    }

    override fun onKey(code: String) {
        keys.press(code)
        sync()
    }

    private fun sync() {
        view?.let { it.shift = keys.shift; it.symbolMode = keys.symbolMode; it.incognito = keys.incognito }
    }

    override fun commit(text: String) { currentInputConnection?.commitText(text, 1) }

    override fun deleteBackward() {
        val ic = currentInputConnection ?: return
        if (!ic.getSelectedText(0).isNullOrEmpty()) ic.commitText("", 1)
        else {
            ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_DEL))
            ic.sendKeyEvent(KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_DEL))
        }
    }

    override fun editorAction(action: Int) { currentInputConnection?.performEditorAction(action) }
}
