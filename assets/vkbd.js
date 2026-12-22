/* assets/vkbd.js — Alien 2.0 virtual keyboard
 *
 * Mounts an on-screen keyboard inside an element identified by [data-vkbd].
 * Idle by default; flip the host's data-vkbd-state attribute (typed |
 * keys-down | waiting) to drive the animation. Designed to drop into
 * Code Composer Studio and Alien & Friends.
 *
 * Layouts:
 *   - "alpha"   : QWERTY rows + shift / space / numbers row toggle
 *   - "ext"     : QWERTY + symbol layer for code editing (used in CCS)
 * Keys emit "vkbd:key" CustomEvent on document with detail.key.
 */
(function (root) {
  const ALPHA = [
    ["q","w","e","r","t","y","u","i","o","p"],
    ["a","s","d","f","g","h","j","k","l"],
    ["Shift","z","x","c","v","b","n","m","Back"],
    ["123","Space",".","Enter","@" /* shrink | layout switch */
  ];
  const SYM = [
    ["1","2","3","4","5","6","7","8","9","0"],
    ["-","/",":",";","(",")","$","&","@"],
    ["Shift","\"",".",",","?","!","'","Back"],
    ["ABC","Space","+","=","Enter"]
  ];

  function build(host, opts) {
    opts = opts || {};
    const layout = opts.layout || "alpha";
    const rows = layout === "ext" ? [ALPHA[0], ALPHA[1], ALPHA[2], ["123","Tab","{","}","[","]","<",">","#","Enter"]] : (layout === "alpha" ? ALPHA : SYM);
    let shifted = false;
    host.classList.add("vkbd", "vkbd-" + layout);
    host.innerHTML = "";
    const render = () => {
      host.innerHTML = rows.map(row => {
        return '<div class="vkbd-row">' + row.map(k => {
          if (k === "Shift") return '<button type="button" class="vkbd-key vkbd-shift' + (shifted ? " on" : "") + '" data-key="Shift">⇧</button>';
          if (k === "Back") return '<button type="button" class="vkbd-key vkbd-back" data-key="Backspace">⌫</button>';
          if (k === "Enter") return '<button type="button" class="vkbd-key vkbd-enter" data-key="Enter">↵</button>';
          if (k === "Space") return '<button type="button" class="vkbd-key vkbd-space" data-key=" ">space</button>';
          if (k === "Tab") return '<button type="button" class="vkbd-key vkbd-tab" data-key="Tab">⇥</button>';
          if (k === "123" || k === "ABC") return '<button type="button" class="vkbd-key vkbd-layer" data-key="' + k + '">' + k + '</button>';
          const ch = shifted ? k.toUpperCase() : k;
          return '<button type="button" class="vkbd-key" data-key="' + ch + '">' + ch + '</button>';
        }).join("") + '</div>';
      }).join("");
      host.querySelectorAll(".vkbd-key").forEach(btn => {
        btn.addEventListener("click", e => {
          e.preventDefault();
          const k = btn.dataset.key;
          if (k === "Shift") { shifted = !shifted; render(); return; }
          if (k === "123") { build(host, Object.assign({}, opts, { layout: "sym" })); return; }
          if (k === "ABC") { build(host, Object.assign({}, opts, { layout: "alpha" })); return; }
          if (k === "Backspace" || k === "Enter" || k === "Tab" || k === " ") {
            document.dispatchEvent(new CustomEvent("vkbd:key", { detail: { key: k } }));
            return;
          }
          document.dispatchEvent(new CustomEvent("vkbd:key", { detail: { key: shifted ? k.toUpperCase() : k } }));
          if (shifted) { shifted = false; render(); }
        });
      });
    };
    render();
    host.dataset.vkbdState = "ready";
  }

  root.VKbd = { build };
})(window);
