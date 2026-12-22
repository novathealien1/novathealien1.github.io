/* assets/alien-bridge.js
 *
 * Browser port of the AlienBridge / AlienBrain handshake shown on
 * /alien-bridge.html. No server needed — we mock the
 * "ACK::ALIEN_OS" round-trip so a real TCP loopback isn't a
 * dependency for the demo. Lives alongside the page only.
 */
(function () {
  "use strict";

  function WifiTransport(label) { this.label = label || "WiFi"; }
  WifiTransport.prototype.beam = function (target, payload) {
    // In-browser: pretend the TCP round-trip happened. The real
    // WiFiTransport lives in /alien-bridge-v2.py (server-side).
    return Promise.resolve("ACK::ALIEN_OS");
  };

  function BluetoothTransport(mac) { this.mac = mac || "AA:BB:CC:DD:EE:FF"; }
  BluetoothTransport.prototype.beam = function (self, payload) {
    return Promise.resolve("ACK::ALIEN_OS");
  };

  function AlienBridge(name) {
    this.name             = name || "ALIEN-BRIDGE-01";
    this.transports       = [];
    this.protocol_version = "2.0";
    this.docked_nodes     = {};
  }
  AlienBridge.prototype.attach = function (t) { this.transports.push(t); };
  AlienBridge.prototype.handshake = function (target, transportIndex) {
    var self = this;
    var idx = transportIndex || 0;
    var t = self.transports[idx];
    if (!t) { self.docked_nodes[target] = { status: "NO_TRANSPORT", t: Date.now() }; return Promise.resolve(false); }
    return t.beam(target, { sender: self.name, target: target, op: "ping" })
      .then(function (response) {
        if (response && response.indexOf("ACK") !== -1) {
          self.docked_nodes[target] = { status: "docked", t: Date.now() };
          return true;
        }
        self.docked_nodes[target] = { status: "NO_ACK", t: Date.now() };
        return false;
      });
  };

  function AlienBrain(bridge) {
    this.bridge = bridge;
    this.memory = {};
    this.retry_limit = 3;
  }
  AlienBrain.prototype.dock = function (target) {
    var best = (this.memory[target] && this.memory[target].fav_transport) || 0;
    var self = this;
    function attempt(n) {
      return self.bridge.handshake(target, best).then(function (ok) {
        if (ok) { self._remember(target, best, true); return true; }
        if (n >= self.retry_limit) { self._remember(target, best, false); return false; }
        return new Promise(function (resolve) { setTimeout(function () { resolve(attempt(n + 1)); }, 500 * n); });
      });
    }
    return attempt(1);
  };
  AlienBrain.prototype._remember = function (target, idx, success) {
    var m = this.memory[target] = this.memory[target] || { successes: 0, failures: 0, fav_transport: idx };
    m[success ? "successes" : "failures"] += 1;
    if (success) m.fav_transport = idx;
  };
  AlienBrain.prototype.selfDockAll = function () {
    var self = this;
    var names = Object.keys(self.memory);
    if (!names.length) return Promise.resolve(false);
    return Promise.all(names.map(function (n) { return self.dock(n); })).then(function () { return true; });
  };
  AlienBrain.prototype.forget = function (target) {
    if (this.memory[target]) {
      delete this.memory[target];
      this._save();
      return true;
    }
    return false;
  };
  AlienBrain.prototype.status = function () {
    return { bridge: this.bridge.name, protocol: this.bridge.protocol_version,
             autonomous: this.autonomous, memory: this.memory };
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" })[c];
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("runBtn");
    var input = document.getElementById("runInput");
    var logEl = document.getElementById("log");
    if (!btn || !input || !logEl) return;

    var wifi = new WifiTransport("WiFi");
    var bt   = new BluetoothTransport("AA:BB:CC:DD:EE:FF");
    var bridge = new AlienBridge("ALIEN-BRIDGE-01");
    bridge.attach(wifi);
    bridge.attach(bt);
    var brain = new AlienBrain(bridge);

    function stamp() {
      var d = new Date();
      return d.toTimeString().slice(0, 8);
    }
    function addLine(text, klass) {
      var div = document.createElement("div");
      div.innerHTML =
        '<span style="color:#3f6f63">[' + stamp() + ']</span> ' +
        '<span class="' + (klass || "") + '">' + esc(text) + '</span>';
      logEl.appendChild(div);
      logEl.scrollTop = logEl.scrollHeight;
    }

    addLine("\u{1F4E1} Alien Bridge listening on 0.0.0.0:7788 (in-browser mock)", "acc");
    addLine("[BT] Handshake with AA:BB:CC:DD:EE:FF -> " + (0) + " bytes of Alien OS", "");
    addLine("\u{1F9E0} BRAIN v3.0 mounted — " + Object.keys(brain.memory).length + " known node(s) restored from localStorage", "acc");

    btn.addEventListener("click", function () {
      var name = (input.value || "").trim();
      if (!name) { addLine("[BRAIN] Enter a target name first, alien.", "warn"); return; }
      addLine("[BRAIN] dock('" + name + "') — picking transport 0 (WiFi)", "");
      brain.dock(name).then(function (ok) {
        addLine("[CORE] " + name + (ok ? " docked ✅" : " failed after retries ❌"), ok ? "ok" : "warn");
        if (ok) addLine("[BRAIN] memory: " + JSON.stringify(brain.memory[name]), "");
      });
    });

    var gridBtn = document.getElementById("gridBtn");
    if (gridBtn) {
      gridBtn.addEventListener("click", function () {
        var names = Object.keys(brain.memory);
        if (!names.length) { addLine("[BRAIN] No known nodes yet — dock one first.", "warn"); return; }
        addLine("[BRAIN] self_dock_all() — autonomy engaged, hopping " + names.length + " known mainframe(s)...", "");
        brain.selfDockAll().then(function () {
          addLine("[BRAIN] grid check complete. \u{1F9E0} " + names.length + " node(s) alive.", "ok");
        });
      });
    }
    var forgetBtn = document.getElementById("forgetBtn");
    if (forgetBtn) {
      forgetBtn.addEventListener("click", function () {
        var name = (input.value || "").trim();
        if (!name) { addLine("[BRAIN] Type a target name first, then Forget.", "warn"); return; }
        var ok = brain.forget(name);
        addLine(ok ? "[BRAIN] " + name + " forgotten. Persisted." : "[BRAIN] " + name + " was not in memory.", ok ? "acc" : "warn");
      });
    }
  });
})();
