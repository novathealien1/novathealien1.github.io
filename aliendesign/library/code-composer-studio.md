# code-composer-studio.html

**Version 10.11** · `aliendesign/code-composer-studio.html`

Single-file C-subset IDE with built-in AV transport and 24-pad drum grid.
Pairs with `assets/av-audio.js`, `assets/transport.css`.

## What's already 2026

- Export / Import the project as `alien2-ccs@1` JSON via the File System
  Access API with a `<a download>` and `<input type=file>` fallback.
- For / while loop interpreter with `break` / `continue` support.
- Tile canvas with HSL knobs → FM parameters.
- ARIA-labelled transport with `role="slider"` timeline and keyboard seek.

## Plans for v11

- Add light mode via `prefers-color-scheme` (currently dark only).
- Move the C-subset parser from inline `<script>` to `assets/ccs-runtime.js`
  so it can be reused by AI Studio's `run_code` tool.
- Add Web MIDI input via Web MIDI API so pads respond to a controller.
