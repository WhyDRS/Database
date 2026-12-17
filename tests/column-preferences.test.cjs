const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const source = readFileSync(new URL('../js/database-table.js', `file://${__filename}`), 'utf8');
const available = ['Ticker', 'Exchange', 'Company_Name_Issuer', 'Transfer_Agent', 'CIK'];
const defaults = available.slice(0, -1);

function fixture(localStorage) {
    const document = { getElementById: () => null, addEventListener() {} };
    return runInNewContext(source + '\n({ restoreColumnPreference, saveColumnPreference })', { document, localStorage });
}

test('table preferences validate saved column names and reset to defaults', () => {
    let stored = null;
    const { restoreColumnPreference, saveColumnPreference } = fixture({
        getItem: () => stored,
        setItem: (_, json) => { stored = json; },
        removeItem: () => { stored = null; },
    });
    const restore = () => Array.from(restoreColumnPreference(available));
    assert.deepEqual(restore(), defaults);
    saveColumnPreference(['CIK', 'OldColumn', 'Ticker', 'CIK']);
    assert.deepEqual(restore(), ['CIK', 'Ticker']);
    saveColumnPreference(null);
    assert.equal(stored, null);
    assert.deepEqual(restore(), defaults);
    stored = '{';
    assert.deepEqual(restore(), defaults);
    stored = '["Unknown"]';
    assert.deepEqual(restore(), defaults);
});

test('denied local storage falls back without breaking the table', () => {
    const denied = () => { throw new Error('Storage disabled'); };
    const { restoreColumnPreference, saveColumnPreference } = fixture({
        getItem: denied, setItem: denied, removeItem: denied,
    });
    assert.deepEqual(Array.from(restoreColumnPreference(available)), defaults);
    assert.doesNotThrow(() => saveColumnPreference(['CIK']));
    assert.doesNotThrow(() => saveColumnPreference(null));
});
