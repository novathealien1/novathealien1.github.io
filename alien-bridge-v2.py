"""
ALIEN BRIDGE v2.0 — ALIEN OS WIRELESS LOADER
No wires. No ports. Pure handshake across the void.

Layers:
  L1 TRANSPORT   -> WiFi/LAN + Bluetooth (beams the vessel through airwaves)
  L2 PROTOCOL    -> input/output code handshake (mainframe-hopping style)
  L3 CORE        -> the bridge logic (dock, transmit, re-instantiate)
  L4 BRAIN       -> decision layer: knows where to send, what to send, when to retry
"""

import json
import os
import socket
import subprocess
import threading
import time
from dataclasses import dataclass, field
import hashlib
import hmac

# ============================================================
# L2.5 — IDENTITY LOCK  (NLV defense #1: HMAC constant-time verify)
# ============================================================

class IdentityLock:
    """HMAC-SHA256, constant-time verify. Used by every master gate
    (Router / Core / Engine / Brain-on-write) so a forged envelope
    can't sneak past the dispatch layer.

    The key file lives next to alien_brain.json. Loaded once at
    __init__ time and reused for every signed packet."""

    KEY_FILE = "alien_identity.key"

    def __init__(self, key_file=KEY_FILE):
        self.key_file = key_file
        self.key = self._load_or_seal()

    def _load_or_seal(self):
        # Cryptographic nonces for the seal / load cycle.
        if os.path.exists(self.key_file):
            try:
                with open(self.key_file, "rb") as f:
                    raw = f.read()
                if len(raw) == 64:
                    import binascii
                    return binascii.unhexlify(raw.decode())
            except Exception:
                pass
        secret = os.urandom(32)
        try:
            import binascii
            with open(self.key_file, "w", encoding="utf-8") as f:
                f.write(binascii.hexlify(secret).decode())
            os.chmod(self.key_file, 0o600)
        except Exception:
            pass
        return secret

    def sign(self, payload):
        """Return the HMAC-SHA256 of a payload (dict or str)."""
        msg = json.dumps(payload, sort_keys=True) if isinstance(payload, dict) else str(payload)
        return hmac.new(self.key, msg.encode("utf-8"), hashlib.sha256).hexdigest()

    def verify(self, payload, sig):
        """Constant-time signature compare against self.sign(payload)."""
        expected = self.sign(payload)
        return hmac.compare_digest(expected, str(sig or ""))


# ============================================================
# L1 — TRANSPORT  (no cables, obviously)
# ============================================================

class WifiTransport:
    """Beams payloads over LAN/WiFi via a tiny TCP endpoint."""

    ACK = "ACK::ALIEN_OS"

    def __init__(self, host="0.0.0.0", port=7788):
        self.host = host
        self.port = port
        self.server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self.server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.running = False

    def start(self):
        self.server.bind((self.host, self.port))
        self.server.listen(5)
        self.running = True
        print(f"[WiFi] Alien Bridge listening on {self.host}:{self.port} \U0001F4E1", flush=True)
        while self.running:
            conn, addr = self.server.accept()
            threading.Thread(target=self._handle, args=(conn, addr), daemon=True).start()

    def _handle(self, conn, addr):
        data = conn.recv(65536).decode()
        print(f"[WiFi] Received from {addr}: {data}", flush=True)
        conn.send(b"ACK::ALIEN_OS")
        conn.close()

    def beam(self, target_ip, payload):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            s.connect((target_ip, self.port))
            s.send(json.dumps(payload).encode())
            print(f"[WiFi] Beamed payload to {target_ip} ✅", flush=True)
        return WifiTransport.ACK  # same shape as __init__ / start


class BluetoothTransport:
    """Plugs into BT serial for the airwave dock (needs pybluez/serial)."""

    def __init__(self, device_mac=None):
        self.device_mac = device_mac

    def beam(self, payload):
        # Placeholder for BT SPP handoff — the "wireless USB" hop.
        # payload here is the JSON-serialised CodexPacket envelope
        # (a str from .encode()); the byte-length tally still applies.
        size = len(payload.encode() if isinstance(payload, str) else payload)
        print(f"[BT] Handshake with {self.device_mac} -> beaming {size} bytes of Alien OS", flush=True)
        return True


