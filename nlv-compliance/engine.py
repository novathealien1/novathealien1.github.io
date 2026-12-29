"""NLV State Compliance Engine 0.1.0 — sandbox experiment. UNSEALED. Not legal advice.
Outcomes: BLOCK (verified rule unmet or internal policy violated),
          REVIEW (unknown, unverified, conflicting or proposed law in scope),
          CLEAR  (no known blocker in VERIFIED records; still needs founder approval)."""
import hashlib, json

INTERNAL_POLICY = {          # founder engineering rules, not law
    "third_party_ad_trackers": "Third-party advertising trackers are prohibited",
    "mandatory_google_dependency": "No mandatory Google dependencies",
}

def load(path="registry.json"):
    with open(path) as f:
        return json.load(f)

def _applies(rec, act):
    for key, want in rec["applies_when"].items():
        if key == "user_age_under":
            age = act.get("user_age")
            if age is None:
                return None          # unknown age -> cannot decide
            if not age < want:
                return False
        elif act.get(key) is not want:
            return False
    return True

def resolve(registry, act):
    """act: {states:[...], user_age, collects_personal_info, stores_personal_info,
             controls:[...], uses:[...]}"""
    out = {"outcome": "CLEAR", "reasons": [], "records": []}
    def bump(level, why):
        order = {"CLEAR": 0, "REVIEW": 1, "BLOCK": 2}
        if order[level] > order[out["outcome"]]:
            out["outcome"] = level
        out["reasons"].append(f"{level}: {why}")

    for use in act.get("uses", []):
        if use in INTERNAL_POLICY:
            bump("BLOCK", INTERNAL_POLICY[use])

    states = act.get("states") or []
    if not states:
        bump("REVIEW", "No jurisdiction supplied")
    juris = ["US"] + list(states)
    controls = set(act.get("controls", []))
    for j in juris:
        if j not in registry["jurisdictions"]:
            bump("REVIEW", f"Unknown jurisdiction {j}")
            continue
        recs = [r for r in registry["records"] if r["jurisdiction"] == j]
        if j != "US" and not any(r["status"] == "ENACTED" and r["verified"] for r in recs):
            bump("REVIEW", f"{j}: no verified enacted records yet — counsel review required")
        for r in recs:
            if r["status"] == "PROPOSED":
                out["reasons"].append(f"NOTE: {r['id']} is proposed, not law; tracked only")
                continue
            if not r["verified"] or r["status"] != "ENACTED":
                bump("REVIEW", f"{r['id']}: status {r['status']}, verified={r['verified']}")
                continue
            hit = _applies(r, act)
            if hit is None:
                bump("REVIEW", f"{r['id']}: required fact missing (e.g. age)")
            elif hit:
                out["records"].append(r["id"])
                missing = [q for q in r["requires"] if q not in controls]
                if missing:
                    bump("BLOCK", f"{r['id']} requires {', '.join(missing)}")
    return out

def fingerprint(rec):
    keep = {k: rec.get(k) for k in ("status", "effective", "compliance_date", "amendments", "requires", "applies_when")}
    return hashlib.sha256(json.dumps(keep, sort_keys=True).encode()).hexdigest()

def detect_amendments(old_registry, new_registry):
    """C009: report records whose legal substance changed; never auto-applies."""
    old = {r["id"]: fingerprint(r) for r in old_registry["records"]}
    changes = []
    for r in new_registry["records"]:
        if r["id"] not in old:
            changes.append({"id": r["id"], "change": "NEW", "action": "REVIEW"})
        elif old[r["id"]] != fingerprint(r):
            changes.append({"id": r["id"], "change": "AMENDED", "action": "REVIEW"})
    return changes
