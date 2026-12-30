"""NLV-GOLD — Performance & Financial Allocation Engine 0.1.0 — SANDBOX EXPERIMENT. UNSEALED.

Founder: Christopher Leigh Mann | PRANKSTER. Protected master #1507 (not modified).
Copyright (c) 2026 Christopher Leigh Mann. New proprietary components reserved.

Three independent but interoperable ledgers:
  PERFORMANCE  - assignment scores (points; never money)
  FUN_COINS    - CLM Fun Coins (whole virtual coins; never money, not cryptocurrency)
  TREASURY     - SIMULATED cash allocations (Decimal; no real transfer ever)

Recovered equipment reused (see README):
  #1492 Master Receipt Printer      -> MEMBRANE receipt fields + sha256 integrity hash
  #1494/#1497 Gold Coin Register    -> withholding first, contributor savings 10-25 %, founder <=100 %
  #1783 Avatar Academy Reward Engine -> fund treasury pool before rewards, no duplicate payment
  #1324 Spider Reserve Engine        -> separate ledgers, taxes first, no unauthorized wage deductions
  compliance-sandbox / PR #1797      -> State Compliance Engine resolve() (imported, not rebuilt)

Role strings are SANDBOX INPUTS ONLY. Production must use verified server-side identity.
No live banking, no cryptocurrency, no cash redemption, no payroll deductions, no network.
"""
from decimal import Decimal, ROUND_DOWN
from datetime import datetime, timezone
from uuid import uuid4
import hashlib, json, os, sys, threading

# ------------------------------------------------------------------------------------------
# 004 — Founder prototype calculation engine (reproduced verbatim from the GOLD order).
D = Decimal

def amount(value):
    result = D(str(value))
    if not result.is_finite() or result < 0:
        raise ValueError("Invalid amount")
    return result

def allocate(
    available_cash,
    tax_reserve,
    operating_reserve,
    percent=25,
    role="STACKS"
):
    cash = amount(available_cash)
    taxes = amount(tax_reserve)
    reserve = amount(operating_reserve)
    rate = amount(percent)

    if role == "FOUNDER":
        permitted = D("0") <= rate <= D("100")
    elif role in ("NOVA", "STACKS"):
        permitted = D("10") <= rate <= D("25")
    else:
        raise PermissionError("Unauthorized role")

    if not permitted:
        raise ValueError("Allocation outside limits")

    if taxes + reserve > cash:
        raise ValueError("Insufficient treasury funds")

    available = cash - taxes - reserve

    allocation = (
        available * rate / D("100")
    ).quantize(D("0.01"), rounding=ROUND_DOWN)

    return {
        "mode": "SIMULATION",
        "available_cash": str(cash),
        "tax_reserve": str(taxes),
        "operating_reserve": str(reserve),
        "allocation_percent": str(rate),
        "training_allocation": str(allocation),
        "remaining": str(available - allocation),
        "real_transfer": False,
        "status": "UNSEALED"
    }
# ------------------------------------------------------------------------------------------

LEDGERS = ("PERFORMANCE", "FUN_COINS", "TREASURY")
DEFAULT_WEIGHTS = {"quality": 40, "accuracy": 25, "validation": 20, "efficiency": 10, "integrity": 5}
SAVINGS_LIMITS = {"CONTRIBUTOR": (10, 25), "FOUNDER": (0, 100)}   # #1494 / #1497 / #1510
POOL = "TREASURY_RESERVE_POOL"

class GoldError(Exception): ...
class Unauthorized(GoldError, PermissionError): ...
class Rejected(GoldError, ValueError): ...

def _now():
    return datetime.now(timezone.utc).isoformat()

class Authz:
    """Sandbox authorization evidence. NOT production identity."""
    def __init__(self, actor, role, evidence):
        if role not in ("FOUNDER", "NOVA", "STACKS", "CONTRIBUTOR"):
            raise Unauthorized("Unauthorized role")
        if not evidence:
            raise Unauthorized("Authorization evidence required")
        self.actor, self.role, self.evidence = actor, role, evidence
    def record(self):
        return {"actor": self.actor, "role": self.role, "evidence": self.evidence, "sandbox_only": True}

