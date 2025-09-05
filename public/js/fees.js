document.addEventListener('DOMContentLoaded', () => {
    const studentSelect = document.getElementById('student-select');
    const collectFeeForm = document.getElementById('collect-fee-form');
    const feesTableBody = document.getElementById('fees-table-body');

    const populateStudents = async () => {
        const res = await fetch('/api/students?status=active');
        const students = await res.json();
        studentSelect.innerHTML = '<option value="">Select a Student</option>';
        students.forEach(s => {
            studentSelect.innerHTML += `<option value="${s._id}" data-batch="${s.batch._id}">${s.name} (${s.studentId})</option>`;
        });
    };

    const displayFeeRecords = async () => {
        const res = await fetch('/api/fees');
        const records = await res.json();
        feesTableBody.innerHTML = '';
        records.forEach(r => {
            feesTableBody.innerHTML += `<tr>
                <td>${r.receiptNumber}</td>
                <td>${r.student.name}</td>
                <td>₹${r.amount}</td>
                <td>${new Date(r.paymentDate).toLocaleDateString()}</td>
                <td>${r.paymentMethod}</td>
            </tr>`;
        });
    };

    collectFeeForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const selectedOption = studentSelect.options[studentSelect.selectedIndex];
        const formData = new FormData(collectFeeForm);
        const data = Object.fromEntries(formData.entries());
        data.batch = selectedOption.dataset.batch; // Get batch from selected student

        await fetch('/api/fees', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        collectFeeForm.reset();
        displayFeeRecords();
    });

    populateStudents();
    displayFeeRecords();
});