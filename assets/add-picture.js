/* add-picture.js — drop zone / file picker / preview / Use & Skip
 *
 * Reads the user's chosen image into a blob URL so the preview is
 * offline-resilient, persists the small PNG/JPEG data URL under
 * localStorage so a reload keeps the chosen portrait, and only
 * enables "Use My Picture" once a file has been read. Browser
 * strict-mode + minor drag-drop guards are handled so Safari lets
 * the click-bubbling fall through to the inline hidden input.
 */
(function () {
  "use strict";

  const drop   = document.getElementById("drop");
  const input  = document.getElementById("photo");
  const preview = document.getElementById("preview");
  const previewImg = document.getElementById("previewImg");
  const hint = drop && drop.querySelector(".hint");
  const clearBtn = document.getElementById("clearPhoto");
  const useBtn   = document.getElementById("usePhoto");
  const STORAGE_KEY = "alienFriendsNetwork:avatar:v1";

  if (!drop || !input || !preview || !previewImg) {
    console.warn("[add-picture] missing required DOM nodes, aborting init");
    return;
  }

  /* ---------- Hydration: show whatever the user picked last session ---------- */
  try {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) {
      previewImg.src = cached;
      showPreview();
    }
  } catch {}

  /* ---------- click → open file picker ---------- */
  drop.addEventListener("click", (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) return;
    input.click();
  });

  /* ---------- file chosen via the input or drag-drop ---------- */
  input.addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) loadFile(f);
  });
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    drop.classList.remove("over");
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) loadFile(f);
  });

  /* ---------- keyboard activation: Enter / Space ---------- */
  drop.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); }
  });

  /* ---------- clear ---------- */
  if (clearBtn) clearBtn.addEventListener("click", (e) => { e.stopPropagation(); clear(); });
  if (useBtn) useBtn.addEventListener("click", () => {
    if (!previewImg.src) return;
    try { localStorage.setItem("alienFriendsNetwork:avatarActive", "1"); } catch {}
    window.location.href = "/alien-and-friends.html";
  });

  /* ---------- helpers ---------- */
  function loadFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      previewImg.src = String(reader.result || "");
      try { localStorage.setItem(STORAGE_KEY, previewImg.src); } catch {}
      showPreview();
    };
    reader.onerror = () => console.warn("[add-picture] FileReader failed:", reader.error);
    reader.readAsDataURL(file);
  }
  function showPreview() {
    if (hint) hint.hidden = true;
    preview.hidden = false;
    if (useBtn) useBtn.disabled = false;
  }
  function clear() {
    previewImg.src = "";
    preview.hidden = true;
    if (hint) hint.hidden = false;
    if (useBtn) useBtn.disabled = true;
    input.value = "";
    try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem("alienFriendsNetwork:avatarActive"); } catch {}
  }
})();
