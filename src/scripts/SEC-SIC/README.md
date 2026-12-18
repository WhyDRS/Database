# Preview issuer industries by SEC SIC

The SEC's [EDGAR submissions API](https://www.sec.gov/search-filings/edgar-application-programming-interfaces) provides filer metadata by CIK, and its [SIC list](https://www.sec.gov/search-filings/standard-industrial-classification-sic-code-list) explains the classification system. Use trusted local SEC submissions snapshots named `CIK##########.json`; this script does not download them or verify their origin.

```sh
python3 src/scripts/SEC-SIC/preview-industry.py data/Issuers/Main_Database.json local-submissions > issuer-industry-preview.json
```

The preview preserves the issuer rows, joins on padded CIK (not ticker), and adds `SEC_SIC` and `SEC_Industry` columns. Missing matches stay blank. Do not replace the published database with this output without reviewing the source snapshots, match coverage and freshness. In a disposable local site using the reviewed preview file, use **Select Columns** to display SEC Industry; the table search already searches visible columns. This is a filer classification and not necessarily a share-class or business-segment classification. The script does not update the database, schedule automation, or change the live website.
