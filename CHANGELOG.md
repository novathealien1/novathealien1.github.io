## [Unreleased]

### Added
- Comprehensive `README.md` listing every published surface on the site.
- `assets/theme.css` as the central design-token bundle (palette, type, spacing, motion).
- `404.html` so missing pages redirect visitors back to the launchpad.
- `humans.txt` crediting every contributor to `/`. Also reachable at `/.well-known/humans.txt`.
- `security.txt` declaring the preferred vulnerability-disclosure channel. Also reachable at `/.well-known/security.txt`.
- `assets/favicon.svg` and an OpenGraph card at `assets/og-card.svg`.
- OpenGraph + Twitter card meta on every page (`og:title`, `og:description`, `og:image`, `twitter:card`).
- `Content-Security-Policy`, `Permissions-Policy`, and `Referrer-Policy` meta tags on every page (locked down to self + the four known APIs: Anthropic, DuckDuckGo, Wikipedia, GitHub Models).
- `<noscript>` fallback on every page that mentions the vkbd, the chat, and the sticker bar.
- `docs/build-log.html` and `docs/nova-2.html` brought up to the current 2026 standard (palette tokens, viewport meta, OpenGraph cards).
- `empires-monorepo/` surfaced as a research directory linked from the launchpad footer.
- `deploy.yml` now wires the three workflow choices to real commands (`go` = static check, `live` = deploy, `run` = quick HTML lint pass).

## [10.11] - 2026-12-21

### Added
- Alien & Friends social surface + 8 character roster.
- Alien-faced SVG sticker stickers (21 expressions, alien + chick variants).
- Code Composer Studio: AV transport bar, 16-step sequencer, drum grid.
- Code Composer Studio: Export / Import the project as `alien2-ccs@1` JSON.
- Code Composer Studio: for / while loop support with `break` / `continue`.
- AI Studio: Anthropic Messages API streaming + native tool use + JSON-schema structured outputs.
- Alien 2.0 Library: 17 modules, dependency DAG, 2026 coverage chart.
- Virtual keyboard kit (`assets/vkbd.{js,css}`) mounted into CCS editor and Social composer.
- Search engine wired into scanner, stem-cell, gallery, and CCS.
- Sitemap (19 URLs) + robots.txt.

## [10.10] - 2026-12-15

### Added
- Initial launchpad `index.html` + Code Composer Studio v1 + Alien-tube + Empire.
