/* assets/builds-feed.js — alien2 builds feed v1
 *
 * Reads the GitHub Actions runs API for novathealien1/novathealien1.github.io
 * and renders the most recent N runs into a host element. Public, anonymous,
 * so it shares the same 60/hour IP rate limit as the issues board — fetch
 * once on mount, render, no polling. Stop the visit from re-hitting the API
 * by remembering `localStorage["alien2:buildsFetchedAt"]`; subsequent visits
 * in the same hour reuse the cached list.
 */
(function (root) {
  const OWNER = "novathealien1";
  const REPO  = "novathealien1.github.io";
  const TSAFETY_MS = 60 * 60 * 1000;       // 1 hour
  const CACHE_KEY  = "alien2:builds:cache:v1";
  const MAX_RUNS    = 12;

  const STATUS = {
    queued:     { color: "var(--muted)",   label: "queued" },
    in_progress:{ color: "var(--warn)",    label: "running" },
    waiting:    { color: "var(--warn)",    label: "waiting" },
    requested:  { color: "var(--warn)",    label: "requested" },
    pending:    { color: "var(--muted)",   label: "pending" },
    success:    { color: "var(--accent)",  label: "success" },
    failure:    { color: "var(--err)",     label: "failure" },
    cancelled:  { color: "var(--muted)",   label: "cancelled" },
    skipped:    { color: "var(--muted)",   label: "skipped" },
    timed_out:  { color: "var(--err)",     label: "timed out" },
    action_required: { color: "var(--warn)", label: "action required" },
    stale:      { color: "var(--err)",     label: "stale" },
    neutral:    { color: "var(--muted)",   label: "neutral" }
  };

  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (Date.now() - obj.fetchedAt > TSAFETY_MS) return null;
      return obj.runs;
    } catch { return null; }
  }
  function writeCache(runs) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ fetchedAt: Date.now(), runs })); }
    catch {}
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function relTime(iso) {
    if (!iso) return "—";
    const d = Date.now() - new Date(iso).getTime();
    if (d < 60_000) return "just now";
    if (d < 3_600_000) return Math.floor(d / 60_000) + "m ago";
    if (d < 86_400_000) return Math.floor(d / 3_600_000) + "h ago";
    return Math.floor(d / 86_400_000) + "d ago";
  }

  function renderHost(host, runs) {
    host.innerHTML = "";
    if (!runs || runs.length === 0) {
      host.innerHTML = '<li class="empty">no recent builds · push something or refresh in an hour</li>';
      return;
    }
    for (const r of runs) {
      const li = document.createElement("li");
      li.className = "build";
      const wf = r.workflow_runs && r.workflow_runs[0] ? r.workflow_runs[0] : r;   // runs vs jobs wrapper
      const meta = wf.conclusion ? wf.conclusion : (wf.status || "unknown");
      const tone = STATUS[meta] || { color: "var(--muted)", label: meta };
      const head = wf.head_branch || wf.ref || "main";
      const sha  = (wf.head_sha || "").slice(0, 7);
      const name = wf.name || wf.display_title || "build";
      const message = wf.display_title || wf.head_commit?.message?.split("\n")[0] || "";
      li.innerHTML = `
        <span class="badge" style="color:${tone.color}; border-color:${tone.color};">${escapeHtml(tone.label)}</span>
        <span>
          <div class="title">${escapeHtml(name)} <span class="meta-sha">· ${escapeHtml(head)} · ${escapeHtml(sha)}</span></div>
          <div class="meta">by ${escapeHtml(wf.actor?.login || "?")} · ${relTime(wf.created_at || wf.updated_at)} · ${escapeHtml(message.slice(0, 140))}</div>
        </span>
        <a class="open" target="_blank" rel="noopener noreferrer" href="${wf.html_url || "#"}">view ↗</a>
      `;
      host.appendChild(li);
    }
  }

  async function fetchAll() {
    const out = [];
    for (let page = 1; page <= 3; page++) {
      const url = `https://api.github.com/repos/${OWNER}/${REPO}/actions/runs?per_page=${Math.ceil(MAX_RUNS/3)}&page=${page}`;
      try {
        const r = await fetch(url, { headers: { "Accept": "application/vnd.github+json" } });
        if (r.status === 403) return { runs: out, hitLimit: true };
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const body = await r.json();
        const batch = (body.workflow_runs || []).filter(x => !x.pull_request);   // push-only, no PR runs
        if (batch.length === 0) break;
        out.push(...batch);
        if (batch.length < Math.ceil(MAX_RUNS/3)) break;
      } catch { return { runs: out, hitLimit: true }; }
      if (out.length >= MAX_RUNS) break;
    }
    return { runs: out.slice(0, MAX_RUNS), hitLimit: false };
  }

  async function mount(opts) {
    const host   = opts.host;
    const totals = opts.totals;
    const button = opts.button;
    const cached = readCache();
    if (cached) {
      totals.textContent = `${cached.length} build(s) · cached < 1h`;
      renderHost(host, cached);
    } else {
      totals.textContent = "loading…";
      host.innerHTML = '<li class="empty">loading builds…</li>';
      const { runs, hitLimit } = await fetchAll();
      writeCache(runs);
      totals.textContent = hitLimit
        ? `${runs.length} build(s) · rate-limit reached, will retry when cache expires`
        : `${runs.length} build(s) · refreshed now`;
      renderHost(host, runs);
    }
    if (button) button.addEventListener("click", () => {
      try { localStorage.removeItem(CACHE_KEY); } catch {}
      mount(opts);
    });
  }

  root.Alien2Builds = { mount, fetchAll, MAX_RUNS };
})(window);
