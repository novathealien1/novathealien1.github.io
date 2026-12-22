/* assets/codex-bricks.js — chapter-page behavior shared by
 * every file under /codex-bricks/. Right now it's just the
 * Alaska Data Center "Deploy the Brick" toggler.
 */
(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("btnDeploy");
    var dlg = document.getElementById("ardc-deploy");
    if (btn && dlg) {
      btn.addEventListener("click", function () {
        var open = !dlg.hasAttribute("hidden") && dlg.style.display !== "none";
        if (open) {
          dlg.setAttribute("hidden", "");
        } else {
          dlg.removeAttribute("hidden");
          dlg.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }
  });
})();
