document.addEventListener("DOMContentLoaded", function () {
    const loadingOverlay = document.getElementById('loading-overlay');
    const dataTableElement = document.getElementById('data-table');

    const countrySelect = document.getElementById('broker-country');
    const aliases = { UK: 'GB', Cyprus: 'CY', Israel: 'IL', Singapore: 'SG' };
    const names = new Intl.DisplayNames(['en'], { type: 'region' });
    const regions = value => String(value ?? '').replace(/\([^)]*\)/g, '').trim().split(/\s+/)
        .map(part => aliases[part] || part).filter(part => /^[A-Z]{2}$/.test(part));

    function loadData() {
        fetch('/Broker-Data/data/DRSGME_Broker_Guides.json')
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
            })
            .then(jsonData => {
                if (!jsonData.fields || !jsonData.data || !Array.isArray(jsonData.data) || jsonData.data.length === 0) {
                    throw new Error('Data is empty or not in the expected format');
                }
                const columns = jsonData.fields.map(field => ({
                    data: null,
                    title: field,
                    render: function (data, type, row, meta) {
                        return row[meta.col];
                    }
                }));
                $(document).ready(function () {
                    const countryColumn = jsonData.fields.indexOf('Country');
                    if (countryColumn >= 0) {
                        const codes = [...new Set(jsonData.data.flatMap(row => regions(row[countryColumn])))];
                        codes.sort((a, b) => names.of(a).localeCompare(names.of(b)));
                        for (const code of codes) {
                            countrySelect.add(new Option(names.of(code) + ' (' + code + ')', code));
                        }
                        countrySelect.disabled = !codes.length;
                        $.fn.dataTable.ext.search.push((settings, _searchData, _index, row) =>
                            settings.nTable !== dataTableElement || !countrySelect.value ||
                            regions(row[countryColumn]).includes(countrySelect.value)
                        );
                    }
                    const table = $('#data-table').DataTable({
                        data: jsonData.data,
                        columns: columns,
                        dom: '<"top"Bf>rt<"bottom"lip><"clear">',
                        buttons: ['colvis'],
                        stateSave: true,
                        autoWidth: false
                    });
                    countrySelect.addEventListener('change', () => table.draw());
                    loadingOverlay.classList.add('hidden');
                    dataTableElement.classList.remove('hidden');
                });
            })
            .catch(error => {
                console.error('Error loading the data:', error.message);
                loadingOverlay.classList.add('hidden');
                dataTableElement.textContent = 'Failed to load data. Please try again later.';
                dataTableElement.classList.remove('hidden');
            });
    }
    loadData();
});