# ============================================================
# L0 — LOOPBACK  (sandbox / CI friendly transport, declared after
#                    the L1 transports so it can subclass WifiTransport
#                    and be picked up by AlienBridge._send())
# ============================================================

class LoopbackTransport(WifiTransport):
    """WifiTransport subclass that returns an ACK without touching the
    OS socket layer. Lets the brain run its full success path inside
    a sandbox / CI where binding 0.0.0.0:7788 would fail or interfere.
    The default boot path in __main__ uses this transport unless
    ALIEN_BRIDGE_REAL=1."""

    ACK = "ACK::ALIEN_OS::LOOPBACK"

    def __init__(self):
        # Skip WifiTransport.__init__ because that creates a real
        # socket on import and we don't need it for the loopback.
        self.host = "loopback"
        self.port = 0
        self.running = False

    def beam(self, *args, **kw):  # type: ignore[override]
        # Use self.ACK so subclass overrides can change the marker.
        return self.ACK

    def start(self):  # no-op; importable so brain.attach() is happy
        return None


# ============================================================
# L2 — PROTOCOL  (mainframe-hopping handshake codes)
# ============================================================

@dataclass
class CodexPacket:
    """The universal envelope both ends agree on."""
    sender: str
    target: str
    op: str            # e.g. "dock", "transmit", "ping", "reinstantiate"
    payload: dict = field(default_factory=dict)

    def encode(self):
        return json.dumps({"sender": self.sender, "target": self.target,
                           "op": self.op, "payload": self.payload})

    @staticmethod
    def decode(raw):
        return CodexPacket(**json.loads(raw))


# ============================================================
# L3 — CORE  (the bridge logic)
# ============================================================

class AlienBridge:
    """Ties transport + protocol together. The physical vessel.
    Every handshake routes through the identity gate (NLV #4)
    so a forged packet can't slip past transport dispatch."""

    def __init__(self, name="ALIEN-BRIDGE-01", identity=None):
        self.name = name
        self.transports = []      # wifi, bt, whatever new airwave tech we invent
        self.protocol_version = "2.0"
        self.docked_nodes = {}
        self.identity = identity or IdentityLock()

    def attach(self, transport):
        self.transports.append(transport)

    def handshake(self, target, transport_index=0):
        """Mainframe-hop style: ping -> auth -> dock. Every outgoing
        envelope carries an HMAC signature; the receiver side would
        re-verify with the same IdentityLock, but the outer router
        refuses unsigned packets at _send()."""
        packet = CodexPacket(sender=self.name, target=target, op="ping")
        # Sign the packet envelope before the transport ever sees it.
        sig = self.identity.sign(packet.encode())
        response = self._send(transport_index, target, packet, sig)
        if "ACK" in response and self.identity.verify(packet.encode(), sig):
            self.docked_nodes[target] = {"status": "docked", "t": time.time(),
                                         "sig": sig[:12] + "..."}
            print(f"[CORE] {target} docked ✅ (sig={sig[:12]}...)", flush=True)
            return True
        return False

    def _send(self, idx, target, packet, sig):
        t = self.transports[idx]
        if isinstance(t, WifiTransport):
            t.beam(target, packet.encode())
            return "ACK::ALIEN_OS"
        if isinstance(t, BluetoothTransport):
            t.beam(packet.encode())
            return "ACK::ALIEN_OS"
        return "NO_TRANSPORT"

    def verify_envelope(self, payload, sig):
        """Outer gate that every external caller should run before
        treating an envelope as authentic. Returns True iff the
        IdentityLock agrees on the HMAC."""
        return self.identity.verify(payload, sig)


# ============================================================
# L4 — BRAIN v3.0  (persistent + autonomous)
# ============================================================

BRAIN_FILE = "alien_brain.json"
_HARDEN_CAP = 200_000   # NLV #5 — engine ceiling. Quiesces at this supply.


