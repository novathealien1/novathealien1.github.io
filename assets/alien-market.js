/* assets/alien-market.js — list data, search, chip filter, hydrate
 *
 * Page-level rendering: produces cards from a static seed, filters by
 * category on chip click, filters by substring on search input, and
 * routes the action buttons to plausible local targets so no link
 * in the UI is dead.
 */
(function () {
  "use strict";

  const LISTINGS = [
    { id:"l1",  emoji:"🎧", title:"Noise-Cancelling Headphones",  category:"electronics",  price:89,  badges:["hot"] },
    { id:"l2",  emoji:"👟", title:"Vintage Sneakers",              category:"sneakers",     price:140, badges:["new"] },
    { id:"l3",  title:"Galactic Jersey #7",                  emoji:"🪐", category:"fashion",      price:75,  badges:["hot","new"] },
    { id:"l4",  title:"Pink Vinyl (Limited)",                emoji:"🎀", category:"collectibles", price:220, badges:[] },
    { id:"l5",  title:"Cabinet Mech Keyboard",               emoji:"⌨️", category:"gaming",       price:180, badges:["new"] },
    { id:"l6",  title:"Lava Lamp · Aurora",                   emoji:"🌈", category:"art",          price:42,  badges:[] },
    { id:"l7",  title:"Retro Sneakers Box",                   emoji:"📦", category:"sneakers",     price:310, badges:["hot"] },
    { id:"l8",  title:"Lab-grown Coral Pendant",             emoji:"🦴", category:"art",          price:65,  badges:["new"] },
    { id:"l9",  title:"Smart Steamdeck Lite",                emoji:"🎮", category:"gaming",       price:540, badges:["hot"] },
    { id:"l10", title:"Astronaut Jacket",                    emoji:"🧥", category:"fashion",      price:120, badges:[] }
  ];

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function fmtPrice(n) { return "$" + Number(n).toFixed(0); }
  function fmtBadges(list) {
    return (list || []).map((b) => b === "hot"
      ? '<span class="badge badge-hot">🔥 Hot</span>'
      : '<span class="badge badge-new">New</span>').join("");
  }

  function paint(filter, query) {
    const grid = document.getElementById("grid");
    if (!grid) return;
    const q = (query || "").trim().toLowerCase();
    const rows = LISTINGS.filter((x) => {
      if (filter && filter !== "all" && x.category !== filter) return false;
      if (q && !(x.title.toLowerCase().includes(q) || x.category.toLowerCase().includes(q))) return false;
      return true;
    });
    if (!rows.length) {
      grid.innerHTML = '<div class="empty">No listings match — try a wider filter.</div>';
      return;
    }
    grid.innerHTML = rows.map((x) => `
      <a class="card" href="/alien-feed.html" data-id="${escapeHtml(x.id)}" data-cat="${escapeHtml(x.category)}">
        <div class="card-img">${escapeHtml(x.emoji)}</div>
        <div class="card-body">
          <div class="card-title">${escapeHtml(x.title)}</div>
          <div class="card-cat">${escapeHtml(x.category)}</div>
          <div class="card-price">${fmtPrice(x.price)}</div>
          <div class="card-badges">${fmtBadges(x.badges)}</div>
        </div>
      </a>
    `).join("");
  }

  /* ---------- Hooks ---------- */
  let activeCat = "all";
  let activeQuery = "";

  const chips = document.getElementById("chips");
  if (chips) {
    chips.addEventListener("click", (e) => {
      const t = e.target.closest(".chip");
      if (!t) return;
      chips.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === t));
      activeCat = t.dataset.cat || "all";
      paint(activeCat, activeQuery);
    });
  }
  const bar = document.getElementById("searchBar");
  if (bar) {
    bar.addEventListener("input", () => {
      activeQuery = bar.value || "";
      paint(activeCat, activeQuery);
    });
  }

  /* ---------- CTAs that aren't dead links ---------- */
  function link(el, href) {
    if (!el) return;
    el.addEventListener("click", () => { window.location.href = href; });
  }
  link(document.getElementById("btnCart"),    "/alien-feed.html");     // cart → feed for now
  link(document.getElementById("btnList"),    "/alien-feed.html");     // +List Item → post a listing in feed
  link(document.getElementById("btnSell"),    "/alien-pay.html");     // Sell Something → Alien Pay
  link(document.getElementById("btnBrowse"),  "#grid");                // scroll into the grid

  // initial paint
  paint("all", "");
})();
