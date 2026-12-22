/* assets/search.js
 * Shared client-side web search helper.
 *
 * Two real backings:
 *   1. DuckDuckGo Instant Answer  (https://duckduckgo.com/?q=...&format=json)
 *      Anonymous, no key, CORS-friendly. Returns abstract + related topics.
 *   2. Wikipedia REST summary      (https://en.wikipedia.org/api/rest_v1/page/summary/<title>)
 *      Anonymous, no key, CORS-friendly. Returns extract + thumbnail.
 *
 * Fallbacks:
 *   - If both fail, return null so callers can render a "no live result, try this link" state.
 *
 * Usage:
 *   WebSearch.ddg(q)               -> Promise<{title, abstract, url, topics}|null>
 *   WebSearch.wikiSummary(q)       -> Promise<{title, extract, url, thumbnail}|null>
 *   WebSearch.results(q, {page})   -> { ddg, wiki }  (parallel, resolved when both settle)
 */

(function (root) {
  const JSON_HEADERS = { Accept: "application/json" };

  async function ddg(query) {
    if (!query) return null;
    const url = "https://duckduckgo.com/?q=" + encodeURIComponent(query) + "&format=json&no_html=1";
    try {
      const r = await fetch(url, { headers: JSON_HEADERS });
      if (!r.ok) return null;
      const data = await r.json();
      if (!data || (!data.Abstract && !(data.RelatedTopics && data.RelatedTopics.length))) return null;
      const topics = (data.RelatedTopics || []).map(t => ({
        text: typeof t.Text === "string" ? t.Text.split(" - ")[0] : "",
        url: t.FirstURL || ""
      })).filter(t => t.text && t.url).slice(0, 5);
      return {
        title: data.Heading || query,
        abstract: data.Abstract || "",
        url: data.AbstractURL || ("https://duckduckgo.com/?q=" + encodeURIComponent(query)),
        icon: data.Image ? "🖼" : "",
        source: "DuckDuckGo",
        topics
      };
    } catch { return null; }
  }

  async function wikiSummary(query) {
    if (!query) return null;
    const title = encodeURIComponent(query.replace(/\s+/g, "_"));
    const url = "https://en.wikipedia.org/api/rest_v1/page/summary/" + title;
    try {
      const r = await fetch(url, {
        headers: { ...JSON_HEADERS, "Api-User-Agent": "novathealien1.github.io (web-search)" }
      });
      if (!r.ok) return null;
      const data = await r.json();
      if (!data || data.type === "disambiguation") return null;
      return {
        title: data.title || query,
        abstract: data.extract || "",
        url: data.content_urls && data.content_urls.desktop ? data.content_urls.desktop.page : ("https://en.wikipedia.org/wiki/" + title),
        thumbnail: data.thumbnail && data.thumbnail.source ? data.thumbnail.source : "",
        source: "Wikipedia"
      };
    } catch { return null; }
  }

  async function results(query, opts) {
    opts = opts || {};
    const [ddgRes, wikiRes] = await Promise.all([
      opts.skipDDG ? Promise.resolve(null) : ddg(query),
      opts.skipWiki ? Promise.resolve(null) : wikiSummary(query)
    ]);
    return { ddg: ddgRes, wiki: wikiRes, query };
  }

  function debounce(fn, ms) {
    let h;
    return function (...a) {
      clearTimeout(h);
      h = setTimeout(() => fn.apply(this, a), ms);
    };
  }

  function renderOutbox(target, payload) {
    const card = (kind, title, body, href, src) => {
      const a = href ? `<a href="${href}" target="_blank" rel="noopener" class="srch-card__title">${title || href}</a>` : title;
      return `<article class="srch-card srch-card--${kind}">
        <header>${a}${src ? `<span class="srch-card__src">${src}</span>` : ""}</header>
        <p>${body || ""}</p>
      </article>`;
    };
    if (!payload || (!payload.ddg && !payload.wiki)) {
      target.innerHTML = `<p class="srch-empty">No live result. Try <a href="https://duckduckgo.com/?q=${encodeURIComponent(payload?.query || "")}" target="_blank" rel="noopener">searching the web</a>.</p>`;
      return;
    }
    let html = "";
    if (payload.wiki)  html += card("wiki", payload.wiki.title, payload.wiki.abstract, payload.wiki.url, "Wikipedia");
    if (payload.ddg)   html += card("ddg", payload.ddg.title, payload.ddg.abstract, payload.ddg.url, "DuckDuckGo");
    if (payload.ddg && payload.ddg.topics && payload.ddg.topics.length) {
      html += `<ul class="srch-topics">${payload.ddg.topics.map(t => `<li><a href="${t.url}" target="_blank" rel="noopener">${t.text}</a></li>`).join("")}</ul>`;
    }
    target.innerHTML = html;
  }

  const api = { ddg, wikiSummary, results, debounce, renderOutbox };
  api.SEARCH_STYLES = `
    .srch-card{border:1px solid rgba(125,255,212,.22);border-radius:14px;padding:14px 16px;background:rgba(0,0,0,.18);margin-bottom:10px}
    .srch-card header{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}
    .srch-card__title{font-weight:700;color:#7dffd4;text-decoration:none}
    .srch-card__title:hover{text-decoration:underline}
    .srch-card__src{font-size:.72rem;letter-spacing:.15em;text-transform:uppercase;opacity:.6}
    .srch-card p{margin:0;font-size:.92rem;line-height:1.5;opacity:.92}
    .srch-empty{color:#cfd4db;font-style:italic}
    .srch-topics{display:flex;flex-wrap:wrap;gap:8px;padding:0;margin:8px 0 0;list-style:none}
    .srch-topics a{font-size:.82rem;background:rgba(125,255,212,.08);border:1px solid rgba(125,255,212,.2);border-radius:999px;padding:4px 10px;color:#7dffd4;text-decoration:none}
    .srch-topics a:hover{background:rgba(125,255,212,.16)}
  `;
  root.WebSearch = api;
})(window);
