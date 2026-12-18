"""Preview issuer industry columns from local SEC submissions JSON, joined by CIK."""

import argparse
import json
import re
from pathlib import Path


def cik(value):
    value = str(value)
    if not re.fullmatch(r"[0-9]{1,10}", value) or not int(value):
        raise ValueError("invalid CIK")
    return value.zfill(10)


def classifications(paths):
    by_cik = {}
    for path in paths:
        record = json.loads(path.read_text(encoding="utf-8"))
        issuer = cik(record["cik"])
        if path.name != f"CIK{issuer}.json":
            raise ValueError(f"filename and submissions CIK disagree: {path.name}")
        code = str(record.get("sic") or "").zfill(4)
        description = " ".join((record.get("sicDescription") or "").split())
        if code == "0000" and not description:
            continue
        if (not re.fullmatch(r"(?!0000)[0-9]{4}", code)
                or not description or len(description) > 200
                or any(char in description for char in "<>&")):
            raise ValueError(f"invalid SIC fields for {issuer}")
        if issuer in by_cik:
            raise ValueError(f"duplicate submissions for {issuer}")
        by_cik[issuer] = (code, description)
    return by_cik


def preview(rows, by_cik):
    for row in rows:
        try:
            entry = by_cik.get(cik(row.get("CIK")))
        except ValueError:
            entry = None
        yield {**row, "SEC_SIC": entry[0] if entry else "",
               "SEC_Industry": entry[1] if entry else ""}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("issuers", type=Path, help="local copy of Main_Database.json")
    parser.add_argument("submissions", type=Path, help="directory of local CIK##########.json snapshots")
    args = parser.parse_args()
    try:
        submissions = classifications(sorted(args.submissions.glob("CIK*.json")))
        if not submissions:
            raise ValueError("no usable SEC industry classifications supplied")
        rows = json.loads(args.issuers.read_text(encoding="utf-8"))
        if not isinstance(rows, list) or not all(isinstance(row, dict) for row in rows):
            raise ValueError("expected an array of issuer objects")
        result = list(preview(rows, submissions))
    except (OSError, ValueError, KeyError, AttributeError, TypeError) as error:
        parser.exit(1, f"Cannot create industry preview: {error}\n")
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
