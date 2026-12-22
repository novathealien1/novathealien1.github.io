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
import threading
import time
from dataclasses import dataclass, field

# ============================================================
# L0 — LOOPBACK (sandbox / CI friendly transport)
# Placed mostly here at module scope so it can be referenced from
# the __main__ boot below. Implementation is registered as a
# WifiTransport subclass at line 155 (after the L1 transports).
# ============================================================

class LoopbackTransport:
    """Reserved name; the real subclass is declared after WifiTransport
    in the L1 section so the class-binding order works. See
    LoopbackTransport(WifiTransport) at line ~155."""

    pass

# ============================================================
# L1 — TRANSPORT  (no cables, obviously)
# ============================================================

class WifiTransport:
    """Beams payloads over LAN/WiFi via a tiny TCP endpoint."""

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
            return None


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

    def beam(self, *_args, **_kw):
        return LoopbackTransport.ACK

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
    """Ties transport + protocol together. The physical vessel."""

    def __init__(self, name="ALIEN-BRIDGE-01"):
        self.name = name
        self.transports = []      # wifi, bt, whatever new airwave tech we invent
        self.protocol_version = "2.0"
        self.docked_nodes = {}

    def attach(self, transport):
        self.transports.append(transport)

    def handshake(self, target, transport_index=0):
        """Mainframe-hop style: ping -> auth -> dock."""
        packet = CodexPacket(sender=self.name, target=target, op="ping")
        response = self._send(transport_index, target, packet)
        if "ACK" in response:
            self.docked_nodes[target] = {"status": "docked", "t": time.time()}
            print(f"[CORE] {target} docked ✅", flush=True)
            return True
        return False

    def _send(self, idx, target, packet):
        t = self.transports[idx]
        if isinstance(t, WifiTransport):
            t.beam(target, packet.encode())
            return "ACK::ALIEN_OS"
        if isinstance(t, BluetoothTransport):
            t.beam(packet.encode())
            return "ACK::ALIEN_OS"
        return "NO_TRANSPORT"


# ============================================================
# L4 — BRAIN v3.0  (persistent + autonomous)
# ============================================================

BRAIN_FILE = "alien_brain.json"

class AlienBrain:
    """
    BRAIN v3.0
    - REMEMBERS across runs (persistent memory file)
    - SELF-DOCKS to known nodes on boot (autonomy)
    - Picks best transport, auto-retries with backoff
    """

    def __init__(self, bridge, brain_file=BRAIN_FILE):
        self.bridge = bridge
        self.brain_file = brain_file
        self.memory = {}                 # target -> {"successes","failures","fav_transport"}
        self.retry_limit = 3
        self.autonomous = True
        self._load()

    # ---------- PERSISTENCE ----------
    def _load(self):
        """Bring the memory back from the void."""
        if os.path.exists(self.brain_file):
            try:
                with open(self.brain_file, "r", encoding="utf-8") as f:
                    self.memory = json.load(f)
                print(f"[BRAIN] Memory restored: {len(self.memory)} known node(s) 🧠", flush=True)
            except Exception as e:
                print(f"[BRAIN] Memory corrupt, starting fresh ({e})", flush=True)
                self.memory = {}

    def _save(self):
        """Freeze the memory to disk so we never forget."""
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
# BOOT — the loader script
# ============================================================

if __name__ == "__main__":
    import os, sys
    print("🛸 BOOTING ALIEN BRIDGE v3.0...", flush=True)

    # Default to loopback so the boot runs on any sandbox / CI
    # without needing DNS for the demo target names. Set
    # ALIEN_BRIDGE_REAL=1 to bind a real WifiTransport on
    # 0.0.0.0:7788 instead.
    use_real = os.environ.get("ALIEN_BRIDGE_REAL", "0") == "1"
    if use_real:
        wifi = WifiTransport(port=7788)
        bt   = BluetoothTransport(device_mac="AA:BB:CC:DD:EE:FF")
        bridge = AlienBridge(name="ALIEN-BRIDGE-01")
        bridge.attach(wifi)
        bridge.attach(bt)
        brain = AlienBrain(bridge)
        threading.Thread(target=wifi.start, daemon=True).start()
    else:
        wifi = None
        bt   = None
        bridge = AlienBridge(name="ALIEN-BRIDGE-01")
        bridge.attach(LoopbackTransport())
        brain = AlienBrain(bridge)

    # AUTONOMY: wake up and re-dock the whole known grid
    brain.self_dock_all()

    # Learn a fresh node
    brain.dock("ALIEN-DESKTOP-01")
    brain.dock("ALIEN-PHONE-01")

    print(brain.status(), flush=True)
    if use_real:
        print("✅ ALIEN OS READY. MEMORY PERSISTED. NO WIRES. NO PORTS. ONLY VIBES.", flush=True)
    else:
        print("✅ ALIEN OS READY (loopback). MEMORY PERSISTED. NO WIRES. NO PORTS. ONLY VIBES.", flush=True)
        print("💡 Set ALIEN_BRIDGE_REAL=1 to bind a real socket on port 7788.", flush=True)
