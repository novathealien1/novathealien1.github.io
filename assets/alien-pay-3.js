/* assets/alien-pay-3.js — three-card carousel + PIN hex send
 *
 * Runs on alien-pay-3.html. All state lives in localStorage so the
 * balances + history + PIN-trial-flood counter survive reloads. PIN
 * is hard-coded for the page demo and the keypad stops accepting
 * taps after 5 wrong attempts for a soft 30s cooldown.
 */
(function () {
  "use strict";

  const KEY_CARDS  = "alienpay3:cards:v1";
  const KEY_HIS    = "alienpay3:history:v1";
  const KEY_TRIALS = "alienpay3:trials:v1";
  const SOFT_BLOCK_MS = 30_000;
  const MAX_TRIALS = 5;
  const PIN = "1337";

  /* ---------- Seed ---------- */
  const seed = [
    { name: "CORE",  bal: 1000, no: "4271" },
    { name: "STACK", bal: 250,  no: "8803" },
    { name: "100K",  bal: 5000, no: "1000" }
  ];

  function loadCards() {
    try { const raw = JSON.parse(localStorage.getItem(KEY_CARDS) || "[]"); return raw.length === 3 ? raw : seed.slice(); }
    catch { return seed.slice(); }
  }
  function saveCards(c) { localStorage.setItem(KEY_CARDS, JSON.stringify(c)); }
  function loadHistory() { try { return JSON.parse(localStorage.getItem(KEY_HIS) || "[]"); } catch { return []; } }
  function saveHistory(h) { localStorage.setItem(KEY_HIS, JSON.stringify(h.slice(0, 6))); }
  function loadTrials() { try { return JSON.parse(localStorage.getItem(KEY_TRIALS) || "null"); } catch { return null; } }
  function saveTrials(t) { localStorage.setItem(KEY_TRIALS, JSON.stringify(t)); }

  const cards = loadCards();
  const history = loadHistory();
  let current = 0;
  let pending = null;
  let pinEntry = "";
  let keypadBlockUntil = (loadTrials() && loadTrials().blockedUntil) || 0;

  /* ---------- DOM ---------- */
  const $ = (id) => document.getElementById(id);
  const cardsEl  = document.querySelectorAll(".card .amount");
  const track    = $("track");
  const dotsBox  = $("dots");
  const amt      = $("amt");
  const payBtn   = $("payBtn");
  const toast    = $("toast");
  const lock     = $("lock");
  const pinbox   = $("pinbox");
  const keypad   = $("keypad");
  const err      = $("err");
  const hisList  = $("hisList");

  cards.forEach((c, i) =>
    cardsEl[i].textContent = "$" + c.bal.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","));

  /* ---------- Carousel ---------- */
  cards.forEach((_, i) => {
    const d = document.createElement("i"); if (i === 0) d.className = "on"; dotsBox.appendChild(d);
  });
  const dotEls = dotsBox.querySelectorAll("i");
  function slide(i) {
    current = (i + cards.length) % cards.length;
    track.style.transform = "translateX(-" + (current * 100) + "%)";
    dotEls.forEach((d, j) => d.classList.toggle("on", j === current));
  }
  // Mouse-drag fallback so desktops can navigate the carousel without
  // a touch device; touchstart/touchend handlers below still work on
  // mobile.
  let touchX = 0, mouseX = 0, dragging = false;
  track.parentElement.addEventListener("touchstart", (e) => { touchX = (e.touches && e.touches[0].clientX) || 0; });
  track.parentElement.addEventListener("touchend", (e) => {
    const dx = (e.changedTouches && e.changedTouches[0].clientX - touchX) || 0;
    if (Math.abs(dx) > 40) slide(current + (dx < 0 ? 1 : -1));
  });
  track.parentElement.addEventListener("mousedown", (e) => { dragging = true; mouseX = e.clientX; e.preventDefault && e.preventDefault(); });
  window.addEventListener("mouseup", (e) => {
    if (!dragging) return;
    const dx = e.clientX - mouseX;
    if (Math.abs(dx) > 50) slide(current + (dx < 0 ? 1 : -1));
    dragging = false;
  });
  // Click on a dot jumps to that card.
  dotsBox.addEventListener("click", (e) => {
    const t = e.target;
    if (t && t.tagName === "I") {
      const idx = Array.prototype.indexOf.call(dotEls, t);
      if (idx >= 0) slide(idx);
    }
  });

  /* ---------- Keypad ---------- */
  ["1","2","3","4","5","6","7","8","9","⌫","0","✓"].forEach((k) => {
    const b = document.createElement("button");
    b.className = "key";
    b.textContent = k;
    b.setAttribute("aria-label", k === "⌫" ? "delete" : k === "✓" ? "confirm" : ("digit " + k));
    b.addEventListener("click", (e) => { e.stopPropagation(); press(k); });
    // Prevents the parent lock overlay from swallowing mousedown →
    // bubble-induced re-renders.
    b.addEventListener("mousedown", (e) => e.stopPropagation());
    keypad.appendChild(b);
  });
  function press(k) {
    if (Date.now() < keypadBlockUntil) { err.textContent = "Too many tries · cool down"; return; }
    err.textContent = "";
    if (k === "⌫") pinEntry = pinEntry.slice(0, -1);
    else if (k === "✓") { verify(); return; }
    else if (pinEntry.length < 4) pinEntry += k;
    renderPins();
    if (pinEntry.length === 4) setTimeout(verify, 180);
  }
  function renderPins() {
    pinbox.querySelectorAll("span").forEach((s, i) => s.classList.toggle("fill", i < pinEntry.length));
  }
  function verify() {
    if (pinEntry === PIN) {
      saveTrials(null);
      completePay();
      lock.classList.remove("show");
      pinEntry = "";
      renderPins();
      return;
    }
    err.textContent = "Wrong code 👽";
    pinEntry = "";
    renderPins();
    const cur = loadTrials() || { wrong: 0, blockedUntil: 0 };
    cur.wrong = (cur.wrong || 0) + 1;
    if (cur.wrong >= MAX_TRIALS) {
      cur.blockedUntil = Date.now() + SOFT_BLOCK_MS;
      err.textContent = "Locked for 30s · try again 👽";
    }
    saveTrials(cur);
  }

  /* ---------- Payment flow ---------- */
  payBtn.addEventListener("click", requestPay);
  payBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); requestPay(); }
  });
  // Prevent the click bubbling to lock if the user opens the lock first.
  function requestPay() {
    const v = parseFloat(amt.value);
    if (!Number.isFinite(v) || v <= 0) { showToast("Enter an amount first"); return; }
    if (v > cards[current].bal) { showToast("Insufficient funds 👽"); return; }
    pending = { value: v, cardIndex: current };
    pinEntry = "";
    renderPins();
    err.textContent = "";
    lock.classList.add("show");
  }
  function completePay() {
    if (!pending) return;
    const { value, cardIndex } = pending;
    pending = null;
    cards[cardIndex].bal = Math.round((cards[cardIndex].bal - value) * 100) / 100;
    cardsEl[cardIndex].textContent = "$" + cards[cardIndex].bal.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    saveCards(cards);
    history.unshift({ who: "Merchant ◈", amt: value, when: now() });
    saveHistory(history);
    renderHistory();
    showToast("Payment sent · $" + value.toFixed(2) + " ✓");
  }

  /* ---------- History ---------- */
  function now() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function renderHistory() {
    if (!history.length) {
      hisList.innerHTML = '<div class="empty">No transactions yet — go make moves 💀</div>';
      return;
    }
    hisList.innerHTML = history.map((h) => (
      '<div class="his-row">' +
        '<div><div class="who">' + escapeHtml(h.who) + '</div><div class="when">' + escapeHtml(h.when) + '</div></div>' +
        '<div class="amt out">-$' + Number(h.amt).toFixed(2) + '</div>' +
      '</div>'
    )).join("");
  }
  function showToast(m) {
    toast.textContent = m;
    toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("show"), 1800);
  }

  renderHistory();
  console.log("[alien-pay-3] Tech Alien session ready · PIN = 1337 only on the live demo");
})();
