import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


SCRIPT = Path(__file__).with_name("extract-compensation.py")
TABLE = """<table>
  <caption>Summary Compensation Table</caption>
  <tr><th>Name and Principal Position</th><th>Year</th><th>Salary ($)</th>
    <th>Bonus ($)</th><th>Total ($)</th></tr>
  <tr><td>Fixture Executive<br/>Chief Executive</td><td>2025</td>
    <td>$100,000<sup>(1)</sup></td><td>50,000</td><td>250,000</td></tr>
  <tr><td>Fixture Executive<br/>Chief Executive</td><td>2024</td>
    <td>0</td><td>0</td><td>20,000</td></tr>
</table>"""


class ExtractionTests(unittest.TestCase):
  def cli(self, html, accession="0000123456-26-000001"):
    with tempfile.TemporaryDirectory() as directory:
      path = Path(directory) / "synthetic.html"
      path.write_text(html, encoding="utf-8")
      return subprocess.run(
        [sys.executable, str(SCRIPT), str(path), "--cik", "123456", "--accession", accession],
        capture_output=True, text=True, check=False,
      )

  def test_extracts_canonical_fields_and_provenance(self):
    html = '<table><caption>Unrelated balances</caption></table>\n' + TABLE
    result = self.cli(html)
    self.assertEqual(result.returncode, 0, result.stderr)
    payload = json.loads(result.stdout)
    self.assertEqual(payload["source"], {
      "cik": "0000123456",
      "accession": "0000123456-26-000001",
      "sha256": hashlib.sha256(html.encode()).hexdigest(),
      "caption": "Summary Compensation Table",
      "tableStartLine": 2,
    })
    self.assertEqual(payload["records"], [
      {"nameAndPosition": "Fixture Executive Chief Executive", "fiscalYear": 2025,
        "salaryUsd": 100000, "totalUsd": 250000},
      {"nameAndPosition": "Fixture Executive Chief Executive", "fiscalYear": 2024,
        "salaryUsd": 0, "totalUsd": 20000},
    ])

  def test_refuses_ambiguous_or_unsupported_tables(self):
    cases = [
      (TABLE + TABLE, "exactly one"),
      (TABLE.replace("<caption>", "<p>").replace("</caption>", "</p>"), "exactly one"),
      (TABLE.replace("Bonus ($)", "Total ($)"), "expected unique"),
      (TABLE.replace("<td>2024", '<td rowspan="2">2024'), "unsupported"),
      (TABLE.replace("<td>20,000", "<td>—"), "explicit whole-dollar"),
      (TABLE.replace("2024", "2025"), "duplicate"),
      (TABLE.replace("</table>", ""), "unterminated"),
    ]
    for html, reason in cases:
      with self.subTest(reason=reason):
        result = self.cli(html)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(reason, result.stderr)
        self.assertEqual(result.stdout, "")

  def test_refuses_malformed_source_identifier(self):
    result = self.cli(TABLE, accession="fake")
    self.assertNotEqual(result.returncode, 0)
    self.assertIn("accession", result.stderr)
    self.assertEqual(result.stdout, "")


if __name__ == "__main__":
  unittest.main()
