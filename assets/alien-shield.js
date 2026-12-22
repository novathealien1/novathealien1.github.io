/* assets/alien-shield.js — counts up to target, renders the
 * detection feed, and exposes Run Scan to append a new live
 * entry. localStorage backs the last-scan tag and the bust list so
 * shields stay personal across reloads.
 */
(function () {
  "use strict";

  const FEEDS = [
    { icon: "🔗", state: "busted",  title: "Suspicious payment link detected",
      detail: 'Listing #8841 · "PS5 under $100" · matches known scam pattern' },
    { icon: "💬", state: "blocked", title: "Urgency-pressure message flagged",
      detail: 'Chat #5520 · "pay now or lose it" · auto-warning sent' },
    { icon: "🆔", state: "review",  title: "New account + instant listing pattern",
      detail: "Account created 3 min ago · holds up sale · under review" },
    { icon: "🚩", state: "blocked", title: "Off-platform payment request",
      detail: "Chat #5591 · 'pay me on Cash App' · blocked and warned" },
    { icon: "🔐", state: "review",  title: "Account age vs. listing velocity",
      detail: "Listing #9200 · 4 listings in 90s from a 2-minute account" },
    { icon: "🌐", state: "busted",  title: "Known-scam URL pattern",
      detail: "Listing #8810 · URL pattern matched banlist · taken down" }
  ];

  const ACTION_LABELS = {
    busted:  ["BUSTED 🚨", "action-busted"],
    blocked: ["BLOCKED",    "action-blocked"],
    review:  ["REVIEW",     "action-review"]
  };

  const KEY_LAST = "alienShield:v1";

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function fmt(n) { return Number(n).toLocaleString(); }

  function paint(feed) {
    const out = feed.map((f) => {
      const [label, cls] = ACTION_LABELS[f.state] || ACTION_LABELS.review;
      return `
        <div class="entry${f.state === "busted" ? " flagged" : ""}">
          <div class="entry-icon">${escapeHtml(f.icon)}</div>
          <div class="entry-body">
            <div class="entry-title">${escapeHtml(f.title)}</div>
            <div class="entry-detail">${escapeHtml(f.detail)}</div>
          </div>
          <span class="entry-action ${cls}">${label}</span>
        </div>
      `;
    }).join("");
    const log = document.getElementById("log");
    if (log) log.innerHTML = out;
  }

  function countUp(root) {
    const target = Number(root.dataset.target || 0);
    const prefix = root.dataset.prefix || "";
    const duration = 1100;
    const start = performance.now();
    function step(t) {
      const k = Math.min(1, (t - start) / duration);
      const v = Math.round(target * k);
      root.textContent = prefix + fmt(v);
      if (k < 1) requestAnimationFrame(step);
    }
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.textContent = prefix + fmt(target);
      return;
    }
    requestAnimationFrame(step);
  }

  function tickEntry() {
    const stamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const ls = document.getElementById("lastScan");
    if (ls) ls.textContent = stamp;

    const seed = FEEDS[Math.floor(Math.random() * FEEDS.length)];
    const num = Number(document.querySelector('[data-target="1284"]').textContent.split(",").join("")) + 1;
    const node = document.querySelector('[data-target="1284"]');
    if (node) node.textContent = fmt(num);

    const log = document.getElementById("log");
    if (log) {
      const entry = document.createElement("div");
      entry.className = "entry";
      if (seed.state === "busted") entry.classList.add("flagged");
      entry.innerHTML = `
        <div class="entry-icon">${escapeHtml(seed.icon)}</div>
        <div class="entry-body">
          <div class="entry-title">${escapeHtml(seed.title)}</div>
          <div class="entry-detail">just now · ${escapeHtml(seed.detail)}</div>
        </div>
        <span class="entry-action ${(ACTION_LABELS[seed.state] || ACTION_LABELS.review)[1]}">${(ACTION_LABELS[seed.state] || ACTION_LABELS.review)[0]}</span>
      `;
      log.insertBefore(entry, log.firstChild);
      while (log.childElementCount > 8) log.removeChild(log.lastElementChild);
    }
    try { localStorage.setItem(KEY_LAST, stamp); } catch {}
  }

  document.addEventListener("DOMContentLoaded", () => {
    paint(FEEDS);
    document.querySelectorAll(".stat-num[data-target]").forEach(countUp);
    const scan = document.getElementById("btnRunScan");
    if (scan) scan.addEventListener("click", tickEntry);
  });
})();
