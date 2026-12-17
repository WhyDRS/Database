from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import unittest


root = Path(__file__).resolve().parents[1]
spec = spec_from_file_location("extract_incorporation", root / "src/scripts/SEC-CTEC-Data/extract_incorporation.py")
module = module_from_spec(spec)
spec.loader.exec_module(module)


def filing(registrant, jurisdiction, context="cover"):
    return f"""
    <IX:nonNumeric contextRef="{context}" name="dei:EntityCentralIndexKey">{registrant}</IX:nonNumeric>
    <IX:nonNumeric contextRef="{context}" name="dei:EntityIncorporationStateCountryCode"><b>{jurisdiction}</b></IX:nonNumeric>
    """


class IncorporationTests(unittest.TestCase):
    def test_reads_only_the_requested_registrants_tagged_fact(self):
        doc = filing("1234", "Delaware") + filing("4321", "Nevada", "other")
        self.assertEqual(module.filing_jurisdiction(doc, "0000001234"), "DE")
        self.assertEqual(module.filing_jurisdiction(doc, "4321"), "NV")
        self.assertIsNone(module.filing_jurisdiction(doc, "5678"))
        self.assertIsNone(module.filing_jurisdiction("Principal office: California", "1234"))

    def test_conflicting_contexts_and_invalid_key_remain_unresolved(self):
        doc = filing("1234", "Delaware") + filing("1234", "Nevada", "second")
        self.assertIsNone(module.filing_jurisdiction(doc, "1234"))
        self.assertIsNone(module.filing_jurisdiction(filing("1234", "Delaware"), "invalid"))
        self.assertEqual(module.filing_jurisdiction(filing("1234", "British Columbia"), "1234"), "British Columbia")

    def test_latest_filing_has_primary_source_provenance_and_no_older_fallback(self):
        dates = {
            "form": ["8-K", "10-Q", "10-K"],
            "filingDate": ["2025-04-25", "2025-02-20", "2024-11-20"],
            "accessionNumber": ["0000001234-25-000002", "0000001234-25-000001", "0000001234-24-000012"],
            "primaryDocument": ["report.htm", "quarter.htm", "annual.htm"],
        }
        requests = []
        class Client:
            report = filing("1234", "Washington")
            def get(self, url):
                requests.append(url)
                return json.dumps({"filings": {"recent": dates}}) if url.endswith(".json") else self.report
        client = Client()
        data = module.extract(client, "0000001234")
        self.assertEqual(data["jurisdiction"], "WA")
        self.assertEqual(data["filing_date"], "2025-02-20")
        self.assertEqual(data["source"], "https://www.sec.gov/Archives/edgar/data/1234/000000123425000001/quarter.htm")
        self.assertEqual(len(requests), 2)
        client.report = "No matching cover fact"
        requests.clear()
        self.assertIsNone(module.extract(client, "0000001234"))
        self.assertEqual(len(requests), 2)

    def test_optional_database_fill_respects_curated_values_and_numeric_cik(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "fixture.db"
            with sqlite3.connect(path) as db:
                db.execute("CREATE TABLE Main_Database (CIK TEXT, Incorporated_In TEXT)")
                db.executemany("INSERT INTO Main_Database VALUES (?, ?)", [("0000001234", None), ("1234", "DE"), ("9999", "")])
            self.assertEqual(module.apply_missing(path, [{"cik": "0000001234", "jurisdiction": "NV"}]), 1)
            with sqlite3.connect(path) as db:
                self.assertEqual(db.execute("SELECT Incorporated_In FROM Main_Database").fetchall(),
                                 [("NV",), ("DE",), ("",)])


if __name__ == "__main__":
    unittest.main()