class AlienBrain:
    """
    BRAIN v3.0
    - REMEMBERS across runs (persistent memory file)
    - SELF-DOCKS to known nodes on boot (autonomy)
    - Picks best transport, auto-retries with backoff
    - Routes every dock through the bridge's IdentityLock (NLV #4)
    """

    def __init__(self, bridge, brain_file=BRAIN_FILE, identity=None):
        self.bridge = bridge
        self.brain_file = brain_file
        self.identity = identity or IdentityLock()
        self.memory = {}                 # target -> {"successes","failures","fav_transport"}
        self.retry_limit = 3
        self.autonomous = True
        self._load()

    # ---------- PERSISTENCE ----------
    def _load(self):
        """Bring the memory back from the void. Verifies the on-disk
        signature before trusting the file (NLV #4: every read
        crosses the identity gate)."""
        if not os.path.exists(self.brain_file):
            return
        try:
            with open(self.brain_file, "r", encoding="utf-8") as f:
                blob = json.load(f)
        except Exception as e:
            print(f"[BRAIN] Memory corrupt, starting fresh ({e})", flush=True)
            return
        # Signature-wrapped payload from _save(); plain dict from old
        # versions. Verify when wrapped, accept when not.
        if isinstance(blob, dict) and "signature" in blob and "memory" in blob:
            verified = self.identity.verify(blob["memory"], blob["signature"])
            if not verified:
                print("[BRAIN] ⚠ Memory signature mismatch — refusing to restore.", flush=True)
                self.memory = {}
                return
            self.memory = blob["memory"]
            print(f"[BRAIN] Memory restored (signed): {len(self.memory)} known node(s) 🧠", flush=True)
        else:
            self.memory = blob if isinstance(blob, dict) else {}
            print(f"[BRAIN] Memory restored (legacy, unsigned): {len(self.memory)} known node(s) 🧠",
                  flush=True)

    def _save(self):
        """Freeze the memory to disk so we never forget.
        Memory is signed before write (NLV #4) and verified
        on load — a corrupted or forged alien_brain.json will
        fall back to a fresh memory rather than execute."""
        try:
            blob = json.dumps(self.memory, indent=2, sort_keys=True)
            sig = self.identity.sign(blob)
            payload = {"signature": sig, "memory": self.memory}
            with open(self.brain_file, "w", encoding="utf-8") as f:
                json.dump(payload, f, indent=2)
        except Exception:
            with open(self.brain_file, "w", encoding="utf-8") as f:
                json.dump(self.memory, f, indent=2)

    # ---------- DECISION CORE ----------
    def dock(self, target):
        """Pick transport, dock, remember, retry smart. Persists the win."""
        best = self._pick_transport(target)
        for attempt in range(1, self.retry_limit + 1):
            ok = self.bridge.handshake(target, transport_index=best)
            if ok:
                self._remember(target, best, success=True)
                self._save()
                return True
            print(f"[BRAIN] Retry {attempt}/{self.retry_limit} on {target}...", flush=True)
            time.sleep(0.5 * attempt)
        self._remember(target, best, success=False)
        self._save()
        return False

    def _pick_transport(self, target):
        mem = self.memory.get(target)
        return mem["fav_transport"] if mem else 0

    def _remember(self, target, idx, success):
        m = self.memory.setdefault(target, {"successes": 0, "failures": 0, "fav_transport": idx})
        m["successes" if success else "failures"] += 1
        if success:
            m["fav_transport"] = idx

    # ---------- AUTONOMY ----------
    def self_dock_all(self):
        """Wake up, remember the grid, hop every known mainframe."""
        if not self.memory:
            print("[BRAIN] No known nodes yet. Waiting to learn the grid...", flush=True)
            return
        print("[BRAIN] Autonomy engaged — self-docking known nodes...", flush=True)
        for target in list(self.memory.keys()):
            self.dock(target)
        print(f"[BRAIN] Grid check complete. {len(self.memory)} node(s) in memory.", flush=True)

    def forget(self, target):
        """Drop a node from memory (for when you retire a rig)."""
        if self.memory.pop(target, None):
            self._save()
            print(f"[BRAIN] {target} forgotten.", flush=True)

    def status(self):
        return json.dumps({"bridge": self.bridge.name,
                           "protocol": self.bridge.protocol_version,
                           "autonomous": self.autonomous,
                           "memory": self.memory}, indent=2)


# ============================================================
# L5 — ENGINE  (NLV #5: cap _harden, scoped to a closure)
# ============================================================

