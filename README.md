# novathealien1.github.io

The live launchpad for ALIEN 2.0 — single-page apps, social surfaces, and the codex reference, all served from GitHub Pages.

## Pages

| Surface                                     | URL                                                       | What it is                                                                                  |
| ------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Launchpad · `/`                             | `https://novathealien1.github.io/`                        | Top-level card grid that links to the other surfaces on this site.                          |
| Alien 2.0 Vessel                            | `alien-2.html`                                            | Standalone beacon page with the sticker board and the iridescent membrane skin.            |
| Alien 2.0 Codex                             | `codex.html`                                              | Long-form reference vault. Indexed first by sitemap (priority 1.0).                         |
| Alien Design hub                            | `aliendesign/index.html`                                  | Design-system overview. Hosts CCS, AI Studio, Memory Vault, Scanner, Stem Cell, Friends Net.|
| Code Composer Studio                        | `aliendesign/code-composer-studio.html`                   | Browser-side C-subset IDE with AV transport, drum grid, HSL knobs, export/import.           |
| AI Studio                                   | `aliendesign/ai-studio.html`                              | Anthropic Messages streaming chat with native tool-call + JSON-schema structured output.    |
| Alien & Friends · Social                    | `alien-and-friends.html`                                  | Self-hosted social feed for 8 characters, share-out pills, custom alien-face stickers.      |
| Friends Network Dashboard                   | `friends-network-dashboard.html`                          | Auth sandbox + tier preview modal + wizard flow.                                            |
| Alien 2.0 Library                           | `aliendesign/library.html`                                | Cross-page module catalog with dependency DAG and upgrade-coverage chart.                  |
| Bricks                                      | `bricks/build-your-own.html`                              | Brick picker driven by `bricks/manifest.json`.                                              |
| 404                                         | `404.html`                                                | Off-grid fallback with a back-to-launchpad panel.                                           |

## Library catalog

The full module + status table lives at `aliendesign/library.html` and is the source of truth for what each file ships. Read `aliendesign/library/library.json` programmatically:

```bash
curl -s https://novathealien1.github.io/aliendesign/library/library.json | python3 -m json.tool
```

## Shared assets

Every page pulls from `assets/` so a single tweak updates the whole site:

- `theme.css` — central design tokens (palette, type, spacing, motion)
- `cta.css` — global button / link styles
- `transport.css` — AV transport bar
- `vkbd.css` + `vkbd.js` — on-screen virtual keyboard
- `av-audio.js` — Web Audio engine with pad grid + 16-step sequencer
- `search.js` — anonymous web search via DuckDuckGo + Wikipedia
- `og-card.svg`, `favicon.svg` — share-card + favicon

## Run it locally

```bash
# Open the launchpad in any browser, or:
python3 -m http.server 8080
# then visit http://localhost:8080/
```

There is no build step. Pages are vanilla HTML, CSS, JavaScript.

## Deploy

Pushes to `main` are picked up by `.github/workflows/deploy.yml`. The workflow exposes three real actions — selectable from the Actions tab as `run`, `go`, and `live`.

## License

Site content is © the page author. Source code in this repo is MIT.

## Standards

- `humans.txt` at `/humans.txt`
- `security.txt` at `/.well-known/security.txt`
- `sitemap.xml` at `/sitemap.xml`
- `404.html` for unknown paths
