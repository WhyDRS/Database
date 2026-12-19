"""Offline validation tests; prices are synthetic test values, not market data."""
from datetime import date
from pathlib import Path
import runpy
import unittest

make_snapshot = runpy.run_path(str(Path(__file__).with_name("closing-prices.py")))["make_snapshot"]


class ClosingPricesTests(unittest.TestCase):
    issuers = [
        {"CIK": "0001234567", "Ticker": "EXM", "Exchange": "NYSE"},
        {"CIK": "1234567", "Ticker": "EXM-A", "Exchange": "NYSE"},
    ]
    row = {
        "cik": 1234567, "ticker": "exm", "exchange": "NYSE",
        "close": "12.34000000", "currency": "USD", "session": "2026-12-18",
        "source": "https://example.com/feed",
    }
    as_of = date(2026, 12, 19)

    def test_exact_close_and_listing_identity(self):
        output = make_snapshot(self.issuers, [self.row], as_of=self.as_of)
        self.assertEqual(output["prices"][0], {**self.row, "cik": "1234567", "ticker": "EXM"})

    def test_disallows_reusing_prices_across_venues_and_share_classes(self):
        for change in ({"exchange": "Nasdaq"}, {"ticker": "EXM-B"}, {"cik": "1234568"}):
            with self.subTest(change=change), self.assertRaisesRegex(ValueError, "issuer listing"):
                make_snapshot(self.issuers, [{**self.row, **change}], as_of=self.as_of)

    def test_duplicate_sources_or_issuer_rows_fail(self):
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            make_snapshot(self.issuers, [self.row, self.row], as_of=self.as_of)
        with self.assertRaisesRegex(ValueError, "ambiguous"):
            make_snapshot(self.issuers * 2, [self.row], as_of=self.as_of)

    def test_rejects_bad_numbers_dates_and_source(self):
        for change in ({"close": 12.34}, {"close": "1e2"}, {"close": "0"}, {"session": "2026-12-09"},
                       {"session": "2026-12-20"}, {"source": "http://example.com/feed"},
                       {"source": "https://credentials@example.com/feed"}):
            with self.subTest(change=change), self.assertRaises(ValueError):
                make_snapshot(self.issuers, [{**self.row, **change}], as_of=self.as_of)

    def test_empty_feed_fails_explicitly(self):
        with self.assertRaisesRegex(ValueError, "empty"):
            make_snapshot(self.issuers, [], as_of=self.as_of)


if __name__ == "__main__":
    unittest.main()
