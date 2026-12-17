# Offline executive compensation extraction

This utility outputs reviewable records from a local HTML filing before any database import. Its input is the explicitly captioned Summary Compensation Table described in the SEC's [Item 402](https://www.govinfo.gov/content/pkg/CFR-2025-title17-vol3/pdf/CFR-2025-title17-vol3-sec229-402.pdf). It reads the reported total rather than recomputing it from selected components.

```sh
python3 src/scripts/SEC-Executive-Compensation/extract-compensation.py \
  local-filing.html --cik 123456 --accession 0000123456-26-000001
```

Before using the output, check the CIK and accession against the filing and confirm the source reports unscaled U.S. dollars. The utility does not interpret unit notes elsewhere on the page. The extractor validates identifier syntax, not their correspondence to the file. Output includes a SHA-256 content digest and the table's input line so a reviewer can trace the records back to the exact input. No network access, DB write, or existing issuer workflow is involved.

The supported format has a unique `Summary Compensation Table` caption, a single header row with distinct name/position, year, salary and total columns as labeled by Item 402, and explicit USD whole-dollar amounts. Footnote superscripts are not part of the extracted amounts. The tool refuses ambiguous captions, merged cells, missing names and amounts, duplicate executive/year rows, and other unsupported layouts rather than assuming blanks are zero or filling repeated names. Many real filings use surrounding headings instead of HTML captions or use merged layouts. Such inputs, alternate formats, and publication to the database are outside this utility's scope.