class Membrane:
    """Append-only, hash-chained MEMBRANE record. No update or delete method exists."""
    def __init__(self):
        self._entries, self._lock = [], threading.Lock()
    def append(self, entry):
        with self._lock:
            prev = self._entries[-1]["sha256"] if self._entries else "GENESIS"
            e = dict(entry, sequence=len(self._entries), previous_sha256=prev)
            e["sha256"] = hashlib.sha256(json.dumps(e, sort_keys=True, default=str).encode()).hexdigest()
            self._entries.append(e)
            return dict(e)
    def entries(self):
        with self._lock:
            return [dict(e) for e in self._entries]
    def verify_chain(self):
        prev = "GENESIS"
        for e in self.entries():
            body = {k: v for k, v in e.items() if k != "sha256"}
            if e["previous_sha256"] != prev or \
               hashlib.sha256(json.dumps(body, sort_keys=True, default=str).encode()).hexdigest() != e["sha256"]:
                return False
            prev = e["sha256"]
        return True

class GoldEngine:
    def __init__(self, compliance_registry=None, weights=None):
        self.membrane = Membrane()
        self._lock = threading.RLock()        # one lock = atomic multi-ledger transactions
        self.balances = {l: {} for l in LEDGERS}
        self.weights = dict(weights or DEFAULT_WEIGHTS)
        self._check_weights(self.weights)
        self.training_percent = D("25")       # 003 default training allocation
        self.savings_rate = {}                # contributor savings controls (kept separate)
        self.rewarded = set()                 # (contributor, assignment_id)
        self.tx_ids = set()
        self.registry = compliance_registry

    # ---- MEMBRANE transaction (006) ------------------------------------------------------
    def _post(self, ledger, account, delta, authz, assignment_id, reason, validation, sources, tx_id=None):
        if ledger not in LEDGERS:
            raise Rejected(f"Unknown ledger {ledger}")
        tx_id = tx_id or f"NLV-GOLD-TX-{uuid4().hex}"
        if tx_id in self.tx_ids:
            raise Rejected("Duplicate transaction ID")
        prev = self.balances[ledger].get(account, D(0) if ledger != "FUN_COINS" else 0)
        new = prev + delta
        if new < 0:
            raise Rejected("Negative balance rejected")
        self.tx_ids.add(tx_id)
        self.balances[ledger][account] = new
        return self.membrane.append({
            "transaction_id": tx_id, "timestamp_utc": _now(), "account": account,
            "assignment_id": assignment_id, "ledger": ledger, "delta": str(delta),
            "previous_balance": str(prev), "resulting_balance": str(new),
            "authorization": authz.record() if authz else None, "reason": reason,
            "validation_status": validation, "source_references": list(sources),
            "mode": "SIMULATION", "real_transfer": False, "status": "UNSEALED"})

    def _reject(self, reason, authz=None, **ctx):
        self.membrane.append({"transaction_id": f"NLV-GOLD-REJ-{uuid4().hex}", "timestamp_utc": _now(),
                              "ledger": "NONE", "reason": f"REJECTED: {reason}", "context": ctx,
                              "authorization": authz.record() if authz else None,
                              "validation_status": "REJECTED", "real_transfer": False})

    # ---- 003 allocation controls ---------------------------------------------------------
    def set_training_allocation(self, percent, authz, reason):
        with self._lock:
            rate = amount(percent)
            lo, hi = {"FOUNDER": (D(0), D(100)), "NOVA": (D(10), D(25)), "STACKS": (D(10), D(25))}.get(
                authz.role, (None, None))
            if lo is None or not lo <= rate <= hi:
                self._reject("unauthorized allocation change", authz, percent=str(rate))
                raise Unauthorized("Allocation change not permitted for this role")
            old, self.training_percent = self.training_percent, rate
            self.membrane.append({"transaction_id": f"NLV-GOLD-CFG-{uuid4().hex}", "timestamp_utc": _now(),
                                  "ledger": "CONFIG", "setting": "training_allocation_percent",
                                  "previous": str(old), "resulting": str(rate), "authorization": authz.record(),
                                  "reason": reason, "validation_status": "RECORDED", "real_transfer": False})

    def set_savings_rate(self, contributor, percent, authz):
        """Contributor savings control (#1494): contributor 10-25 % for self, founder 0-100 %."""
        with self._lock:
            if authz.role == "CONTRIBUTOR" and authz.actor != contributor:
                raise Unauthorized("Contributors may only set their own savings")
            if authz.role not in SAVINGS_LIMITS:
                raise Unauthorized("Only the contributor or founder controls savings")
            lo, hi = SAVINGS_LIMITS[authz.role]
            if type(percent) is not int or not lo <= percent <= hi:
                raise Rejected("Savings rate outside limits")
            self.savings_rate[contributor] = percent
            self.membrane.append({"transaction_id": f"NLV-GOLD-CFG-{uuid4().hex}", "timestamp_utc": _now(),
                                  "ledger": "CONFIG", "setting": f"savings_rate:{contributor}",
                                  "resulting": percent, "authorization": authz.record(),
                                  "validation_status": "RECORDED", "real_transfer": False})

    def simulate_treasury_allocation(self, available_cash, tax_reserve, operating_reserve, tax_evidence, authz,
                                     percent=None):
        """Taxes + reserve first, then training allocation, via the founder prototype. SIMULATION only."""
        if not (isinstance(tax_evidence, dict) and tax_evidence.get("validated") is True and tax_evidence.get("source")):
            self._reject("tax reserve lacks validated accounting input", authz)
            raise Rejected("Tax reserve must come from validated accounting inputs")
        with self._lock:
            result = allocate(available_cash, tax_reserve, operating_reserve,
                              self.training_percent if percent is None else percent, authz.role)
            src = ["NLV-GOLD#004", tax_evidence["source"]]
            tx = f"NLV-GOLD-ALLOC-{uuid4().hex}"
            for acct, val in (("TAX_RESERVE", result["tax_reserve"]), ("OPERATING_RESERVE", result["operating_reserve"]),
                              ("TRAINING", result["training_allocation"]), ("UNALLOCATED", result["remaining"])):
                self._post("TREASURY", acct, D(val), authz, None, "simulated allocation", "SIMULATED", src,
                           tx_id=f"{tx}-{acct}")
            return result

    def withdraw_tax_reserve(self, *_a, **_k):
        raise Rejected("Tax reserve is protected; only validated accounting may release it (not in sandbox)")

    # ---- Fun Coin treasury pool (#1783) --------------------------------------------------
    def fund_pool(self, coins, authz, reason):
        if authz.role != "FOUNDER":
            raise Unauthorized("Only the founder funds the Fun Coin treasury pool")
        if type(coins) is not int or coins <= 0:
            raise Rejected("Use positive whole coin units")
        with self._lock:
            return self._post("FUN_COINS", POOL, coins, authz, None, reason, "FOUNDER_AUTHORIZED", ["#1783"])

    # ---- 005 performance scoring ---------------------------------------------------------
    @staticmethod
    def _check_weights(w):
        if set(w) != set(DEFAULT_WEIGHTS) or sum(w.values()) != 100 or any(v < 0 for v in w.values()):
            raise Rejected("Weights must cover the five criteria and total 100")

    def score(self, components):
        if "quantity" in components:
            raise Rejected("Quantity is not a scoring criterion")
        for k in self.weights:
            v = components.get(k)
            if v is None or not 0 <= v <= 100:
                raise Rejected(f"Component {k} must be 0-100")
        return (sum(D(str(components[k])) * self.weights[k] for k in self.weights) / 100).quantize(D("0.01"))

    def submit_assignment(self, contributor, assignment_id, components, validation, approver, reward_coins,
                          compliance_facts=None):
        """Score a validated assignment and reward it once. Failed work is kept for learning, never penalises wages."""
        with self._lock:
            key = (contributor, assignment_id)
            if key in self.rewarded:
                self._reject("duplicate reward", approver, contributor=contributor, assignment_id=assignment_id)
                raise Rejected("Duplicate reward rejected")
            if approver.actor == contributor:
                self._reject("self-approved assignment", approver, assignment_id=assignment_id)
                raise Unauthorized("Self-approved assignments are not rewarded")
            if approver.role not in ("FOUNDER", "NOVA", "STACKS"):
                raise Unauthorized("Approver lacks authority")
            ev_ok = isinstance(validation, dict) and validation.get("passed") is True and validation.get("run_id") \
                and validation.get("source")
            s = self.score(components)
            src = [validation.get("source")] if isinstance(validation, dict) and validation.get("source") else []
            if not ev_ok:
                self._post("PERFORMANCE", contributor, D(0), approver, assignment_id,
                           f"FAILED/UNVERIFIED — kept for learning (score {s})", "FAILED", src)
                return {"status": "FAILED_KEPT_FOR_LEARNING", "score": str(s), "reward": 0}
            gate = self.compliance_gate(compliance_facts)
            if gate["outcome"] != "CLEAR":
                self._post("PERFORMANCE", contributor, s, approver, assignment_id,
                           f"reward held: compliance {gate['outcome']}", "HELD_FOR_REVIEW", src)
                self.rewarded.add(key)
                return {"status": f"HELD_{gate['outcome']}", "score": str(s), "reward": 0, "compliance": gate}
            if type(reward_coins) is not int or reward_coins <= 0:
                raise Rejected("Reward must be positive whole coins")
            if self.balances["FUN_COINS"].get(POOL, 0) < reward_coins:
                self._reject("treasury pool not funded", approver, assignment_id=assignment_id)
                raise Rejected("Insufficient treasury funds: fund the pool before issuing rewards")
            savings = reward_coins * self.savings_rate.get(contributor, 10) // 100
            tx = f"NLV-GOLD-RWD-{uuid4().hex}"
            refs = src + [validation["run_id"]]
            self._post("PERFORMANCE", contributor, s, approver, assignment_id, "validated score", "VALIDATED", refs, f"{tx}-P")
            self._post("FUN_COINS", POOL, -reward_coins, approver, assignment_id, "reward issued", "VALIDATED", refs, f"{tx}-POOL")
            self._post("FUN_COINS", contributor, reward_coins - savings, approver, assignment_id, "reward (available)", "VALIDATED", refs, f"{tx}-AV")
            self._post("FUN_COINS", f"{contributor}:SAVINGS", savings, approver, assignment_id, "reward (savings)", "VALIDATED", refs, f"{tx}-SV")
            self.rewarded.add(key)
            return {"status": "REWARDED", "score": str(s), "reward": reward_coins, "savings": savings,
                    "real_money": False, "compliance": gate}

    # ---- Hard prohibitions (008) ---------------------------------------------------------
    def redeem_for_cash(self, *_a, **_k):
        self._reject("virtual-to-real transfer attempted")
        raise Rejected("Virtual-to-real transfers are disabled: Fun Coins and points are not currency")
    transfer_to_bank = transfer_to_crypto = redeem_for_cash
    def deduct_wages(self, *_a, **_k):
        self._reject("wage deduction attempted")
        raise Rejected("Performance penalties never deduct employee wages")

    # ---- State Compliance Engine integration (existing equipment, PR #1797) ---------------
    REQUIRED_FACTS = ("states", "user_age", "collects_personal_info", "stores_personal_info")
    def compliance_gate(self, facts):
        if self.registry is None:
            return {"outcome": "REVIEW", "reasons": ["No compliance registry loaded"]}
        facts = facts or {}
        missing = [k for k in self.REQUIRED_FACTS if facts.get(k) is None]
        if missing:   # defensive: CodeRabbit found resolve() can false-CLEAR on missing facts
            return {"outcome": "REVIEW", "reasons": [f"GOLD guard: missing facts {missing}"]}
        res = _compliance().resolve(self.registry, facts)
        if res["outcome"] == "CLEAR":
            res["reasons"].append("CLEAR still requires founder approval before any real-world action")
        return res

    # ---- Reconciliation -----------------------------------------------------------------
    def reconcile(self):
        totals = {l: {} for l in LEDGERS}
        for e in self.membrane.entries():
            if e.get("ledger") in LEDGERS:
                d = D(e["delta"])
                totals[e["ledger"]][e["account"]] = totals[e["ledger"]].get(e["account"], D(0)) + d
        ok = all(D(str(self.balances[l].get(a, 0))) == v for l in LEDGERS for a, v in totals[l].items()) and \
             all(totals[l].get(a, D(0)) == D(str(v)) for l in LEDGERS for a, v in self.balances[l].items())
        return {"balanced": ok, "chain_intact": self.membrane.verify_chain()}

def _compliance():
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "nlv-compliance")
    if here not in sys.path:
        sys.path.insert(0, here)
    import engine
    return engine

def load_compliance_registry():
    return _compliance().load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "nlv-compliance", "registry.json"))
