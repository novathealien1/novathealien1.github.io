// STACKS Keyboard — Copyright (c) 2026 Christopher Leigh Mann / NOVA INC
package com.nlv.stacks

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

class FakeOutput : KeyOutput {
    val text = StringBuilder()
    val actions = mutableListOf<Int>()
    var deletes = 0
    override fun commit(text: String) { this.text.append(text) }
    override fun deleteBackward() { deletes++; if (text.isNotEmpty()) text.setLength(text.length - 1) }
    override fun editorAction(action: Int) { actions += action }
}

class KeyHandlerTest {
    private lateinit var out: FakeOutput
    private lateinit var keys: KeyHandler
    private val TEXT = 0x1; private val PASSWORD = 0x1 or 0x80; private val NUMBER_PASSWORD = 0x2 or 0x10
    private val ACTION_SEND = 4; private val ACTION_SEARCH = 3; private val ACTION_DONE = 6

    @Before fun setUp() { out = FakeOutput(); keys = KeyHandler(out); ClipboardVault.clear(); keys.startField(TEXT, 0) }

    private fun type(vararg codes: String) = codes.forEach { keys.press(it) }

    // SHIFT
    @Test fun shiftCapitalisesOneLetterThenTurnsOff() {
        type("⇧", "h", "i"); assertEquals("Hi", out.text.toString()); assertFalse(keys.shift)
    }
    @Test fun shiftTwiceCancels() { type("⇧", "⇧", "a"); assertEquals("a", out.text.toString()) }
    @Test fun shiftResetsWhenNewFieldStarts() { keys.press("⇧"); keys.startField(TEXT, 0); assertFalse(keys.shift) }
    @Test fun lettersWithoutShiftStayLowercase() { type("n", "o", "v", "a"); assertEquals("nova", out.text.toString()) }

    // DELETE
    @Test fun deleteRemovesLastCharacter() {
        type("a", "b", "c", "⌫"); assertEquals("ab", out.text.toString()); assertEquals(1, out.deletes)
    }
    @Test fun deleteOnEmptyFieldIsSafe() { keys.press("⌫"); assertEquals("", out.text.toString()); assertEquals(1, out.deletes) }
    @Test fun deleteDoesNotChangeShift() { type("⇧", "⌫"); assertTrue(keys.shift) }

    // SYMBOLS
    @Test fun symbolKeySwitchesModeAndBack() {
        keys.press("?123"); assertTrue(keys.symbolMode); keys.press("ABC"); assertFalse(keys.symbolMode)
    }
    @Test fun symbolsAndNumbersTypeAsIs() {
        type("?123", "1", "@", "#", "\$", "9"); assertEquals("1@#\$9", out.text.toString())
    }
    @Test fun modeKeysTypeNothing() { type("?123", "ABC", "⇧", "⇧"); assertEquals("", out.text.toString()) }
    @Test fun newFieldReturnsToLetters() { keys.press("?123"); keys.startField(TEXT, 0); assertFalse(keys.symbolMode) }
    @Test fun spaceTypesASpace() { type("h", "i", "space", "u"); assertEquals("hi u", out.text.toString()) }

    // ENTER
    @Test fun enterInPlainFieldAddsNewLine() { type("a", "⏎"); assertEquals("a\n", out.text.toString()); assertTrue(out.actions.isEmpty()) }
    @Test fun enterSendsWhenAppAsksForSend() {
        keys.startField(TEXT, ACTION_SEND); keys.press("⏎"); assertEquals(listOf(ACTION_SEND), out.actions); assertEquals("", out.text.toString())
    }
    @Test fun enterSearchesWhenAppAsksForSearch() { keys.startField(TEXT, ACTION_SEARCH); keys.press("⏎"); assertEquals(listOf(ACTION_SEARCH), out.actions) }
    @Test fun enterActionNoneAddsNewLine() { keys.startField(TEXT, 1); keys.press("⏎"); assertEquals("\n", out.text.toString()) }
    @Test fun noEnterActionFlagAddsNewLine() {
        keys.startField(TEXT, ACTION_DONE or 0x40000000); keys.press("⏎"); assertEquals("\n", out.text.toString()); assertTrue(out.actions.isEmpty())
    }

    // INCOGNITO
    @Test fun normalFieldIsNotIncognito() { assertFalse(keys.incognito) }
    @Test fun alienKeyTogglesIncognito() {
        keys.press("👽"); assertTrue(keys.incognito); keys.press("👽"); assertFalse(keys.incognito)
    }
    @Test fun alienKeyTypesNothing() { keys.press("👽"); assertEquals("", out.text.toString()) }
    @Test fun passwordFieldIsAlwaysIncognito() {
        keys.startField(PASSWORD, 0); assertTrue(keys.incognito)
        keys.press("👽"); keys.press("👽"); assertTrue("user toggle cannot switch a password field out of incognito", keys.incognito)
    }
    @Test fun numberPinFieldIsIncognito() { keys.startField(NUMBER_PASSWORD, 0); assertTrue(keys.incognito) }
    @Test fun noLearningFlagIsIncognito() { keys.startField(TEXT, 0x01000000); assertTrue(keys.incognito) }
    @Test fun leavingPasswordFieldEndsAutomaticIncognito() { keys.startField(PASSWORD, 0); keys.startField(TEXT, 0); assertFalse(keys.incognito) }
    @Test fun goingIncognitoClearsClipboard() {
        ClipboardVault.add("secret", incognito = false); assertEquals(1, ClipboardVault.size())
        keys.press("👽"); assertEquals(0, ClipboardVault.size())
    }
    @Test fun passwordFieldClearsClipboard() {
        ClipboardVault.add("secret", incognito = false); keys.startField(PASSWORD, 0); assertEquals(0, ClipboardVault.size())
    }
    @Test fun clipboardRefusesWhileIncognito() { ClipboardVault.add("pw123", incognito = true); assertEquals(0, ClipboardVault.size()) }
    @Test fun typingStillWorksInIncognito() { keys.startField(PASSWORD, 0); type("p", "w"); assertEquals("pw", out.text.toString()) }
}
