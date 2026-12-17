const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const source = readFileSync(new URL('../js/main.js', `file://${__filename}`), 'utf8');
const document = { getElementById: () => null, querySelector: () => null, addEventListener() {} };
const api = runInNewContext(source + '\n({ formatRecordTimestamp, provenanceLink })', { document, URL });

test('record timestamps preserve UTC and reject invalid calendar dates', () => {
    assert.equal(api.formatRecordTimestamp('2024-08-03 15:29:26'), '2024-08-03 15:29:26 UTC');
    assert.equal(api.formatRecordTimestamp('2024-02-29T12:34:56Z'), '2024-02-29 12:34:56 UTC');
    for (const value of ['', '2025-02-29T12:34:56Z', '2024-02-03T12:34:56+03:00', null]) {
        assert.equal(api.formatRecordTimestamp(value), '');
    }
});

test('only original HTTPS references are displayed as provenance links', () => {
    assert.equal(api.provenanceLink('https://www.sec.gov/Archives/edgar/'), 'https://www.sec.gov/Archives/edgar/');
    for (const value of ['', 'http://issuer.example/', '../sources', 'https://name@issuer.example/', null]) {
        assert.equal(api.provenanceLink(value), '');
    }
});
