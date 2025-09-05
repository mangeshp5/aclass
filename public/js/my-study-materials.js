document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('authToken');
    const authHeader = { 'Authorization': `Bearer ${token}` };
    const materialsTableBody = document.getElementById('materials-table-body');

    const loadMaterials = async () => {
        materialsTableBody.innerHTML = '<tr><td colspan="4" style="text-align:center;">Loading...</td></tr>';
        try {
            const res = await fetch('/api/study-materials/my-materials', { headers: authHeader });
            if (!res.ok) throw new Error((await res.json()).message);
            const materials = await res.json();

            if (materials.length === 0) {
                materialsTableBody.innerHTML = '<tr><td colspan="4" style="text-align:center;">No study materials have been uploaded for your batch yet.</td></tr>';
                return;
            }

            materialsTableBody.innerHTML = materials.map(m => `
                <tr>
                    <td>${m.title}</td>
                    <td>${m.description || 'N/A'}</td>
                    <td>${new Date(m.createdAt).toLocaleDateString()}</td>
                    <td>
                        <a href="/${m.filePath}" class="btn-primary btn-sm" target="_blank" download>Download</a>
                    </td>
                </tr>
            `).join('');
        } catch (error) {
            materialsTableBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:red;">${error.message}</td></tr>`;
        }
    };

    loadMaterials();
});