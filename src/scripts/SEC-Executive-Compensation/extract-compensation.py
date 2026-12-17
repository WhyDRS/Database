"""Extract reviewable executive compensation rows from a local filing, without network or DB access."""

import argparse
import hashlib
import json
import re
from html.parser import HTMLParser
from pathlib import Path


def normalize(value):
  return " ".join(value.split())


class FilingTables(HTMLParser):
  def __init__(self):
    super().__init__()
    self.tables = []
    self.table = None
    self.depth = 0
    self.cell = None
    self.row = None
    self.ignored = None

  def handle_starttag(self, tag, attrs):
    if self.ignored:
      return
    if tag in {"script", "style", "sup"}:
      self.ignored = tag
    elif tag == "table":
      self.depth += 1
      if self.depth == 1:
        self.table = {"line": self.getpos()[0], "captions": [], "rows": [], "unsupported": False}
      else:
        self.table["unsupported"] = True
    elif self.depth == 1:
      if tag == "tr":
        if self.row is not None:
          self.table["unsupported"] = True
        self.row = []
      elif tag == "caption" or (tag in {"th", "td"} and self.row is not None):
        if self.cell is not None:
          self.table["unsupported"] = True
        self.cell = (tag, [])
        if any(key in {"rowspan", "colspan"} and value != "1" for key, value in attrs):
          self.table["unsupported"] = True
      elif tag in {"br", "div", "p"} and self.cell is not None:
        self.cell[1].append(" ")

  def handle_data(self, data):
    if self.depth == 1 and self.cell is not None and not self.ignored:
      self.cell[1].append(data)

  def handle_endtag(self, tag):
    if self.ignored:
      if tag == self.ignored:
        self.ignored = None
      return
    if self.depth == 1:
      if self.cell is not None and tag == self.cell[0]:
        value = normalize("".join(self.cell[1]))
        if tag == "caption":
          self.table["captions"].append(value)
        else:
          self.row.append(value)
        self.cell = None
      elif tag == "tr" and self.row is not None:
        if self.cell is not None:
          self.table["unsupported"] = True
          self.cell = None
        self.table["rows"].append(self.row)
        self.row = None
      elif tag in {"div", "p"} and self.cell is not None:
        self.cell[1].append(" ")
    if tag == "table" and self.depth:
      self.depth -= 1
      if self.depth == 0:
        if self.cell is not None or self.row is not None:
          self.table["unsupported"] = True
        self.tables.append(self.table)
        self.table = None
        self.cell = None
        self.row = None


def usd(value):
  if not re.fullmatch(r"\$?\s*(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)", value):
    raise ValueError("salary and total must be explicit whole-dollar amounts")
  return int(value.replace("$", "").replace(",", "").strip())


def extract(contents, cik, accession):
  if not re.fullmatch(r"[0-9]{1,10}", cik) or int(cik) == 0:
    raise ValueError("expected a nonzero SEC CIK")
  if not re.fullmatch(r"[0-9]{10}-[0-9]{2}-[0-9]{6}", accession):
    raise ValueError("expected an SEC accession number in dashed form")

  parser = FilingTables()
  parser.feed(contents.decode("utf-8-sig"))
  parser.close()
  if parser.depth or parser.ignored:
    raise ValueError("unterminated markup in filing")
  matches = [
    table for table in parser.tables
    if any(caption.lower() == "summary compensation table" for caption in table["captions"])
  ]
  if len(matches) != 1:
    raise ValueError("expected exactly one explicitly captioned Summary Compensation Table")
  table = matches[0]
  rows = table["rows"]
  if table["unsupported"] or len(table["captions"]) != 1 or len(rows) < 2:
    raise ValueError("unsupported Summary Compensation Table structure")
  names = [header.lower() for header in rows[0]]
  expected = ["name and principal position", "year", "salary ($)", "total ($)"]
  if any(names.count(header) != 1 for header in expected):
    raise ValueError("expected unique Name and Principal Position, Year, Salary ($), and Total ($) columns")
  position, year, salary, total = [names.index(header) for header in expected]
  records = []
  seen = set()
  for row in rows[1:]:
    if len(row) != len(names) or not row[position] or not re.fullmatch(r"[12][0-9]{3}", row[year]):
      raise ValueError("expected one complete named executive and fiscal year per row")
    key = (row[position].casefold(), row[year])
    if key in seen:
      raise ValueError("duplicate executive position and fiscal year")
    seen.add(key)
    records.append({
      "nameAndPosition": row[position],
      "fiscalYear": int(row[year]),
      "salaryUsd": usd(row[salary]),
      "totalUsd": usd(row[total]),
    })
  return {
    "source": {
      "cik": cik.zfill(10),
      "accession": accession,
      "sha256": hashlib.sha256(contents).hexdigest(),
      "caption": table["captions"][0],
      "tableStartLine": table["line"],
    },
    "records": records,
  }


def main():
  parser = argparse.ArgumentParser(description=__doc__)
  parser.add_argument("filing", type=Path, help="local UTF-8 HTML filing")
  parser.add_argument("--cik", required=True, help="registrant CIK verified by the reviewer")
  parser.add_argument("--accession", required=True, help="filing accession verified by the reviewer")
  args = parser.parse_args()
  try:
    result = extract(args.filing.read_bytes(), args.cik, args.accession)
  except (OSError, ValueError) as error:
    parser.exit(1, f"Extraction refused: {error}\n")
  print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
  main()
