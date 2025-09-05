document.addEventListener('DOMContentLoaded', () => {
    const generateDefaulterBtn = document.getElementById('generate-defaulter-report-btn');
    const defaulterReportBody = document.getElementById('defaulter-report-body');
    const collectionReportForm = document.getElementById('collection-report-form');
    const collectionReportBody = document.getElementById('collection-report-body');

    // --- Fee Defaulter Report ---
    generateDefaulterBtn.addEventListener('click', async () => {
        try {
            const response = await fetch('/api/reports/fee-defaulters');
            const defaulters = await response.json();
            defaulterReportBody.innerHTML = '<tr><td colspan="7">Loading...</td></tr>';

            if (defaulters.length === 0) {
                defaulterReportBody.innerHTML = '<tr><td colspan="7">No defaulters found. Great work!</td></tr>';
                return;
            }

            let tableHtml = '';
            defaulters.forEach(student => {
                const pendingAmount = student.totalFees - student.feesPaid;
                tableHtml += `<tr>
                    <td>${student.studentId}</td>
                    <td>${student.name}</td>
                    <td>${student.batch ? student.batch.name : 'N/A'}</td>
                    <td>${student.contact}</td>
                    <td>₹${student.totalFees}</td>
                    <td>₹${student.feesPaid}</td>
                    <td class="negative-value">₹${pendingAmount}</td>
                </tr>`;
            });
            defaulterReportBody.innerHTML = tableHtml;

        } catch (error) {
            defaulterReportBody.innerHTML = '<tr><td colspan="7">Error loading report.</td></tr>';
            console.error('Failed to generate defaulter report:', error);
        }
    });

    // --- Fee Collection Report ---
    collectionReportForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;

        if (!startDate || !endDate) {
            alert('Please select both start and end dates.');
            return;
        }

        try {
            const response = await fetch(`/api/reports/fee-collection?startDate=${startDate}&endDate=${endDate}`);
            const collections = await response.json();
            collectionReportBody.innerHTML = '<tr><td colspan="4">Loading...</td></tr>';
            
            if (collections.length === 0) {
                collectionReportBody.innerHTML = '<tr><td colspan="4">No collections found in this date range.</td></tr>';
                return;
            }

            let tableHtml = '';
            let totalCollection = 0;
            collections.forEach(fee => {
                totalCollection += fee.amount;
                tableHtml += `<tr>
                    <td>${new Date(fee.paymentDate).toLocaleDateString()}</td>
                    <td>${fee.student.name}</td>
                    <td>₹${fee.amount}</td>
                    <td>${fee.receiptNumber}</td>
                </tr>`;
            });
            
            // Add a total row
            tableHtml += `<tr class="total-row">
                <td colspan="2"><strong>Total Collection</strong></td>
                <td><strong>₹${totalCollection}</strong></td>
                <td></td>
            </tr>`;

            collectionReportBody.innerHTML = tableHtml;

        } catch (error) {
            collectionReportBody.innerHTML = '<tr><td colspan="4">Error loading report.</td></tr>';
            console.error('Failed to generate collection report:', error);
        }
    });
});