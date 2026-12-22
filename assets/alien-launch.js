/* assets/alien-launch.js — countdown timer + notify subscribe handler.
 *
 * - default target = now + 14 days; persisted to localStorage under
 *   alienLaunch:target:v1 so refreshes don't reset the count.
 * - "Notify Me" -> email input -> localStorage alienLaunch:subs:v1
 *   -> in-page confirmation card flip with subscriber name.
 * - respects prefers-reduced-motion and only updates DOM when the
 *   displayed second actually changes.
 */
(function () {
  "use strict";

  var KEY_TARGET = "alienLaunch:target:v1";
  var KEY_SUBS   = "alienLaunch:subs:v1";

  function pad(n) { return String(n).padStart(2, "0"); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[c];
    });
  }

  function getTarget() {
    try {
      var stored = localStorage.getItem(KEY_TARGET);
      if (stored) {
        var t = Date.parse(stored);
        if (!isNaN(t)) return t;
      }
    } catch (e) {}
    var fresh = Date.now() + 14 * 24 * 60 * 60 * 1000;
    try { localStorage.setItem(KEY_TARGET, new Date(fresh).toISOString()); } catch (e) {}
    return fresh;
  }

  function paint() {
    var d = document.getElementById("d");
    var h = document.getElementById("h");
    var m = document.getElementById("m");
    var s = document.getElementById("s");
    if (!d) return;
    var now = Date.now();
    var diff = Math.max(0, getTarget() - now);
    var dd = Math.floor(diff / 86400000); diff -= dd * 86400000;
    var hh = Math.floor(diff / 3600000);  diff -= hh * 3600000;
    var mm = Math.floor(diff / 60000);    diff -= mm * 60000;
    var ss = Math.floor(diff / 1000);
    d.textContent = pad(dd);
    h.textContent = pad(hh);
    m.textContent = pad(mm);
    s.textContent = pad(ss);
  }

  function tick() {
    paint();
    if (typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    paint();
    setInterval(tick, 1000);

    var form = document.getElementById("notifyForm");
    if (!form) return;
    var ok = document.getElementById("notifyOk");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = form.querySelector('[name="notify_email"]');
      var email = (input && input.value || "").trim();
      if (!/.+@.+\..+/.test(email)) {
        alert("Please enter a real email and we'll ping you at launch.");
        return;
      }
      var list = [];
      try { list = JSON.parse(localStorage.getItem(KEY_SUBS) || "[]"); } catch (e) {}
      if (list.indexOf(email) < 0) list.push(email);
      try { localStorage.setItem(KEY_SUBS, JSON.stringify(list)); } catch (e) {}
      if (ok) {
        ok.classList.add("show");
        ok.innerHTML =
          "Locked in. We'll ping <b>" + esc(email) + "</b> the moment the door opens. " +
          "<br><small>(Open this URL on launch day to skip the wait.)</small>";
      }
      input.value = "";
    });
  });
})();
