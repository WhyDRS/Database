const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const source = read('js/purchase-plan-sources.js');
const walmart = { CIK: '0000104169', CUSIP: '931142103', Ticker: 'WMT' };

function element(tag = 'div') {
    return { tag, children: [], append(...items) { this.children.push(...items); } };
}

function fixture(record) {
    const document = {
        getElementById: () => null,
        querySelector: () => results,
        addEventListener: () => {},
        createElement: element
    };
    const results = {
        set innerHTML(value) { this.cards = []; },
        insertAdjacentHTML(position, value) {
            assert.equal(position, 'beforeend');
            assert.match(value, /direct-registration-details/);
            const details = element();
            this.lastElementChild = { querySelector: () => details };
            this.cards.push(details);
        }
    };
    const ctx = vm.createContext({ document, URL, console, results });
    vm.runInContext(source + '\n' + read('js/main.js'), ctx);
    if (record) vm.runInContext(`purchasePlanSources.set('104169:931142103', ${JSON.stringify(record)})`, ctx);
    return ctx;
}

test('renders a public information link in the real issuer search path', () => {
    const ctx = fixture();
    ctx.rows = [walmart];
    vm.runInContext("databaseData = rows; searchDatabase('WMT', true)", ctx);
    const [row] = ctx.results.cards[0].children;
    assert.equal(row.children[0].textContent, 'Direct Purchase Plan Information');
    assert.equal(row.children[2].href, 'https://stock.walmart.com/company-information/faq');
    assert.equal(row.children[2].rel, 'noopener noreferrer');
});

test('does not match a reused ticker or a different security', () => {
    const ctx = fixture();
    for (const company of [{ ...walmart, CIK: '104170' }, { ...walmart, CUSIP: '931142104' }]) {
        ctx.company = company;
        ctx.container = element();
        vm.runInContext('addPurchasePlanInformation(container, company)', ctx);
        assert.equal(ctx.container.children.length, 0);
    }
});

test('ignores unusable sources without inserting a link', () => {
    for (const url of ['http://example.org', 'https://user@example.org', 'not-a-url']) {
        const ctx = fixture({ url, source: 'Test', checked: '2026-12-19' });
        ctx.company = walmart;
        ctx.container = element();
        vm.runInContext('addPurchasePlanInformation(container, company)', ctx);
        assert.equal(ctx.container.children.length, 0);
    }
});
