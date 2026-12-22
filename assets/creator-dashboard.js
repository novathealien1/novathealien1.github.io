/* assets/creator-dashboard.js
 *
 * Creator Dashboard. Numbers live in localStorage under
 * alienCreatorDashboard:v1 so the snapshot persists across
 * reloads on the same browser. Goals are repaintable:
 *   - the @handle echoes from alienJoin:v1 if present,
 *   - Nova's strip exposes two nudge buttons (-1K / +1K) that
 *     bump the recorded views and repaint the goal bar.
 *   - prefers-reduced-motion guard wraps the bar transition.
 */
(function () {
  "use strict";

  var KEY = "alienCreatorDashboard:v1";
  var DEFAULT = {
    handle: "@your-alien-name",
    totalViews: 63240,
    earnings: 312.80,
    videos: 24,
    reviews: 2,
    subs: 1820,
    subsWeek: 47,
    viewGoal: 100000,
    topVideoViews: 48110,
    topVideoEarnings: 240.55,
    topVideoTitle: "The Shut Down Story"
  };

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || "null");
      if (raw && typeof raw === "object") {
        // shallow merge with defaults so any new fields survive upgrades
        return Object.assign({}, DEFAULT, raw);
      }
    } catch (e) {}
    return Object.assign({}, DEFAULT);
  }
  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function paint(state) {
    var $ = function (sel) { return document.querySelector(sel); };

    var handleEl = document.querySelector(".user");
    if (handleEl) handleEl.lastChild && (handleEl.lastChild.nodeValue = " " + state.handle);

    var k = $("[data-kpi='views'] .val");
    if (k) k.textContent = state.totalViews.toLocaleString();
    var k2 = $("[data-kpi='views'] .sub");
    if (k2) {
      // simple "today" pulse: 8% baseline, scales gently with totalViews
      var pct = state.totalViews > 63240 ? "+9% today" : "+8% today";
      k2.textContent = pct;
    }
    var ke = $("[data-kpi='earnings'] .val");
    if (ke) ke.textContent = "$" + state.earnings.toFixed(2);
    var ks = $("[data-kpi='videos'] .val");
    if (ks) ks.textContent = state.videos.toLocaleString();
    var ksub = $("[data-kpi='videos'] .sub");
    if (ksub) ksub.textContent = state.reviews + " in review";
    var ka = $("[data-kpi='subs'] .val");
    if (ka) ka.textContent = state.subs.toLocaleString();
    var kas = $("[data-kpi='subs'] .sub");
    if (kas) kas.textContent = "+" + state.subsWeek + " this week";

    // goal bar
    var pct = Math.min(100, (state.totalViews / state.viewGoal) * 100);
    var goalNum = document.querySelector(".goal .num");
    if (goalNum) goalNum.textContent = (state.totalViews / 1000).toFixed(1) + "K";
    var goalBar = document.querySelector(".goal .bar i");
    if (goalBar) goalBar.style.width = pct.toFixed(2) + "%";
    var goalDesc = document.querySelector(".goal p");
    if (goalDesc) {
      goalDesc.innerHTML = "<b>Almost to your money moment!</b> Hit " +
        (state.viewGoal / 1000) + "K views and the payout unlocks. You're " +
        Math.round(pct) + "% of the way there — keep posting, alien. 💸";
    }
    var goalSoon = document.querySelector(".goal .soon");
    if (goalSoon) {
      var left = Math.max(0, state.viewGoal - state.totalViews);
      goalSoon.textContent = (left / 1000).toFixed(1).replace(/\.0$/, "") + "K TO GO";
    }

    // top video row reflects state
    var rows = document.querySelectorAll("#earn .row");
    if (rows.length >= 1) {
      rows[0].innerHTML = '<div class="t"><b>🔥 Top Video</b> · "' +
        esc(state.topVideoTitle) + '"</div><div class="m">' +
        state.topVideoViews.toLocaleString() + ' views · $' +
        state.topVideoEarnings.toFixed(2) + '</div>';
    }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[c];
    });
  }

  function repaint() { paint(state); }

  var state = load();

  // pull handle in from the join form if present
  try {
    var joinRaw = JSON.parse(localStorage.getItem("alienJoin:v1") || "null");
    if (joinRaw && joinRaw.handle) state.handle = joinRaw.handle;
  } catch (e) {}

  save(state);

  document.addEventListener("DOMContentLoaded", function () {
    paint(state);

    var minus = document.getElementById("btnDown");
    var plus  = document.getElementById("btnUp");
    function bump(delta) {
      state.totalViews = Math.max(0, state.totalViews + delta);
      // earnings follow views at ~$4.96 per 1K, so -1K or +1K shifts the wallet
      var dollarShift = delta * 4.96;
      state.earnings    = Math.max(0, state.earnings + dollarShift);
      state.topVideoViews = Math.max(0, state.topVideoViews + Math.round(delta * 0.8));
      state.topVideoEarnings = Math.max(0, state.topVideoEarnings + dollarShift * 0.8);
      save(state);
      paint(state);
    }
    if (minus) minus.addEventListener("click", function () { bump(-1000); });
    if (plus)  plus.addEventListener("click",  function () { bump(+1000); });
  });
})();
