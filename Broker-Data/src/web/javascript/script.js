document.addEventListener("DOMContentLoaded", function () {
    const loadingOverlay = document.getElementById('loading-overlay');
    const dataTableElement = document.getElementById('data-table');

    function loadData() {
        fetch('/Broker-Data/data/DRSGME_Broker_Guides.json')
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
            })
            .then(jsonData => {
                if (!Array.isArray(jsonData?.fields) || !jsonData.fields.every(field => typeof field === 'string')
                    || !Array.isArray(jsonData.data) || !jsonData.data.length || !jsonData.data.every(Array.isArray)) {
                    throw new Error('Data is empty or not in the expected format');
                }
                const textRenderer = $.fn.dataTable.render.text();
                const columns = jsonData.fields.map((field, index) => ({
                    data: index,
                    title: textRenderer.display(field),
                    defaultContent: '',
                    render: textRenderer
                }));
                $(document).ready(function () {
                    var table = $('#data-table').DataTable({
                        data: jsonData.data,
                        columns: columns,
                        dom: '<"top"Bf>rt<"bottom"lip><"clear">',
                        buttons: ['colvis'],
                        stateSave: true,
                        autoWidth: false
                    });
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