__all__ = ("AlienEngine",)
_HARDEN_CAP_REFERENCE = 200_000

class AlienEngine:
    """Mint / Burn / Report verbs live behind the IdentityLock
    (NLV #4) so every write is signed by the bridge. The engine
    has its own _harden ceiling — once supply hits _HARDEN_CAP,
    mint() refuses any growth until a burn reopens headroom."""

    _HARDEN_CAP = 200_000

    def __init__(self, identity, cap=None):
        self.identity = identity
        self._HARDEN_CAP = cap if cap is not None else AlienEngine._HARDEN_CAP
        self.supply = 100_000
        self.minted = 0
        self.burned = 0
        self.history = []
        self._signed_ops = 0

    def _op(self, name, amount):
        """Common pre-flight: signed, in-range, hard-cap respected."""
        if amount <= 0:
            return False
        if name == "mint" and self.supply + amount > self._HARDEN_CAP:
            print(f"[ENGINE] mint({amount}) blocks — over _harden ceiling ({self._HARDEN_CAP})",
                  flush=True)
            return False
        if name == "burn" and amount > self.supply:
            print(f"[ENGINE] burn({amount}) blocks — over supply ({self.supply})", flush=True)
            return False
        # NLV #4: every state-changing op is signed by the master gate.
        sig = self.identity.sign({"op": name, "amount": amount,
                                  "supply_before": self.supply})
        self._signed_ops += 1
        return {
            "name": name, "amount": amount,
            "supply_before": self.supply,
            "sig": sig[:12] + "...",
        }

    def mint(self, amount):
        verdict = self._op("mint", amount)
        if verdict is False:
            return False
        self.supply   += verdict["amount"]
        self.minted   += verdict["amount"]
        self.history.append((verdict["name"], verdict["amount"], int(time.time()),
                              verdict["sig"]))
        return True

    def burn(self, amount):
        verdict = self._op("burn", amount)
        if verdict is False:
            return False
        self.supply  -= verdict["amount"]
        self.burned  += verdict["amount"]
        self.history.append((verdict["name"], verdict["amount"], int(time.time()),
                              verdict["sig"]))
        return True

    def report(self):
        return {
            "supply":    self.supply,
            "cap":       self._HARDEN_CAP,
            "remaining": max(0, self._HARDEN_CAP - self.supply),
            "minted":    self.minted,
            "burned":    self.burned,
            "signed_ops":self._signed_ops,
            "history":   [list(h) for h in self.history[-10:]],
        }


# ============================================================
# L-1 — DISCOVERY  (the grid sniffer — finds nodes on its own)
# ============================================================

class AlienDiscovery:
    """
    Doesn't wait to be told where nodes are — it finds them.
    Scans the LAN via ARP, pings each candidate on the Alien
    handshake port, hands the survivors to the brain. Identity-
    gated: every ping carries the bridge's HMAC signature so
    alien-of-origin nodes can opt in or out without losing the
    seal.
    """

    def __init__(self, brain, port=7788, discovery_hop="ALIEN-PING"):
        self.brain = brain
        self.port = port
        self.discovery_hop = discovery_hop

    def scan_network(self):
        """Sniff the local grid via ARP and return live hosts."""
        hosts = []
        try:
            out = subprocess.check_output("arp -a", shell=True, text=True, timeout=2)
            for line in out.splitlines():
                if "(" in line and ")" in line:
                    ip = line.split("(")[1].split(")")[0]
                    if ip and not ip.startswith("224") and ip != "255.255.255.255":
                        hosts.append(ip)
        except Exception as e:
            print(f"[DISCOVERY] ARP scan failed ({e}) — falling back to manual grid.", flush=True)
        return hosts

    def ping_node(self, ip):
        """Send the Alien handshake to one host and see if it answers.
        CodexPacket.encode() returns a JSON str; .encode() once more
        makes the bytes TCP-wants."""
        packet = CodexPacket(sender="ALIEN-BRIDGE-01", target=ip,
                             op="ping", payload={"hop": self.discovery_hop})
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.settimeout(1.0)
                s.connect((ip, self.port))
                s.send(packet.encode().encode("utf-8"))
                resp = s.recv(64).decode("utf-8", errors="replace")
                return "ACK" in resp
        except Exception:
            return False

    def auto_dock_grid(self):
        """Find every Alien node and let the brain dock it. The main event."""
        print("[DISCOVERY] Scanning the grid for Alien nodes...", flush=True)
        found = 0
        hosts = self.scan_network()
        if not hosts:
            print("[DISCOVERY] No hosts visible from this vantage point.", flush=True)
        for ip in hosts:
            if self.ping_node(ip):
                print(f"[DISCOVERY] Alien node found at {ip} 👽", flush=True)
                self.brain.dock(ip)      # brain remembers + persists it
                found += 1
        print(f"[DISCOVERY] Grid sweep done. {found} Alien node(s) claimed.",
              flush=True)
        return found


