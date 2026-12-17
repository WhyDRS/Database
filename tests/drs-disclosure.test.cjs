const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const source = readFileSync(new URL('../js/main.js', `file://${__filename}`), 'utf8');
const defaults = { document: { getElementById: () => null, querySelector: () => null, addEventListener() {} } };
const { displayIssuerValue } = runInNewContext(source + '\n({ displayIssuerValue })', defaults);

test('only DRS count and percent use the Undisclosed label for missing values', () => {
    for (const column of ['DRS', 'Percent_Shares_DRSd']) {
        for (const value of [undefined, null, '', '  ', 'N/a', 'n / A']) {
            assert.equal(displayIssuerValue(column, value), 'Undisclosed');
        }
        for (const value of ['0', '0%', '23.58%', '71,800,000']) {
            assert.equal(displayIssuerValue(column, value), value);
        }
        assert.equal(displayIssuerValue(column, 0), '0');
    }
    assert.equal(displayIssuerValue('Shares_Outstanding', undefined), '');
    assert.equal(displayIssuerValue('Transfer_Agent', 'N/A'), 'N/A');
});
