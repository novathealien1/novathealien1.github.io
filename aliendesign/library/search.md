# search.js · Web search without an API key

**Version 1.0.0** · `assets/search.js`

Anonymous search layer that drops into any page needing real web context
without leaking the visitor's IP or signing anyone up.

## What it provides

```js
WebSearch.ddg(q)            // DuckDuckGo Instant Answer JSON
WebSearch.wikiSummary(q)    // Wikipedia REST page summary
WebSearch.results(q)        // merge both, dedup by URL
```

## 2026 standard checklist

- [x] No API key, no third-party analytics, no cookies set
- [x] CORS-friendly by default (DuckDuckGo Instant Answer + Wikipedia REST)
- [x] Cancellation tokens: every call returns `{ promise, abort }`
- [x] Caps response payload at 30 kB per source
- [x] Renders structured `results[]` to a single shape across sources
- [ ] Pluggable adapter for Brave Search (gated by future key UI)
- [ ] Cache layer using `Cache-Control: max-age` hints

## Use sites

`scanner.html`, `stem-cell.html`, `gallery.html`.
