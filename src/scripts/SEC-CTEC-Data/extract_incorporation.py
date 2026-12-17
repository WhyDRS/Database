"""Read a registered issuer's incorporation jurisdiction from a filed cover page."""
import argparse
from collections import defaultdict
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sqlite3
import time
from urllib.request import Request, urlopen


FORMS = {"10-K", "10-Q", "20-F", "40-F"}
ARCHIVES = "https://www.sec.gov/Archives/edgar/data"
SUBMISSIONS = "https://data.sec.gov/submissions"
US_JURISDICTIONS = dict(pair.split(":", 1) for pair in (
    "AL:alabama|AK:alaska|AZ:arizona|AR:arkansas|CA:california|CO:colorado|"
    "CT:connecticut|DE:delaware|DC:district of columbia|FL:florida|GA:georgia|"
    "HI:hawaii|ID:idaho|IL:illinois|IN:indiana|IA:iowa|KS:kansas|KY:kentucky|"
    "LA:louisiana|ME:maine|MD:maryland|MA:massachusetts|MI:michigan|"
    "MN:minnesota|MS:mississippi|MO:missouri|MT:montana|NE:nebraska|"
    "NV:nevada|NH:new hampshire|NJ:new jersey|NM:new mexico|NY:new york|"
    "NC:north carolina|ND:north dakota|OH:ohio|OK:oklahoma|OR:oregon|"
    "PA:pennsylvania|RI:rhode island|SC:south carolina|SD:south dakota|"
    "TN:tennessee|TX:texas|UT:utah|VT:vermont|VA:virginia|WA:washington|"
    "WV:west virginia|WI:wisconsin|WY:wyoming"
).split("|"))
STATE_CODES = {name: code for code, name in US_JURISDICTIONS.items()}


def cik(value):
    digits = str(value).strip()
    if not re.fullmatch(r"[0-9]{1,10}", digits) or int(digits) == 0:
        return None
    return digits.zfill(10)


class CoverFacts(HTMLParser):
    """Collect text from matching Inline XBRL DEI facts by their exact context."""

    def __init__(self):
        super().__init__()
        self.facts = defaultdict(lambda: defaultdict(list))
        self.active = None

    def handle_starttag(self, tag, attrs):
        if tag != "ix:nonnumeric":
            return
        attributes = dict(attrs)
        field = (attributes.get("name") or "").lower()
        context = attributes.get("contextref")
        if field in {"dei:entitycentralindexkey", "dei:entityincorporationstatecountrycode"} and context:
            self.active = (context, field, [])

    def handle_data(self, data):
        if self.active:
            self.active[2].append(data)

    def handle_endtag(self, tag):
        if tag == "ix:nonnumeric" and self.active:
            context, field, pieces = self.active
            self.facts[context][field].append(" ".join("".join(pieces).split()))
            self.active = None


def filing_jurisdiction(document, expected_cik):
    expected = cik(expected_cik)
    if expected is None:
        return None
    parser = CoverFacts()
    parser.feed(document)
    parser.close()
    jurisdictions = set()
    for fields in parser.facts.values():
        if {cik(value) for value in fields["dei:entitycentralindexkey"]} != {expected}:
            continue
        for reported in fields["dei:entityincorporationstatecountrycode"]:
            if reported:
                jurisdictions.add(STATE_CODES.get(reported.casefold(), reported))
    if len(jurisdictions) == 1:
        return jurisdictions.pop()
    return None


class Edgar:
    """Bound SEC reads to four per second with an identified user agent."""

    def __init__(self, agent):
        if not re.search(r"\S+@\S+\.\S+", agent):
            raise ValueError("SEC access requires an identifying application name and contact email")
        self.agent = agent
        self.last_request = 0.0

    def get(self, url):
        time.sleep(max(0, 0.25 - (time.monotonic() - self.last_request)))
        self.last_request = time.monotonic()
        request = Request(url, headers={"User-Agent": self.agent, "Accept-Encoding": "identity"})
        with urlopen(request, timeout=25) as response:
            content = response.read(24_000_001)
            if len(content) > 24_000_000:
                raise ValueError("SEC response exceeds the review tool's size limit")
            return content.decode("utf-8", errors="replace")


def extract(client, identifier):
    filings = json.loads(client.get(f"{SUBMISSIONS}/CIK{identifier}.json"))["filings"]["recent"]
    rows = zip(*(filings[key] for key in ("form", "filingDate", "accessionNumber", "primaryDocument")))
    for form, date, accession, filename in sorted(rows, key=lambda row: row[1], reverse=True):
        if form not in FORMS or not re.fullmatch(r"[0-9]{10}-[0-9]{2}-[0-9]{6}", accession):
            continue
        if not re.fullmatch(r"[a-zA-Z0-9_.-]+\.html?", filename):
            continue
        source = f"{ARCHIVES}/{int(identifier)}/{accession.replace('-', '')}/{filename}"
        # Do not silently fall back to a stale older filing if the latest
        # eligible one does not provide an unambiguous fact for this issuer.
        jurisdiction = filing_jurisdiction(client.get(source), identifier)
        if jurisdiction:
            return {"cik": identifier, "jurisdiction": jurisdiction, "filing_date": date, "form": form, "source": source}
        return None
    return None


def apply_missing(path, candidates):
    if not path.is_file():
        raise ValueError("Choose an existing SQLite database to update")
    with sqlite3.connect(path) as connection:
        updated = 0
        for item in candidates:
            cursor = connection.execute("""
                UPDATE Main_Database SET Incorporated_In = ?
                WHERE LTRIM(TRIM(CIK), '0') = ? AND NULLIF(TRIM(Incorporated_In), '') IS NULL
            """, (item["jurisdiction"], str(int(item["cik"]))))
            updated += cursor.rowcount
        return updated


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cik", nargs="+", help="One or more issuer CIKs")
    parser.add_argument("--user-agent", required=True, help="SEC Fair Access application name and contact email")
    parser.add_argument("--output", type=Path, required=True, help="New JSON file for evidence and unresolved CIKs")
    parser.add_argument("--apply-missing", type=Path, help="Optional existing SQLite database: fill empty values only")
    args = parser.parse_args(argv)
    identifiers = list(dict.fromkeys(cik(value) for value in args.cik))
    if None in identifiers:
        parser.error("CIKs must be positive numbers of at most ten digits")
    if args.output.exists():
        parser.error("Choose a new output path; existing reports are not overwritten")
    client = Edgar(args.user_agent)
    candidates = []
    unresolved = []
    for identifier in identifiers:
        item = extract(client, identifier)
        (candidates if item else unresolved).append(item or identifier)
    with args.output.open("x", encoding="utf-8") as output:
        json.dump({"candidates": candidates, "unresolved": unresolved}, output, indent=2)
        output.write("\n")
    if args.apply_missing:
        print(f"Updated {apply_missing(args.apply_missing, candidates)} missing SQLite values")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
