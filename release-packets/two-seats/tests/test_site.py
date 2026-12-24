import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SITE = ROOT / "two-seats"


class TwoSeatsSiteContract(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.index = (SITE / "index.html").read_text()
        cls.terms = (SITE / "terms.html").read_text()
        cls.privacy = (SITE / "privacy.html").read_text()
        cls.success = (SITE / "success.html").read_text()

    def test_page_says_closed_and_collects_nothing(self):
        # Applications closed September 14, 2026; the server handler also refuses late posts (410).
        self.assertIn("Applications are closed.", self.index)
        self.assertNotRegex(self.index, r"<(form|input|select|textarea)")
        self.assertNotIn("8:00 p.m.", self.index)

    def test_marketing_consent_is_not_bundled(self):
        self.assertNotIn("marketing-consent", self.index)
        self.assertIn("not be added to a general marketing list", self.privacy)

    def test_terms_disclose_selection_and_exclusions(self):
        terms_lower = self.terms.lower()
        for value in [
            "not a random drawing", "no purchase is required", "no result is guaranteed",
            "gym access", "healthcare", "medical clearance", "two sponsored seats",
        ]:
            self.assertIn(value, terms_lower)

    def test_terms_and_privacy_links_are_visible(self):
        self.assertIn('href="terms.html"', self.index)
        self.assertIn('href="privacy.html"', self.index)

    def test_success_page_does_not_promise_selection_or_message(self):
        self.assertIn("does not guarantee selection", self.success)
        self.assertIn("contacted privately", self.success)
        self.assertNotIn("check your inbox", self.success.lower())

    def test_no_obsolete_dates_or_placeholders(self):
        combined = "\n".join((self.index, self.terms, self.privacy, self.success))
        self.assertNotIn("September 18", combined)
        self.assertNotRegex(combined, r"\[[A-Z][A-Z0-9 _-]+\]")


if __name__ == "__main__":
    unittest.main()
