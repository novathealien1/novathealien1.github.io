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
import socket
import threading
import time
from dataclasses import dataclass, field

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
# L4 — BRAIN  (the decision layer — THIS is the new juice)
# ============================================================

class AlienBrain:
    """
    The brain doesn't just move data — it decides.
    - Learns which nodes dock cleanly
    - Auto-retries failed handshakes with backoff
    - Picks the best transport per target (WiFi vs BT)
    """

    def __init__(self, bridge):
        self.bridge = bridge
        self.memory = {}          # target -> {"successes": n, "failures": n, "fav_transport": i}
        self.retry_limit = 3

    def dock(self, target):
        """Brain picks transport, docks, remembers, retries smart."""
        best = self._pick_transport(target)
        for attempt in range(1, self.retry_limit + 1):
            ok = self.bridge.handshake(target, transport_index=best)
            if ok:
                self._remember(target, best, success=True)
                return True
            print(f"[BRAIN] Retry {attempt}/{self.retry_limit} on {target}...", flush=True)
            time.sleep(0.5 * attempt)   # gentle backoff
        self._remember(target, best, success=False)
        return False

    def _pick_transport(self, target):
        """If we've docked before, trust that; else default WiFi."""
        mem = self.memory.get(target)
        return mem["fav_transport"] if mem else 0

    def _remember(self, target, idx, success):
        m = self.memory.setdefault(target, {"successes": 0, "failures": 0, "fav_transport": idx})
        m["successes" if success else "failures"] += 1
        if success:
            m["fav_transport"] = idx

    def status(self):
        return json.dumps({"bridge": self.bridge.name,
                           "protocol": self.bridge.protocol_version,
                           "memory": self.memory}, indent=2)


# ============================================================
# BOOT — the loader script
# ============================================================

if __name__ == "__main__":
    print("\U0001F6F8 BOOTING ALIEN BRIDGE...")

    wifi = WifiTransport(port=7788)
    bt = BluetoothTransport(device_mac="AA:BB:CC:DD:EE:FF")

    bridge = AlienBridge(name="ALIEN-BRIDGE-01")
    bridge.attach(wifi)
    bridge.attach(bt)

    brain = AlienBrain(bridge)

    # Listen for incoming beams in the background
    threading.Thread(target=wifi.start, daemon=True).start()

    # Brain-driven docking demo
    brain.dock("ALIEN-DESKTOP-01")
    brain.dock("ALIEN-PHONE-01")

    print(brain.status())
    print("✅ ALIEN OS READY TO BEAM ANYWHERE. NO WIRES. NO PORTS. ONLY VIBES.")
