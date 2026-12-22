/* assets/brick-08.js — Join-the-Empire form handler.
 * Validates name + email + handle, persists the signup to
 * localStorage under alienJoin:v1, and shows the in-page
 * confirmation card on submit.
 */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("joinForm");
    var ok   = document.getElementById("joinOk");
    if (!form) return;
    var KEY = "alienJoin:v1";

    // repopulate from last submission so a refresh feels sticky
    try {
      var prior = JSON.parse(localStorage.getItem(KEY) || "null");
      if (prior) {
        form.querySelector('[name="name"]').value    = prior.name    || "";
        form.querySelector('[name="email"]').value   = prior.email   || "";
        form.querySelector('[name="handle"]').value  = prior.handle  || "";
      }
    } catch (e) {}

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name    = (form.querySelector('[name="name"]').value    || "").trim();
      var email   = (form.querySelector('[name="email"]').value   || "").trim();
      var handle  = (form.querySelector('[name="handle"]').value  || "").trim();
      var valid = name.length >= 2 && /.+@.+\..+/.test(email) && /^@[a-z0-9_-]{2,32}$/i.test(handle);
      if (!valid) {
        alert("Please enter your name, a real email, and a handle starting with @ (2-32 chars).");
        return;
      }
      try {
        localStorage.setItem(KEY, JSON.stringify({
          name: name, email: email, handle: handle,
          ts: new Date().toISOString()
        }));
      } catch (e) {}

      if (ok) {
        ok.classList.add("show");
        ok.innerHTML = "<b>" + escape(name) + "</b> (" + escape(handle) +
          ") — you're in. We just queued the welcome packet for " +
          escape(email) + ". Nova AI will check in within 24 hrs. 🚀";
      }
      // Reset the password-ish field (handle) so the prefill above
      // is the only echo back; keep the greeting visible.
      form.querySelector('[name="handle"]').value = "";
    });

    function escape(s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[c];
      });
    }
  });
})();
