const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const source = readFileSync(new URL('../js/main.js', `file://${__filename}`), 'utf8');
const document = { getElementById: () => null, querySelector: () => null, addEventListener() {} };
const api = runInNewContext(source + '\n({ issuerWebsite, issuerText })', { document, URL });

test('issuer values retain literal punctuation and finite zero', () => {
    assert.equal(api.issuerText('Example <Class A> & Co.'), 'Example <Class A> & Co.');
    assert.equal(api.issuerText(0), '0');
    assert.equal(api.issuerText({ name: 'Example' }), 'N/A');
});

test('issuer link validation accepts complete web URLs only', () => {
    assert.equal(api.issuerWebsite('https://issuer.example/reports'), 'https://issuer.example/reports');
    assert.equal(api.issuerWebsite('http://issuer.example'), 'http://issuer.example/');
    for (const value of ['ftp://issuer.example/files', '../reports', 'https://name@issuer.example', '', null]) {
        assert.equal(api.issuerWebsite(value), null);
    }
});
