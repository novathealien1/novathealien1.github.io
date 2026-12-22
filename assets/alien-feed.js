/* assets/alien-feed.js — feed interactions with localStorage
 *
 * - like / unlike buttons update per-post counters
 * - follow / unfollow toggles the chip color
 * - compose box posts the user-typed text into the live feed when
 *   the + button is pressed; post is appended so the live card list
 *   updates without a reload
 * - the avatar chip in the top-right is owned by /add-picture; here
 *   we just route to that flow
 */
(function () {
  "use strict";

  /* ---------- Likes ---------- */
  const KEY_LIKES = "alienFeed:likes:v1";
  const KEY_FOLLOWED = "alienFeed:followed:v1";

  function loadSet(key) {
    try { return new Set(JSON.parse(localStorage.getItem(key) || "[]")); } catch { return new Set(); }
  }
  function saveSet(key, set) {
    try { localStorage.setItem(key, JSON.stringify(Array.from(set))); } catch {}
  }
  const likes = loadSet(KEY_LIKES);
  const followed = loadSet(KEY_FOLLOWED);

  // Hydrate existing liked state.
  document.querySelectorAll(".card[data-id]").forEach(card => {
    const id = card.dataset.id;
    const likeBtn = card.querySelector('.act[data-action="like"]');
    if (!likeBtn) return;
    if (likes.has(id)) likeBtn.classList.add("liked");
    else likeBtn.classList.remove("liked");
  });
  // Hydrate existing followed buttons.
  document.querySelectorAll(".follow").forEach(btn => {
    const card = btn.closest(".card");
    if (!card) return;
    if (followed.has(card.dataset.id)) btn.classList.add("on");
  });

  // Wire like buttons.
  document.querySelectorAll('.act[data-action="like"]').forEach(btn => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".card");
      if (!card) return;
      const id = card.dataset.id;
      const num = btn.querySelector(".num");
      let count = parseCompact(num && num.textContent);
      if (likes.has(id)) { likes.delete(id); btn.classList.remove("liked"); count = Math.max(0, count - 1); }
      else                 { likes.add(id);    btn.classList.add("liked");    count = count + 1; }
      if (num) num.textContent = formatCompact(count);
      saveSet(KEY_LIKES, likes);
    });
  });

  // Wire follow buttons.
  document.querySelectorAll(".follow").forEach(btn => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".card");
      if (!card) return;
      if (followed.has(card.dataset.id)) { followed.delete(card.dataset.id); btn.classList.remove("on"); }
      else                                { followed.add(card.dataset.id);    btn.classList.add("on"); }
      saveSet(KEY_FOLLOWED, followed);
    });
  });

  // Wire share button: copy URL of the page (would be per-post in a real backend).
  document.querySelectorAll('.act[data-action="share"]').forEach(btn => {
    btn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(window.location.href); btn.classList.add("liked"); setTimeout(()=>btn.classList.remove("liked"), 800); }
      catch { console.warn("[alien-feed] clipboard not available"); }
    });
  });

  // Wire comment button: minimal — focus the compose input.
  document.querySelectorAll('.act[data-action="comment"]').forEach(btn => {
    btn.addEventListener("click", () => {
      const cmp = document.getElementById("composeInput");
      if (cmp) { cmp.value = "@" + (btn.closest(".card")?.querySelector(".u-name")?.textContent || "alien").trim().split(" ")[0] + " "; cmp.focus(); }
    });
  });

  /* ---------- Compose ---------- */
  const composeForm = document.getElementById("compose");
  const composeInput = document.getElementById("composeInput");
  if (composeForm && composeInput) {
    composeForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = (composeInput.value || "").trim();
      if (!text) return;
      const list = document.querySelector("main") || document.body;
      const card = buildPostCard({
        id:       "post-loc-" + Date.now(),
        avatar:   "👽",
        name:     "You",
        tag:      "• ALIEN",
        time:     "just now",
        body:     text
      });
      const firstCard = list.querySelector(".card");
      if (firstCard) list.insertBefore(card, firstCard);
      else           list.appendChild(card);
      composeInput.value = "";
      hydrateCard(card);
    });
  }

  function buildPostCard({ id, avatar, name, tag, time, body }) {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.id = id;
    card.innerHTML = `
      <div class="card-head">
        <div class="u-avatar">${escapeHtml(avatar)}</div>
        <div>
          <div class="u-name">${escapeHtml(name)} <span class="u-tag">${escapeHtml(tag)}</span></div>
          <div class="u-time">${escapeHtml(time)}</div>
        </div>
        <button class="follow" type="button">Follow</button>
      </div>
      <p class="card-body">${escapeHtml(body)}</p>
      <div class="card-actions">
        <button class="act" type="button" data-action="like">❤️ <span class="num">0</span></button>
        <button class="act" type="button" data-action="comment">💬 <span class="num">0</span></button>
        <button class="act" type="button" data-action="share">↗️ <span class="num">0</span></button>
      </div>
    `;
    return card;
  }

  function hydrateCard(card) {
    card.querySelectorAll(".act").forEach(btn => {
      btn.addEventListener("click", () => {
        if (btn.dataset.action === "like") {
          btn.classList.toggle("liked");
          const n = btn.querySelector(".num");
          if (n) {
            let v = parseCompact(n.textContent);
            v = btn.classList.contains("liked") ? v + 1 : Math.max(0, v - 1);
            n.textContent = formatCompact(v);
          }
        }
        else if (btn.dataset.action === "share") {
          try { navigator.clipboard.writeText(window.location.href); btn.classList.add("liked"); setTimeout(()=>btn.classList.remove("liked"), 800); } catch {}
        }
      });
    });
    card.querySelector(".follow").addEventListener("click", (e) => {
      e.currentTarget.classList.toggle("on");
    });
  }

  /* ---------- helpers ---------- */
  function parseCompact(s) {
    if (!s) return 0;
    const t = String(s).trim();
    const m = t.match(/^([\d.]+)\s*([KMB])?$/i);
    if (!m) return parseInt(t, 10) || 0;
    const num = parseFloat(m[1]);
    switch ((m[2] || "").toUpperCase()) {
      case "K": return Math.round(num * 1000);
      case "M": return Math.round(num * 1_000_000);
      case "B": return Math.round(num * 1_000_000_000);
      default: return Math.round(num);
    }
  }
  function formatCompact(n) {
    if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1).replace(/\.0$/, "") + "B";
    if (n >= 1_000_000)     return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1_000)         return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
    return String(n);
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
})();
