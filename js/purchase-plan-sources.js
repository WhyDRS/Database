// Public issuer or transfer-agent information pages, not enrollment links.
// Keep records separate from the generated SEC issuer data.
const purchasePlanSources = new Map([
    ['104169:931142103', {
        url: 'https://stock.walmart.com/company-information/faq',
        source: 'Walmart Investor Relations',
        checked: '2026-12-19'
    }]
]);

function addPurchasePlanInformation(container, company) {
    if (!container) return;

    const cik = String(company.CIK ?? '').trim();
    const cusip = String(company.CUSIP ?? '').trim().toUpperCase();
    if (!/^\d{1,10}$/.test(cik) || !/^[A-Z0-9]{9}$/.test(cusip)) return;

    const entry = purchasePlanSources.get(`${cik.replace(/^0+(?=\d)/, '')}:${cusip}`);
    if (!entry) return;

    let url;
    try {
        url = new URL(entry.url);
    } catch {
        return;
    }
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return;

    const row = document.createElement('div');
    const label = document.createElement('strong');
    label.textContent = 'Direct Purchase Plan Information';
    const link = document.createElement('a');
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = entry.source;
    link.title = `Source checked ${entry.checked}`;
    row.append(label, ' ', link);
    container.append(row);
}
