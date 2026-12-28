// STACKS Keyboard — Copyright (c) 2026 Christopher Leigh Mann / NOVA INC
package com.nlv.stacks

/** In-memory only clip list. Never written to disk, never sent anywhere; cleared when the keyboard closes or goes incognito. */
object ClipboardVault {
    private const val MAX = 10
    private val clips = ArrayDeque<String>()

    fun add(text: String, incognito: Boolean) {
        if (incognito || text.isBlank()) return
        clips.remove(text)
        clips.addFirst(text)
        while (clips.size > MAX) clips.removeLast()
    }

    fun latest(): String? = clips.firstOrNull()
    fun size(): Int = clips.size
    fun clear() = clips.clear()
}
