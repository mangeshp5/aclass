document.addEventListener('DOMContentLoaded', () => {
    const teachersTableBody = document.getElementById('teachers-table-body');
    const addTeacherForm = document.getElementById('add-teacher-form');

    const displayTeachers = async () => {
        try {
            const response = await fetch('/api/teachers');
            const teachers = await response.json();
            teachersTableBody.innerHTML = '';
            teachers.forEach(teacher => {
                const row = `<tr>
                    <td>${teacher.name}</td>
                    <td>${teacher.subject}</td>
                    <td>${teacher.contact}</td>
                    <td>${teacher.email}</td>
                    <td>${new Date(teacher.joiningDate).toLocaleDateString()}</td>
                </tr>`;
                teachersTableBody.innerHTML += row;
            });
        } catch (error) { console.error('Failed to load teachers:', error); }
    };

    addTeacherForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(addTeacherForm);
        const data = Object.fromEntries(formData.entries());

        try {
            const response = await fetch('/api/teachers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            if (response.ok) {
                addTeacherForm.reset();
                displayTeachers();
            } else {
                alert('Failed to add teacher. Email or Contact might already exist.');
                console.error(await response.json());
            }
        } catch (error) { console.error('Error submitting form:', error); }
    });
    
    displayTeachers();
});