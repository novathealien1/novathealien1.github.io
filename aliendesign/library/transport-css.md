# transport.css · AV transport bar styles

**Version 1.0.0** · `assets/transport.css`

Single source of truth for the play / pause / stop / rewind / forward strip.
Decoupled from any one page so the bar shows up consistently on every AV
surface (CCS, ALIEN-tube future, Gallery reels future).

## What it provides

- `.transport` grid layout: `[auto][1fr][auto]`
- `.tbtn` controls with hover, focus-visible, and active state
- Timeline with `role="slider"`, tabindex, and keyboard handlers
- Volume slider styled cross-browser (Webkit + Mozilla thumb)
- Status pill that toggles `.paused` for colour cue

## 2026 standard checklist

- [x] Reduced-motion fallback (no progress-bar shimmer under 250ms)
- [x] prefers-color-scheme hooks live in cta.css so it inherits
- [x] No JS-coupled classes — purely declarative
- [x] Zero raster assets (CSS gradients only)
- [ ] Dark / light theme switch handled via root vars (planned)
