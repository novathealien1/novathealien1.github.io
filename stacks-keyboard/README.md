# STACKS Keyboard — test build 0.1.1 (UNSEALED)
Copyright © 2026 Christopher Leigh Mann / NOVA INC. Third-party components (Android SDK, Kotlin, Gradle) keep their own licenses.

Native Android keyboard (InputMethodService). Parent issue: #1380. Layers: #1445–#1451.

- Letters, numbers, symbols, shift, delete, space, enter
- Neon yellow on navy with teal accents
- 👽 key toggles incognito; password fields are always incognito
- No INTERNET permission: works offline, nothing typed leaves the phone
- Not yet included: predictions, emoji packs, themes, tablet/one-handed modes, NLVDictionary (#1405)

Built by GitHub Actions (`.github/workflows/stacks-keyboard.yml`) as an unsigned-release/debug-signed test APK. Not for store release.

## Automated tests
`app/src/test/java/com/nlv/stacks/KeyHandlerTest.kt` covers shift, delete, symbols/numbers, enter (new line vs. send/search), and incognito (alien key, password and PIN fields, clipboard clearing). They run on every build.
