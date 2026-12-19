#!/usr/bin/env python3
"""Validate a normalized, approved market data feed before creating a public snapshot."""
import argparse
from datetime import date
from decimal import Decimal
import json
from pathlib import Path
import re
from urllib.parse import urlsplit


def identity(row, names):
    cik, ticker, exchange = (row.get(k) for k in names)
    if isinstance(cik, int) and not isinstance(cik, bool):
        cik = str(cik)
    if not isinstance(cik, str) or not re.fullmatch(r"[0-9]{1,10}", cik.strip()) or int(cik) == 0:
        raise ValueError("Invalid CIK")
    if not isinstance(ticker, str) or not re.fullmatch(r"[A-Za-z0-9.\-]{1,20}", ticker.strip()):
        raise ValueError("Invalid ticker")
    if not isinstance(exchange, str) or not re.fullmatch(r"[A-Za-z0-9 ._\-]{1,32}", exchange.strip()):
        raise ValueError("Invalid exchange")
    return str(int(cik)), ticker.strip().upper(), exchange.strip().upper()


def make_snapshot(issuers, rows, *, as_of):
    # Existing issuer rows without a listed security are not market data targets.
    matches = {}
    for entry in issuers:
        try:
            key = identity(entry, ("CIK", "Ticker", "Exchange"))
        except ValueError:
            continue
        matches[key] = matches.get(key, 0) + 1

    results = {}
    for row in rows:
        key = identity(row, ("cik", "ticker", "exchange"))
        if matches.get(key) != 1:
            raise ValueError(f"Missing or ambiguous issuer listing: {key}")
        if key in results:
            raise ValueError(f"Duplicate closing price: {key}")
        close = row.get("close")
        if not isinstance(close, str) or not re.fullmatch(r"[0-9]{1,12}(?:\.[0-9]{1,8})?", close) or Decimal(close) <= 0:
            raise ValueError(f"Invalid exact closing price: {key}")
        currency = row.get("currency")
        if not isinstance(currency, str) or not re.fullmatch(r"[A-Z]{3}", currency):
            raise ValueError(f"Invalid currency: {key}")
        raw_session = row.get("session")
        if not isinstance(raw_session, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", raw_session):
            raise ValueError(f"Invalid trading session: {key}")
        session = date.fromisoformat(raw_session)
        if session > as_of or (as_of - session).days > 7:
            raise ValueError(f"Future or stale trading session: {key}")
        source = row.get("source")
        if not isinstance(source, str) or len(source) > 2048 or any(c.isspace() for c in source):
            raise ValueError(f"Invalid source URL: {key}")
        url = urlsplit(source)
        if url.scheme != "https" or not url.hostname or url.username is not None or url.password is not None:
            raise ValueError(f"Invalid source URL: {key}")
        cik, ticker, exchange = key
        results[key] = dict(cik=cik, ticker=ticker, exchange=exchange, close=close,
                            currency=currency, session=session.isoformat(), source=source)
    if not results:
        raise ValueError("Refusing to generate an empty closing-price snapshot")
    return dict(schemaVersion=1, asOf=as_of.isoformat(),
                prices=[results[k] for k in sorted(results)])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--issuers", required=True, type=Path)
    parser.add_argument("--feed", required=True, type=Path)
    parser.add_argument("--as-of", required=True, type=date.fromisoformat)
    args = parser.parse_args()
    try:
        issuers = json.loads(args.issuers.read_text(encoding="utf-8"))
        feed = json.loads(args.feed.read_text(encoding="utf-8"))
        if not isinstance(issuers, list) or not isinstance(feed, list) or not all(isinstance(entry, dict) for entry in issuers + feed):
            raise ValueError("Expected a JSON array of objects in each input")
        output = make_snapshot(issuers, feed, as_of=args.as_of)
    except (OSError, ValueError) as error:
        parser.exit(1, f"Closing-price validation failed: {error}\n")
    print(json.dumps(output, indent=2, ensure_ascii=True))


if __name__ == "__main__":
    main()
