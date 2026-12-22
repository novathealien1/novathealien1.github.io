/* assets/travel-hunt.js
 *
 * Wi-Fi session travel-hunter. Re-implements the Python
 * haversine + check_travel logic from the user's snippet
 * (RED >600 mph, YELLOW >80 mph, GREEN <=80 mph) entirely
 * client-side, so the page can score CSV rows in the browser
 * with no backend.
 *
 * Schema accepted (case-insensitive, order-independent):
 *   user_id | lat | lng | city | ssid | timestamp
 */
(function () {
  "use strict";

  // ---------- math ----------
  function toRad(d) { return d * Math.PI / 180; }
  function haversine(lat1, lng1, lat2, lng2) {
    var R = 3958.8; // miles
    var dLat = toRad(lat2 - lat1);
    var dLng = toRad(lng2 - lng1);
    var a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function mphOf(prev, curr) {
    var hr = (curr.ts - prev.ts) / 3.6e6;
    var dist = haversine(prev.lat, prev.lng, curr.lat, curr.lng);
    if (isNaN(hr) || hr <= 0) return { dist: NaN, mph: Infinity, hr: hr };
    return { dist: dist, mph: dist / hr, hr: hr };
  }

  function classify(prev, curr) {
    var x = mphOf(prev, curr);
    if (isNaN(x.mph))   return { band: "BLUE", text: "timestamp skew — skipped", dist: 0, hr: 0 };
    if (x.mph > 600)    return { band: "RED",    text: "moved " + Math.round(x.dist) + " mi in " + x.hr.toFixed(1) + " hr — impossible. flagged." };
    if (x.mph > 80)     return { band: "YELLOW", text: Math.round(x.dist) + " mi in " + x.hr.toFixed(1) + " hr — traveler detected." };
    return                    { band: "GREEN",  text: Math.round(x.dist) + " mi in " + x.hr.toFixed(1) + " hr — all normal." };
  }

  // ---------- csv parsing (basic, quote-aware) ----------
  function parseCsv(text) {
    var rows = [];
    var i = 0, N = text.length;
    var field = "", row = [], inQ = false;
    while (i < N) {
      var c = text[i];
      if (inQ) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
          inQ = false; i++; continue;
        }
        field += c; i++; continue;
      }
      if (c === '"') { inQ = true; i++; continue; }
      if (c === ',') { row.push(field); field = ""; i++; continue; }
      if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = "";
        if (row.length > 1 || row[0] !== "") rows.push(row);
        row = []; i++; continue;
      }
      field += c; i++;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    if (!rows.length) return [];
    var header = rows.shift().map(function (s) { return String(s).trim().toLowerCase(); });
    var idx = {};
    ["user_id", "lat", "lng", "city", "ssid", "timestamp"].forEach(function (k) {
      idx[k] = header.indexOf(k);
    });
    return rows.map(function (r) {
      var get = function (k) {
        var j = idx[k];
        return j >= 0 ? String(r[j] || "").trim() : "";
      };
      var lat = parseFloat(get("lat"));
      var lng = parseFloat(get("lng"));
      var ts = Date.parse(get("timestamp").replace(" ", "T"));
      return {
        user_id: get("user_id"),
        city:    get("city"),
        ssid:    get("ssid"),
        lat: isNaN(lat) ? null : lat,
        lng: isNaN(lng) ? null : lng,
        ts: isNaN(ts)  ? null : ts,
        raw: r.join(" | ")
      };
    }).filter(function (x) { return x.user_id; });
  }

  // ---------- analysis pipeline ----------
  function build(sessionByUser) {
    var legs = [];
    Object.keys(sessionByUser).sort().forEach(function (uid) {
      var rows = sessionByUser[uid].slice().sort(function (a, b) { return a.ts - b.ts; });
      for (var k = 1; k < rows.length; k++) {
        if (rows[k - 1].ts === null || rows[k].ts === null) {
          legs.push({ user_id: uid, prev: rows[k - 1], curr: rows[k], band: "BLUE",
                      text: "missing timestamp — can't compute" });
          continue;
        }
        if (rows[k - 1].lat === null || rows[k].lat === null) {
          legs.push({ user_id: uid, prev: rows[k - 1], curr: rows[k], band: "BLUE",
                      text: "missing coords — skipped" });
          continue;
        }
        var c = classify(rows[k - 1], rows[k]);
        legs.push({
          user_id: uid,
          prev: rows[k - 1],
          curr: rows[k],
          band: c.band,
          text: c.text
        });
      }
      if (rows.length === 1) {
        legs.push({ user_id: uid, prev: rows[0], curr: rows[0], band: "BLUE",
                    text: "single sighting — no travel evidence" });
      }
    });
    return legs;
  }

  // ---------- rendering ----------
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function fmtDate(ms) {
    if (!ms) return "—";
    return new Date(ms).toISOString().replace("T", " ").replace(/\..+Z$/, "Z");
  }

  function renderTable(legs) {
    var rows = legs.map(function (l) {
      return '<tr>' +
        '<td><span class="band band-' + l.band + '">' + l.band + '</span></td>' +
        '<td><code>' + escapeHtml(l.user_id) + '</code></td>' +
        '<td>' + escapeHtml(l.prev.city || "—") + '</td>' +
        '<td>' + escapeHtml(l.curr.city || "—") + '</td>' +
        '<td>' + fmtDate(l.prev.ts) + '</td>' +
        '<td>' + fmtDate(l.curr.ts) + '</td>' +
        '<td>' + escapeHtml(l.text) + '</td>' +
      '</tr>';
    }).join("");
    return '<table class="legs"><thead><tr>' +
      '<th>Band</th><th>User</th><th>From city</th><th>To city</th>' +
      '<th>Depart</th><th>Arrive</th><th>Note</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function renderSummary(sessionByUser, legs) {
    var users  = Object.keys(sessionByUser);
    var reds   = legs.filter(function (l) { return l.band === "RED"; }).length;
    var yellows = legs.filter(function (l) { return l.band === "YELLOW"; }).length;
    var greens = legs.filter(function (l) { return l.band === "GREEN"; }).length;
    var cities = {};
    users.forEach(function (u) {
      sessionByUser[u].forEach(function (r) {
        var k = (r.city || "—").trim();
        if (!k) return;
        cities[k] = (cities[k] || 0) + 1;
      });
    });
    var cityTop = Object.keys(cities).sort(function (a, b) { return cities[b] - cities[a]; }).slice(0, 8);
    var cityHtml = cityTop.map(function (c) {
      return '<li><code>' + escapeHtml(c) + '</code> <span class="count">' + cities[c] + '</span></li>';
    }).join("") || '<li class="muted">no city data</li>';
    return '<div class="leg-summary">' +
      '<div class="tile"><div class="tile-num">' + users.length + '</div><div class="tile-label">Users</div></div>' +
      '<div class="tile tile-red"><div class="tile-num">' + reds + '</div><div class="tile-label">Impossible (RED)</div></div>' +
      '<div class="tile tile-yellow"><div class="tile-num">' + yellows + '</div><div class="tile-label">Travelers (YELLOW)</div></div>' +
      '<div class="tile tile-green"><div class="tile-num">' + greens + '</div><div class="tile-label">Normal (GREEN)</div></div>' +
      '<div class="city-list"><h3>Top cities</h3><ul>' + cityHtml + '</ul></div>' +
    '</div>';
  }

  function runAndShow(probes) {
    var users = {};
    probes.forEach(function (p) {
      var k = p.user_id;
      (users[k] = users[k] || []).push(p);
    });
    var legs = build(users);
    var sumRoot = document.getElementById("summary");
    var tabRoot = document.getElementById("legs");
    if (sumRoot) sumRoot.innerHTML = renderSummary(users, legs);
    if (tabRoot) tabRoot.innerHTML = renderTable(legs);
  }

  // ---------- entry ----------
  document.addEventListener("DOMContentLoaded", function () {
    var input  = document.getElementById("csvInput");
    var paste  = document.getElementById("pasteInput");
    var runBtn = document.getElementById("btnRun");
    var clearBtn = document.getElementById("btnClear");

    function runFromText(text) {
      var probes = parseCsv(text);
      if (!probes.length) {
        alert("No rows found. Headers expected: user_id, lat, lng, city, ssid, timestamp");
        return;
      }
      try { localStorage.setItem("alienTravelHunt:v1", text); } catch (e) {}
      runAndShow(probes);
    }

    if (input) {
      input.addEventListener("change", function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        var r = new FileReader();
        r.onload = function (ev) { runFromText(String(ev.target.result || "")); };
        r.readAsText(f);
      });
    }
    if (runBtn) {
      runBtn.addEventListener("click", function () {
        var text = paste && paste.value ? paste.value : "";
        runFromText(text);
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (paste) paste.value = "";
        var sumRoot = document.getElementById("summary");
        var tabRoot = document.getElementById("legs");
        if (sumRoot) sumRoot.innerHTML = "";
        if (tabRoot) tabRoot.innerHTML = "";
        try { localStorage.removeItem("alienTravelHunt:v1"); } catch (e) {}
      });
    }

    // autoload last session so the page survives a refresh
    try {
      var cached = localStorage.getItem("alienTravelHunt:v1");
      if (cached) {
        if (paste) paste.value = cached;
        runFromText(cached);
      }
    } catch (e) {}
  });
})();
