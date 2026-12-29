"""NLV-GOLD 0.1.0 sandbox tests (007). Standard library only; no network, no secrets."""
import threading, unittest
from decimal import Decimal as D
import gold
from gold import GoldEngine, Authz, Rejected, Unauthorized

FOUNDER = Authz("christopher", "FOUNDER", "sandbox-founder-fixture")
NOVA = Authz("nova", "NOVA", "sandbox-nova-fixture")
STACKS = Authz("stacks", "STACKS", "sandbox-stacks-fixture")
TAX_OK = {"validated": True, "source": "fixture:accounting-input-001"}
PASS = {"passed": True, "run_id": "ci-run-fixture-1", "source": "test-fixture"}
GOOD = {"quality": 90, "accuracy": 80, "validation": 100, "efficiency": 70, "integrity": 100}
PA_ADULT = {"states": ["PA"], "user_age": 30, "collects_personal_info": False,
            "stores_personal_info": True, "controls": ["breach_notification_plan"]}

def engine(pool=1000):
    g = GoldEngine(compliance_registry=gold.load_compliance_registry())
    if pool:
        g.fund_pool(pool, FOUNDER, "fixture funding")
    return g

class Allocation(unittest.TestCase):
    def test_founder_100(self):
        r = engine(0).simulate_treasury_allocation("1000", "200", "100", TAX_OK, FOUNDER, percent=100)
        self.assertEqual((r["training_allocation"], r["remaining"], r["real_transfer"]), ("700.00", "0.00", False))
    def test_nova_25(self):
        r = engine(0).simulate_treasury_allocation("1000", "200", "100", TAX_OK, NOVA, percent=25)
        self.assertEqual(r["training_allocation"], "175.00")
    def test_stacks_10(self):
        r = engine(0).simulate_treasury_allocation("1000", "200", "100", TAX_OK, STACKS, percent=10)
        self.assertEqual(r["training_allocation"], "70.00")
    def test_default_is_25(self):
        self.assertEqual(engine(0).simulate_treasury_allocation("100", "0", "0", TAX_OK, STACKS)["allocation_percent"], "25")
    def test_unauthorized_allocation(self):
        g = engine(0)
        with self.assertRaises(ValueError):
            g.simulate_treasury_allocation("1000", "0", "0", TAX_OK, STACKS, percent=26)
        with self.assertRaises(Unauthorized):
            g.set_training_allocation(50, NOVA, "try")
        with self.assertRaises(PermissionError):
            gold.allocate("1000", "0", "0", 25, "VISITOR")
        g.set_training_allocation(0, FOUNDER, "founder override")
        self.assertEqual(g.training_percent, D(0))
        self.assertTrue(any("unauthorized allocation" in e["reason"] for e in g.membrane.entries() if e.get("reason")))
    def test_negative_rejected(self):
        for bad in ("-1", "NaN", "Infinity"):
            with self.assertRaises(ValueError):
                gold.allocate(bad, "0", "0")
    def test_insufficient_treasury(self):
        with self.assertRaises(ValueError):
            engine(0).simulate_treasury_allocation("100", "80", "30", TAX_OK, FOUNDER)
    def test_tax_reserve_protection(self):
        g = engine(0)
        with self.assertRaises(Rejected):   # invented tax rates refused
            g.simulate_treasury_allocation("1000", "200", "0", {"rate": "guess"}, FOUNDER)
        g.simulate_treasury_allocation("1000", "200", "0", TAX_OK, FOUNDER, percent=100)
        self.assertEqual(g.balances["TREASURY"]["TAX_RESERVE"], D("200"))
        with self.assertRaises(Rejected):
            g.withdraw_tax_reserve("200")

