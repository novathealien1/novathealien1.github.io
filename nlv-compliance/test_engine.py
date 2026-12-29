import copy, unittest
from engine import load, resolve, detect_amendments

R = load()

class T(unittest.TestCase):
    def test_registry_has_50_states_plus_federal(self):
        self.assertEqual(len(R["jurisdictions"]), 51)
    def test_child_without_consent_blocked(self):
        r = resolve(R, {"states": ["PA"], "user_age": 10, "collects_personal_info": True})
        self.assertEqual(r["outcome"], "BLOCK"); self.assertIn("US-COPPA", r["records"])
    def test_child_with_consent_pa_clear(self):
        r = resolve(R, {"states": ["PA"], "user_age": 10, "collects_personal_info": True,
                        "controls": ["verifiable_parental_consent", "parental_notice"]})
        self.assertEqual(r["outcome"], "CLEAR")
    def test_unknown_age_triggers_review(self):
        r = resolve(R, {"states": ["PA"], "collects_personal_info": True})
        self.assertEqual(r["outcome"], "REVIEW")
    def test_adult_pa_storing_data_needs_breach_plan(self):
        r = resolve(R, {"states": ["PA"], "user_age": 30, "stores_personal_info": True})
        self.assertEqual(r["outcome"], "BLOCK")
        r = resolve(R, {"states": ["PA"], "user_age": 30, "stores_personal_info": True, "controls": ["breach_notification_plan"]})
        self.assertEqual(r["outcome"], "CLEAR")
    def test_proposed_law_is_not_enforced(self):
        r = resolve(R, {"states": ["PA"], "user_age": 30})
        self.assertEqual(r["outcome"], "CLEAR")
        self.assertTrue(any("PA-HB78-2025 is proposed" in x for x in r["reasons"]))
    def test_unverified_state_triggers_review_not_clear(self):
        r = resolve(R, {"states": ["OH"], "user_age": 30})
        self.assertEqual(r["outcome"], "REVIEW")
    def test_interstate_strictest_wins(self):
        r = resolve(R, {"states": ["PA", "NJ"], "user_age": 30})
        self.assertEqual(r["outcome"], "REVIEW")
    def test_unknown_jurisdiction_review(self):
        self.assertEqual(resolve(R, {"states": ["ZZ"], "user_age": 30})["outcome"], "REVIEW")
    def test_no_jurisdiction_review(self):
        self.assertEqual(resolve(R, {"user_age": 30})["outcome"], "REVIEW")
    def test_third_party_ad_tracker_blocked(self):
        r = resolve(R, {"states": ["PA"], "user_age": 30, "uses": ["third_party_ad_trackers"]})
        self.assertEqual(r["outcome"], "BLOCK")
    def test_amendment_detection(self):
        new = copy.deepcopy(R)
        new["records"][0]["compliance_date"] = "2027-01-01"
        new["records"].append({"id": "X-NEW", "jurisdiction": "OH", "status": "PROPOSED", "verified": False, "applies_when": {}, "requires": []})
        ch = detect_amendments(R, new)
        self.assertIn({"id": "US-COPPA", "change": "AMENDED", "action": "REVIEW"}, ch)
        self.assertIn({"id": "X-NEW", "change": "NEW", "action": "REVIEW"}, ch)
        self.assertEqual(detect_amendments(R, R), [])

if __name__ == "__main__":
    unittest.main(verbosity=2)
