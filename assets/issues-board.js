/* assets/issues-board.js — alien2-issues-board v1
 *
 * Renders the full GitHub issue list for the repo onto a single HTML host.
 * Stateless: nothing is committed to localStorage. Drop the file into any
 * page that exposes:
 *   - <input id="q">            search input (title / number)
 *   - <select id="state">       open | closed | all
 *   - <select id="sort">        order (created-desc | created-asc | comments-desc | number-asc | number-desc)
 *   - <ul id="list" class="issue-list">
 *   - <p id="empty">
 *   - <span id="totals">
 *   - <button id="btnRefresh">
 *
 * The previous (issues.html) cap was 500. This board lifts the cap to
 * 5000 (50 pages × 100) so a single visit can read the whole repo's
 * history. Public, anonymous REST API; the IP rate-limit is 60 req/hr
 * unauthenticated, so we issue one fetch per page and stop on 403.
 */
(function (root) {
  const REPO      = "novathealien1/novathealien1.github.io";
  const MAX_PAGES = 50;
  const PER_PAGE  = 100;

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }

  async function fetchAll(onProgress) {
    const out = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const url = `https://api.github.com/repos/${REPO}/issues?state=all&per_page=${PER_PAGE}&page=${page}`;
      try {
        const r = await fetch(url, { headers: { "Accept": "application/vnd.github+json" } });
        if (r.status === 403) {
          onProgress && onProgress({ page, error: "GitHub rate-limit hit · try again in an hour" });
          return { issues: out, hitLimit: true };
        }
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const batch = await r.json();
        if (!Array.isArray(batch) || batch.length === 0) { onProgress && onProgress({ page, total: out.length }); return { issues: out, hitLimit: false }; }
        out.push(...batch.filter(x => !x.pull_request));
        onProgress && onProgress({ page, total: out.length });
        if (batch.length < PER_PAGE) return { issues: out, hitLimit: false };
      } catch (e) {
        onProgress && onProgress({ page, error: String(e.message || e) });
        return { issues: out, hitLimit: true };
      }
    }
    return { issues: out, hitLimit: false };
  }

  function apply(rows, q, state, sort) {
    const term = (q || "").trim().toLowerCase();
    const wantState = state;
    let r = rows.filter(x => {
      if (wantState === "open"   && x.state !== "open")   return false;
      if (wantState === "closed" && x.state !== "closed") return false;
      if (!term) return true;
      if (String(x.number).includes(term)) return true;
      return (x.title || "").toLowerCase().includes(term);
    });
    if (sort === "created-desc")  r.sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
    else if (sort === "created-asc")  r.sort((a,b) => new Date(a.created_at) - new Date(b.created_at));
    else if (sort === "comments-desc") r.sort((a,b) => (b.comments || 0) - (a.comments || 0));
    else if (sort === "number-asc")   r.sort((a,b) => a.number - b.number);
    else if (sort === "number-desc")  r.sort((a,b) => b.number - a.number);
    return r;
  }

  function mount(opts) {
    const list   = opts.list;
    const empty  = opts.empty;
    const totals = opts.totals;
    const q      = opts.q;
    const state  = opts.state;
    const sort   = opts.sort;
    const button = opts.button;
    let issues = [];

    function pageChunk(rows, page, pageSize) {
      const start = (page - 1) * pageSize;
      return rows.slice(start, start + pageSize);
    }

    async function refresh() {
      totals.textContent = "loading…";
      list.innerHTML = '<li class="empty">loading issues…</li>';
      const { issues: rows, hitLimit } = await fetchAll((p) => {
        if (p.error) { totals.textContent = p.error; }
        else if (p.total > 0) { totals.textContent = `loading… ${p.total} so far`; }
      });
      issues = rows;
      totals.textContent = hitLimit
        ? `loaded ${rows.length} · rate-limit reached`
        : `loaded ${rows.length} issue(s)`;
      render();
    }

    function render() {
      const filtered = apply(issues, q.value, state.value, sort.value);
      const pageSize = 50;
      const page = window.__alien2IssuePage || 1;
      const chunk = pageChunk(filtered, page, pageSize);
      list.innerHTML = "";
      if (filtered.length === 0) {
        empty.hidden = false; empty.textContent = "no issues match the filter.";
        return;
      }
      empty.hidden = true;
      for (const x of chunk) {
        const li = document.createElement("li");
        li.className = "issue";
        const when = (x.created_at || "").slice(0, 10);
        li.innerHTML = `
          <span class="badge ${x.state}">${x.state}</span>
          <span>
            <div class="title">#${x.number} ${escapeHtml((x.title || "").slice(0, 200))}</div>
            <div class="meta">opened ${when} · ${(x.comments || 0)} comment(s) · by ${escapeHtml((x.user && x.user.login) || "?")}</div>
          </span>
          <a class="open" target="_blank" rel="noopener noreferrer" href="${x.html_url}">open ↗</a>
        `;
        list.appendChild(li);
      }
      // --- pager ---
      const pager = document.createElement("li");
      pager.className = "pager";
      const last = Math.max(1, Math.ceil(filtered.length / pageSize));
      const link = (label, p, dis) => {
        const a = document.createElement("a");
        a.textContent = label;
        if (dis) { a.classList.add("disabled"); }
        else { a.addEventListener("click", () => { window.__alien2IssuePage = p; render(); window.scrollTo({top:0,behavior:"instant"}); }); }
        return a;
      };
      pager.appendChild(link("‹ prev", Math.max(1, page - 1), page <= 1));
      pager.appendChild(document.createTextNode(` page ${page} of ${last} (${filtered.length} match) `));
      pager.appendChild(link("next ›", Math.min(last, page + 1), page >= last));
      list.appendChild(pager);
    }

    q.addEventListener("input", () => { window.__alien2IssuePage = 1; render(); });
    state.addEventListener("change", () => { window.__alien2IssuePage = 1; render(); });
    sort.addEventListener("change", () => { window.__alien2IssuePage = 1; render(); });
    if (button) button.addEventListener("click", refresh);

    refresh();
  }

  root.Alien2Board = { mount, apply, fetchAll, MAX_PAGES, PER_PAGE };
})(window);
