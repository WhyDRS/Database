# Validate a closing-price snapshot

The validator produces a separate, versioned JSON snapshot for the issuer database. It does not fetch or publish market data. Use a provider whose terms permit public redistribution before configuring any updater.

A normalized feed is a JSON array. Each row requires a CIK, listing ticker, exchange, unadjusted official closing price as a decimal string, settlement currency code, exchange-session date, and an HTTPS source URL. Use the issuer database exchange label when normalizing provider identifiers. Match on all three identity fields: tickers can be reused across exchanges, and one issuer may have several share classes. A missing listing produces no row; it does not imply a zero price.

From the repository root:

```sh
python3 src/scripts/market-data/test-closing-prices.py
python3 src/scripts/market-data/closing-prices.py \
  --issuers data/Issuers/Main_Database.json \
  --feed normalized-provider-feed.json \
  --as-of YYYY-MM-DD
```

The CLI emits the validated snapshot to standard output only after every input row passes. Use an explicit review date; future and more-than-seven-day-old sessions fail. The seven-day ceiling tolerates weekends and many holidays, but does not prove the feed contains the latest close: a future scheduled updater must verify completed sessions against the selected provider's exchange calendar. Keep the date and currency visible with each displayed quote, preserve the last good snapshot on validation failure, and do not silently substitute intraday, adjusted, or previous-period observations.

This prepares validation and interchange only. There is no configured provider, daily job, committed live snapshot, or frontend column.
