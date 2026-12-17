# Transfer-agent disclosure candidates

Run this zero-dependency helper on a local plain-text 10-K. Preserve the Item headings as separate lines when converting the filing.

    node src/scripts/sec-transfer-agents/report.mjs CIK filing.txt SEC_FILING_URL
    node --test src/scripts/sec-transfer-agents/extract.test.mjs

It reads explicit organization-name disclosures under Item 5, for example the transfer-agent subsection in [this SEC filing](https://www.sec.gov/Archives/edgar/data/1378140/000149315226039261/form10-k.htm). It reports a normalized CIK, the operator-supplied filing URL, and candidate organization names; it does not export contact details. Only a few prose patterns are covered. Tables, alternative wording and references to attachments can be missed. No candidate is authoritative, more than one is ambiguous, and no match does not imply there is no agent. Compare the filing date and confirm that the disclosure applies to the intended security before importing any change.

It does not fetch filings, verify a CIK against the filing, update the database or run automatically. A reviewed join and a labeled accuracy check are still needed before automation.