class Rewards(unittest.TestCase):
    def test_reward_and_savings(self):
        g = engine()
        r = g.submit_assignment("phil", "A-1", GOOD, PASS, NOVA, 100, PA_ADULT)
        self.assertEqual((r["status"], r["savings"]), ("REWARDED", 10))
        self.assertEqual(g.balances["FUN_COINS"]["phil"], 90)
        self.assertEqual(g.balances["FUN_COINS"][gold.POOL], 900)
    def test_duplicate_reward(self):
        g = engine()
        g.submit_assignment("phil", "A-1", GOOD, PASS, NOVA, 100, PA_ADULT)
        with self.assertRaises(Rejected):
            g.submit_assignment("phil", "A-1", GOOD, PASS, STACKS, 100, PA_ADULT)
    def test_self_approval_and_fabrication(self):
        g = engine()
        with self.assertRaises(Unauthorized):
            g.submit_assignment("nova", "A-2", GOOD, PASS, NOVA, 100, PA_ADULT)
        r = g.submit_assignment("phil", "A-3", GOOD, {"passed": True}, NOVA, 100, PA_ADULT)  # no evidence
        self.assertEqual((r["status"], r["reward"]), ("FAILED_KEPT_FOR_LEARNING", 0))
        self.assertTrue(any(e.get("validation_status") == "FAILED" for e in g.membrane.entries()))
    def test_quantity_alone_not_rewarded(self):
        with self.assertRaises(Rejected):
            engine().score({**GOOD, "quantity": 500})
    def test_pool_must_be_funded(self):
        with self.assertRaises(Rejected):
            engine(0).submit_assignment("phil", "A-1", GOOD, PASS, NOVA, 100, PA_ADULT)
    def test_compliance_holds(self):
        g = engine()
        self.assertEqual(g.submit_assignment("kid", "A-9", GOOD, PASS, NOVA, 50,
            {"states": ["PA"], "user_age": 10, "collects_personal_info": True, "stores_personal_info": False})["status"], "HELD_BLOCK")
        self.assertEqual(g.submit_assignment("x", "A-9", GOOD, PASS, NOVA, 50, {"states": ["PA"], "user_age": 30})["status"], "HELD_REVIEW")
        self.assertEqual(g.submit_assignment("y", "A-9", GOOD, PASS, NOVA, 50, {**PA_ADULT, "states": ["OH"]})["status"], "HELD_REVIEW")
        self.assertEqual(g.balances["FUN_COINS"].get("kid"), None)
    def test_savings_controls(self):
        g = engine()
        g.set_savings_rate("phil", 25, Authz("phil", "CONTRIBUTOR", "fixture"))
        with self.assertRaises(Rejected):
            g.set_savings_rate("phil", 30, Authz("phil", "CONTRIBUTOR", "fixture"))
        with self.assertRaises(Unauthorized):
            g.set_savings_rate("phil", 15, NOVA)
        with self.assertRaises(Unauthorized):
            g.set_savings_rate("phil", 15, Authz("eve", "CONTRIBUTOR", "fixture"))
        g.set_savings_rate("phil", 0, FOUNDER)

class Integrity(unittest.TestCase):
    def test_negative_balance(self):
        g = engine(0)
        with self.assertRaises(Rejected):
            g._post("FUN_COINS", "phil", -1, NOVA, None, "x", "x", [])
    def test_reconciliation(self):
        g = engine()
        g.submit_assignment("phil", "A-1", GOOD, PASS, NOVA, 100, PA_ADULT)
        g.simulate_treasury_allocation("500", "50", "50", TAX_OK, STACKS)
        self.assertEqual(g.reconcile(), {"balanced": True, "chain_intact": True})
        g.balances["FUN_COINS"]["phil"] += 1                      # tamper
        self.assertFalse(g.reconcile()["balanced"])
    def test_membrane_fields_and_chain(self):
        g = engine()
        g.submit_assignment("phil", "A-1", GOOD, PASS, NOVA, 100, PA_ADULT)
        need = {"transaction_id", "timestamp_utc", "account", "assignment_id", "ledger", "previous_balance",
                "resulting_balance", "authorization", "reason", "validation_status", "source_references"}
        tx = [e for e in g.membrane.entries() if e["ledger"] in gold.LEDGERS]
        self.assertTrue(all(need <= set(e) for e in tx))
        self.assertEqual(len({e["transaction_id"] for e in tx}), len(tx))
        g.membrane._entries[1]["reason"] = "edited"
        self.assertFalse(g.membrane.verify_chain())
        self.assertFalse(hasattr(g.membrane, "delete") or hasattr(g.membrane, "update"))
    def test_concurrency(self):
        g = engine(pool=500)
        out = []
        def go(i):
            try:
                out.append(g.submit_assignment(f"c{i % 20}", f"A-{i // 20}", GOOD, PASS, NOVA, 50, PA_ADULT)["status"])
            except Rejected:
                out.append("REJ")
        ts = [threading.Thread(target=go, args=(i,)) for i in range(100)]
        [t.start() for t in ts]; [t.join() for t in ts]
        self.assertEqual(out.count("REWARDED"), 10)                # 500 / 50
        self.assertEqual(g.balances["FUN_COINS"][gold.POOL], 0)
        self.assertTrue(all(v >= 0 for v in g.balances["FUN_COINS"].values()))
        dup = []
        ts = [threading.Thread(target=lambda: dup.append(self._try(g))) for _ in range(30)]
        [t.start() for t in ts]; [t.join() for t in ts]
        self.assertEqual(dup.count("REWARDED"), 0)   # pool already empty -> all rejected, none negative
        self.assertEqual(g.reconcile(), {"balanced": True, "chain_intact": True})
    @staticmethod
    def _try(g):
        try: return g.submit_assignment("solo", "Z", GOOD, PASS, NOVA, 1, PA_ADULT)["status"]
        except Rejected: return "REJ"
    def test_virtual_to_real_rejected(self):
        g = engine()
        for f in (g.redeem_for_cash, g.transfer_to_bank, g.transfer_to_crypto, g.deduct_wages):
            with self.assertRaises(Rejected):
                f("phil", 10)
        self.assertNotIn("USD", gold.LEDGERS)

if __name__ == "__main__":
    unittest.main(verbosity=2)