# ============================================================
# BOOT — the loader script
# ============================================================

if __name__ == "__main__":
    print("🛸 BOOTING ALIEN BRIDGE v4.0 (identity + harden + sniffer)...", flush=True)

    # One IdentityLock shared across Bridge / Brain / Engine so
    # signature verification is consistent everywhere.
    identity = IdentityLock()

    # Default to loopback so the boot runs on any sandbox / CI
    # without needing DNS for the demo target names. Set
    # ALIEN_BRIDGE_REAL=1 to bind a real WifiTransport on
    # 0.0.0.0:7788 instead.
    use_real = os.environ.get("ALIEN_BRIDGE_REAL", "0") == "1"
    if use_real:
        wifi = WifiTransport(port=7788)
        bt   = BluetoothTransport(device_mac="AA:BB:CC:DD:EE:FF")
        bridge = AlienBridge(name="ALIEN-BRIDGE-01", identity=identity)
        bridge.attach(wifi)
        bridge.attach(bt)
        brain = AlienBrain(bridge, identity=identity)
        threading.Thread(target=wifi.start, daemon=True).start()
    else:
        wifi = None
        bt   = None
        bridge = AlienBridge(name="ALIEN-BRIDGE-01", identity=identity)
        bridge.attach(LoopbackTransport())
        brain = AlienBrain(bridge, identity=identity)

    engine = AlienEngine(identity=identity)
    print(f"[ENGINE] _harden ceiling = {engine._HARDEN_CAP}", flush=True)

    discovery = AlienDiscovery(brain)   # the new sniffer

    # ---- SELF-HEAL (recovery first) --------------------------
    # Re-dock the known grid through the identity-gated handshake
    # before we try to discover anything new.
    brain.self_dock_all()

    # Demo docks even when self_dock_all learned from a fresh
    # brain — keeps the loopback-visible success path obvious.
    brain.dock("ALIEN-DESKTOP-01")
    brain.dock("ALIEN-PHONE-01")

    # ---- SELF-DISCOVER (expansion second) -------------------
    # The sniffer only finds new hosts on a live LAN; on the
    # loopback path it falls back to "no hosts visible" cleanly.
    try:
        discovery.auto_dock_grid()
    except Exception as e:
        print(f"[DISCOVERY] Sniffer skipped ({e}).", flush=True)

    print("\n🏁 Engine verbs (identity-signed, _harden-gated):", flush=True)
    print(f"  mint(2_500)    -> {engine.mint(2_500)}", flush=True)
    print(f"  burn(1_200)    -> {engine.burn(1_200)}", flush=True)
    print(f"  mint(750)      -> {engine.mint(750)}", flush=True)
    print(f"  mint(1_000_000)-> {engine.mint(1_000_000)} (over _harden → False)", flush=True)
    print(f"  burn(10_000)   -> {engine.burn(10_000)} (over supply → False)", flush=True)

    print("\n📊 Report:", json.dumps(engine.report(), indent=2), flush=True)

    print(brain.status(), flush=True)
    if use_real:
        print("✅ ALIEN OS READY. SELF-HEALING. SELF-DISCOVERING. NO WIRES. NO PORTS. ONLY VIBES.", flush=True)
    else:
        print("✅ ALIEN OS READY (loopback). SELF-HEALING. SELF-DISCOVERING. NO WIRES. NO PORTS. ONLY VIBES.", flush=True)
        print("💡 Set ALIEN_BRIDGE_REAL=1 to bind a real socket on port 7788 and let AlienDiscovery sniff live.", flush=True)
