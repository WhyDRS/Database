# Extract record-holder disclosure candidates

Run against a local plain-text copy of an SEC 10-K with the Item headings on their own lines:

    node src/scripts/sec-record-holders/report.mjs "Company name" TICKER filing.txt "https://www.sec.gov/Archives/..."

This zero-dependency script looks in Item 5 and outputs JSON with the supplied filing identifier, issuer identifiers, candidate counts and nearby source text. Review the original filing for the security class and as-of date before using any count. A record-holder count is not a beneficial-owner count. Multiple matches are marked ambiguous, never combined. A missing match is not zero; tables, references to other filings, and alternative phrasing may be missed.

[SEC Form 10-K](https://www.sec.gov/files/form10-k.pdf) identifies Item 5. Convert the filing to plain text before running the script. No third-party code, network requests, database writes, or accuracy guarantees. Integration requires testing against a labeled sample and defining review and provenance rules first.
