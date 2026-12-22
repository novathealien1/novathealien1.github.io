/* assets/alien-map.js — SVG-canvas travel-tracker.
 *
 * Renders a flat US-ish projection (lat/lng -> x/y rectangle),
 * plots one trail per agent (color = leg band), powers the side
 * user-row selector, the per-agent travel report and the live
 * log tail. Self-contained — drops alongside alien-map.html.
 *
 * Re-implements the haversine + band thresholds from
 * assets/travel-hunt.js so the engine stays in one place per page.
 */
(function () {
  "use strict";

  function toRad(d) { return d * Math.PI / 180; }
  function hav(a, b, c, d) {
    var la1 = toRad(a), lo1 = toRad(b), la2 = toRad(c), lo2 = toRad(d);
    var dl = la2 - la1, dn = lo2 - lo1;
    var x = Math.sin(dl / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dn / 2) ** 2;
    return 3958.8 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  var SELECTED = "zorp"; // overwritten in entry from Object.keys(AGENTS)[0] if present
  function mph(prev, curr) {
    var p = new Date(prev.ts.replace(" ", "T"));
    var c = new Date(curr.ts.replace(" ", "T"));
    var hr = (c - p) / 3.6e6;
    var dist = hav(prev.lat, prev.lng, curr.lat, curr.lng);
    return { dist: dist, mph: hr > 0 ? dist / hr : Infinity, hr: hr };
  }
  function classify(prev, curr) {
    var x = mph(prev, curr);
    if (x.mph > 600) return { band: "RED",    text: "moved " + Math.round(x.dist) + " mi in " + x.hr.toFixed(1) + " hr — impossible. flagged." };
    if (x.mph > 80)  return { band: "YELLOW", text: Math.round(x.dist) + " mi in " + x.hr.toFixed(1) + " hr — traveler detected." };
    return                  { band: "GREEN",  text: Math.round(x.dist) + " mi in " + x.hr.toFixed(1) + " hr — all normal." };
  }

  // ---- fake location DB (replace with your backend) ----
  var AGENTS = {
    "nova": {
      name: "Nova-7",   color: "green",
      trail: [
        { lat: 40.10, lng: -80.01, city: "Bentleyville, PA",   ssid: "HomeWiFi",    ts: "2026-12-15 08:12", status: "green" },
        { lat: 40.44, lng: -79.99, city: "Pittsburgh, PA",     ssid: "Starbucks",   ts: "2026-12-15 11:40", status: "green" },
        { lat: 40.69, lng: -79.95, city: "Greensburg, PA",     ts: "2026-12-15 14:22", status: "green" }
      ]
    },
    "jax": {
      name: "JAX",       color: "yellow",
      trail: [
        { lat: 28.54, lng: -81.38, city: "Orlando, FL",        ssid: "MCO-Free",    ts: "2026-12-15 06:11", status: "green" },
        { lat: 30.33, lng: -81.66, city: "Jacksonville, FL",   ssid: "JAX-Airport", ts: "2026-12-15 12:45", status: "green" },
        { lat: 33.75, lng: -84.39, city: "Atlanta, GA",        ssid: "ATL-Boingo",  ts: "2026-12-15 18:05", status: "yellow" }
      ]
    },
    "aln9": {
      name: "ALN-9",     color: "red",
      trail: [
        { lat: 47.61, lng: -122.33, city: "Seattle, WA",       ssid: "SeaTac-WiFi", ts: "2026-12-15 09:30", status: "green" },
        { lat: 40.71, lng: -74.00,  city: "New York, NY",      ssid: "JFK-Boingo",  ts: "2026-12-15 13:55", status: "yellow" },
        { lat: 25.79, lng: -80.22,  city: "Miami, FL",         ssid: "MIA-Free",    ts: "2026-12-15 19:01", status: "red" }
      ]
    },
    "bugoff": {
      name: "BUG-OFF",   color: "green",
      trail: [
        { lat: 34.05, lng: -118.24, city: "Los Angeles, CA",   ssid: "LAX-WiFi",    ts: "2026-12-15 07:14", status: "green" },
        { lat: 33.94, lng: -118.40, city: "Inglewood, CA",     ssid: "SoFi-Stadium",ts: "2026-12-15 10:10", status: "green" },
        { lat: 33.68, lng: -117.85, city: "Irvine, CA",        ssid: "UCI-Campus",  ts: "2026-12-15 14:48", status: "green" }
      ]
    }
  };

  // ---- projection: contiguous US flat rectangle ----
  //   lat in [24.5..49]  -> y in [10..510]
  //   lng in [-125..-66] -> x in [10..790]
  function project(lat, lng) {
    var x = 10 + ((lng - (-125)) / (-66 - (-125))) * 780;
    var y = 10 + ((49 - lat) / (49 - 24.5)) * 500;
    return { x: x, y: y };
  }

  // ---- renderers ----
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function safeId(s) { return String(s).replace(/[^a-z0-9_-]/gi, ""); }

  function drawGrid(svg) {
    var frag = "";
    for (var x = 0; x <= 8; x++) {
      var px = 10 + x * 97.5;
      frag += '<line class="gridline" x1="' + px + '" y1="10" x2="' + px + '" y2="510"/>';
    }
    for (var y = 0; y <= 5; y++) {
      var py = 10 + y * 100;
      frag += '<line class="gridline" x1="10" y1="' + py + '" x2="790" y2="' + py + '"/>';
    }
    return frag;
  }

  function drawAgents(svgContent, activeKey) {
    Object.keys(AGENTS).forEach(function (key) {
      var a = AGENTS[key];
      var idAttr = 'data-id="' + safeId(key) + '"';
      // trails first
      for (var i = 1; i < a.trail.length; i++) {
        var p1 = project(a.trail[i - 1].lat, a.trail[i - 1].lng);
        var p2 = project(a.trail[i].lat, a.trail[i].lng);
        var cls = classify(a.trail[i - 1], a.trail[i]).band.toLowerCase();
        var dim = (key !== activeKey) ? " dim" : "";
        svgContent.push(
          '<path class="trail ' + cls + dim + '" d="M ' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1) +
          ' L ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1) + '"/>'
        );
      }
      // pins
      a.trail.forEach(function (p, idx) {
        var pt = project(p.lat, p.lng);
        var pinCls = "pin " + (p.status || "green");
        svgContent.push(
          '<g ' + idAttr + ' class="pin-grp"' + (key === activeKey ? ' data-active="1"' : '') + '>' +
            '<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="9" class="ring ' + (p.status === 'red' ? 'red' : '') + '"/>' +
            '<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="5"        class="' + pinCls + '">' +
              '<title>' + escapeHtml(a.name + ' · ' + p.city + ' · ' + p.ts) + '</title>' +
            '</circle>' +
            (key === activeKey ? ('<text class="pin-label" x="' + (pt.x + 10).toFixed(1) + '" y="' + (pt.y + 4).toFixed(1) + '">' + idx + '</text>') : '') +
          '</g>'
        );
      });
    });
  }

  function worstBand(a) {
    // matches the user's renderFleet semantics:
    //   any p.status === "red"        -> "r"
    //   agent.color === "yellow"      -> "y"
    //                                 -> "g"
    var hasRed = false;
    for (var i = 0; i < a.trail.length; i++) {
      if (a.trail[i].status === "red") { hasRed = true; break; }
    }
    if (hasRed) return "r";
    if (a.color === "yellow") return "y";
    return "g";
  }

  // direct (great-circle) distance between first and last point
  function dist(lat1, lng1, lat2, lng2) {
    return hav(lat1, lng1, lat2, lng2);
  }

  // cumulative miles for the whole trail (matches what the
  // user's renderFleet *would* compute if their snippet used it).
  function totalMiles(a) {
    var sum = 0;
    for (var i = 1; i < a.trail.length; i++) {
      sum += hav(a.trail[i - 1].lat, a.trail[i - 1].lng,
                 a.trail[i].lat,     a.trail[i].lng);
    }
    return sum;
  }

  // stub the user references but never defined; no-op for now
  function evaluateTrail(/* trail */) {}

  function paintFleet(root, activeKey) {
    var keys = Object.keys(AGENTS);
    var html = keys.map(function (k) {
      var a = AGENTS[k];
      var trail = a.trail;
      var first = trail[0];
      var last  = trail[trail.length - 1];
      var hasRed = false;
      for (var i = 0; i < trail.length; i++) if (trail[i].status === "red") { hasRed = true; break; }
      var miles = trail.length >= 2 ? dist(first.lat, first.lng, last.lat, last.lng) : 0;
      var dot = hasRed ? "r" : (a.color === "yellow" ? "y" : "g");
      var label = hasRed ? "🚨 spoofed"
                : (a.color === "yellow" ? "⚠️ traveling" : "steady");

      return '<div class="card ' + (k === activeKey ? 'active' : '') + '" data-id="' + safeId(k) + '">' +
        '<div class="f-name">' + escapeHtml(a.name) + ' <span class="dot ' + dot + '"></span></div>' +
        '<div class="f-miles">' + Math.round(miles).toLocaleString() +
          '<span style="font-size:12px;color:#7fb5aa;"> mi</span></div>' +
        '<div class="f-sub">' + label + ' · ' + trail.length + ' pts</div>' +
      '</div>';
    }).join("");
    root.innerHTML = html;
  }

  function applyActiveHighlight(activeKey) {
    document.querySelectorAll(".fleet .card").forEach(function (c) {
      c.classList.toggle("active", c.getAttribute("data-id") === activeKey);
    });
  }

  function paintUsers(rowsRoot) {
    var html = Object.keys(AGENTS).map(function (key) {
      var a = AGENTS[key];
      var last = a.trail[a.trail.length - 1];
      return '<div class="user-row" data-id="' + safeId(key) + '">' +
        '<div class="avatar">' + a.name.slice(0, 1) + '</div>' +
        '<div>' +
          '<div class="name">' + escapeHtml(a.name) + '</div>' +
          '<div class="status">' + escapeHtml(last.city) + ' · ' + escapeHtml(last.ts) + '</div>' +
        '</div>' +
      '</div>';
    }).join("");
    rowsRoot.innerHTML = html;
  }

  function paintReport(activeKey) {
    var a = AGENTS[activeKey];
    if (!a) return;
    var html = '';
    for (var i = 1; i < a.trail.length; i++) {
      var c = classify(a.trail[i - 1], a.trail[i]);
      var cls = c.band === "RED" ? "r" : c.band === "YELLOW" ? "y" : "g";
      html += '<div class="stat">' +
        '<span class="k">' + escapeHtml(a.trail[i - 1].city) + ' → ' + escapeHtml(a.trail[i].city) + '</span>' +
        '<span class="v ' + cls + '">' + c.band + '</span>' +
      '</div>';
      html += '<div class="stat" style="border-bottom-style:dotted">' +
        '<span class="k">&nbsp;</span>' +
        '<span class="v ' + cls + '">' + escapeHtml(c.text) + '</span>' +
      '</div>';
    }
    if (a.trail.length === 1) {
      html = '<div class="stat"><span class="k">Status</span><span class="v g">Single ping — no travel evidence</span></div>';
    }
    document.getElementById("report").innerHTML = html;
    document.getElementById("banner").classList.toggle("show",
      Object.keys(AGENTS).some(function (k) {
        return AGENTS[k].trail.length > 1 && (function () {
          for (var i = 1; i < AGENTS[k].trail.length; i++) {
            if (classify(AGENTS[k].trail[i - 1], AGENTS[k].trail[i]).band === "RED") return true;
          }
          return false;
        })();
      })
    );
  }

  function paintLog() {
    var rows = [];
    Object.keys(AGENTS).forEach(function (k) {
      var a = AGENTS[k];
      for (var i = 1; i < a.trail.length; i++) {
        var c = classify(a.trail[i - 1], a.trail[i]);
        rows.push({ ts: a.trail[i].ts, name: a.name, city: a.trail[i].city, text: c.text, band: c.band });
      }
    });
    rows.sort(function (a, b) { return b.ts.localeCompare(a.ts); });
    var html = rows.slice(0, 30).map(function (r) {
      var cls = r.band === "RED" ? "r" : r.band === "YELLOW" ? "y" : "g";
      return '<div><span class="ts">' + escapeHtml(r.ts) + '</span> ' +
             '<span style="color:#bfe8e0">' + escapeHtml(r.name) + '</span> @ ' +
             escapeHtml(r.city) + ' — <span class="' + cls + '">' + escapeHtml(r.text) + '</span></div>';
    }).join("");
    document.getElementById("log").innerHTML = html;
  }

  function paint(activeKey) {
    var svg = document.getElementById("svg");
    if (!svg) return;
    var content = [];
    content.push('<rect x="10" y="10" width="780" height="500" fill="rgba(15,40,33,.6)" stroke="#0e3d34" rx="6"/>');
    content.push(drawGrid());
    drawAgents(content, activeKey);
    svg.innerHTML = content.join("");
    paintReport(activeKey);
    document.querySelectorAll(".user-row").forEach(function (row) {
      row.classList.toggle("active", row.getAttribute("data-id") === activeKey);
    });
    document.querySelectorAll("svg .trail").forEach(function (t) {
      t.classList.remove("dim");
    });
    Object.keys(AGENTS).forEach(function (k) {
      if (k === activeKey) return;
      var id = safeId(k);
      svg.querySelectorAll('[data-id="' + id + '"] .trail').forEach(function (t) { t.classList.add("dim"); });
    });
  }

  // ---- aliases matching the user's selected()/renderX() sketch ----
  // Anything that calls renderFleet() / renderUsers() / renderReport()
  // / buildGraph() / select() lands on the same single-source-of-truth
  // renderer (paint), so the snippet is a drop-in.
  function renderFleet() { paintFleet(document.getElementById("fleet"), SELECTED); }
  function renderUsers() {
    paintUsers(document.getElementById("userList"));
    applyActiveHighlight(SELECTED);
  }
  function renderReport() { paintReport(SELECTED); paintLog(); }
  function buildGraph(agent) { paint(SELECTED); }

  // single-target render dispatcher — re-renders every panel
  // in one cycle, matching the snippet's
  //   select(id):
  //     selected = id; buildGraph(); renderReport(); renderUsers(); renderFleet();
  function select(id) {
    if (!AGENTS[id]) return;
    SELECTED = id;
    buildGraph(AGENTS[id]);
    renderReport();
    renderUsers();
    renderFleet();
  }

  // ---- toasts ----
  // Two flavors:
  //   ask(title, msg, {onYes, onNo})   -> confirmation (red border)
  //   info(title, msg, autohideMs?)    -> informational (.auto class)
  // Auto-stack at top-right; both APIs return a remove() fn.
  function makeToast(html, opts) {
    opts = opts || {};
    var root = document.getElementById("toasts");
    if (!root) return function () {};
    var node = document.createElement("div");
    node.className = "toast" + (opts.auto ? " auto" : "");
    node.innerHTML = html;
    root.appendChild(node);
    return function remove() { if (node.parentNode) node.parentNode.removeChild(node); };
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[c];
    });
  }

  function ask(title, msg, opts) {
    opts = opts || {};
    var html =
      '<div class="t-head"><div class="t-title">' + esc(title) + '</div></div>' +
      '<div class="t-msg">' + esc(msg) + '</div>' +
      '<div class="t-actions">' +
        '<button class="btn yes"   data-act="y">Yes</button>' +
        '<button class="btn no"    data-act="n">No</button>' +
        '<button class="btn close" data-act="c">Close</button>' +
      '</div>';
    var remove = makeToast(html, { auto: false });
    function on(e) {
      var act = e.target.getAttribute("data-act");
      if (act === "y") { try { opts.onYes && opts.onYes(); } catch(_) {} remove(); }
      else if (act === "n") { try { opts.onNo && opts.onNo(); } catch(_) {} remove(); }
      else if (act === "c") { remove(); }
    }
    var node = root().lastChild;
    node.addEventListener("click", on);
    return remove;
  }

  function root() { return document.getElementById("toasts"); }

  function info(title, msg, autohideMs) {
    var html =
      '<div class="t-head"><div class="t-title">' + esc(title) + '</div></div>' +
      '<div class="t-msg">' + esc(msg) + '</div>';
    var remove = makeToast(html, { auto: true });
    if (autohideMs && autohideMs > 0) {
      setTimeout(remove, autohideMs);
    }
    return remove;
  }

  // ---- entry ----
  document.addEventListener("DOMContentLoaded", function () {
    SELECTED = Object.keys(AGENTS)[0];
    var banner = "🛰️ " + Object.keys(AGENTS).length + " agents tracked";
    var b = document.querySelector("header.hdr .badge");
    if (b) b.innerHTML = banner;

    // Match the snippet's bottom-of-file:
    //   renderUsers();
    //   renderFleet();
    //   select("zorp");   <- first key as bootstrap
    renderUsers();
    renderFleet();
    paint(SELECTED);
    renderReport();
    select(SELECTED);

    // demo / signal: drop a confirmation toast when ALN-9's red pin is hit
    document.querySelectorAll(".pin-grp[data-id='aln9'] .pin").forEach(function (p) {
      p.addEventListener("click", function () {
        ask("Spoofed GPS?", "ALN-9 said it was in Miami but the timing math says no. Lock the agent?",
          {
            onYes: function () { info("Locked", "ALN-9 account frozen pending review.", 3500); },
            onNo:  function () { info("Released", "ALN-9 allowed to keep moving.", 3500); }
          }
        );
      });
    });
    // info toast on every selection (auto-class, keeps panel alive)
    var _lastSelectedNote = null;
    var _origSelect = select;
    select = function (id) {
      _origSelect(id);
      var a = AGENTS[id];
      if (a) {
        if (_lastSelectedNote) _lastSelectedNote();
        _lastSelectedNote = info("Selected " + a.name,
          "Last seen " + a.trail[a.trail.length - 1].city + " · " + a.trail.length + " pts", 2400);
      }
    };

    document.getElementById("fleet").addEventListener("click", function (e) {
      var card = e.target.closest(".card");
      if (!card) return;
      select(card.getAttribute("data-id"));
    });
    document.getElementById("userList").addEventListener("click", function (e) {
      var row = e.target.closest(".user-row");
      if (!row) return;
      select(row.getAttribute("data-id"));
    });
    svg.addEventListener("click", function (e) {
      var grp = e.target.closest && e.target.closest(".pin-grp");
      if (!grp) return;
      select(grp.getAttribute("data-id"));
    });
  });
})();
