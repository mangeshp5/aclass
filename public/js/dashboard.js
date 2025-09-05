document.addEventListener('DOMContentLoaded', () => {
    const fetchDashboardData = async () => {
        try {
            const response = await fetch('/api/dashboard/stats');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            updateDashboardUI(data);
        } catch (error) {
            console.error('Failed to fetch dashboard data:', error);
            // Display an error message on the UI
            document.querySelector('.dashboard').innerHTML = `<p style="color: red; text-align: center;">Could not load dashboard data. Please check the server connection.</p>`;
        }
    };

    const updateDashboardUI = (data) => {
        const formatInr = (num) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(num);
        const formatInrLakhs = (num) => {
            const val = num / 100000;
            return val.toFixed(val >= 1 ? 2 : 2) + 'L';
        }

        // Sidebar Quick Stats
        document.getElementById('qs-students').textContent = data.totalStudents;
        document.getElementById('qs-batches').textContent = data.activeBatches;
        document.getElementById('qs-revenue').textContent = `₹${formatInrLakhs(data.monthlyRevenue)}`;

        // Main Stat Cards
        document.getElementById('total-students').textContent = data.totalStudents;
        document.getElementById('students-change').textContent = `↑ +${data.studentsThisMonth} this month`;
        document.getElementById('student-capacity-bar').style.width = `${data.studentCapacityPercentage}%`;
        document.getElementById('student-capacity-label').textContent = `${data.studentCapacityPercentage}% of capacity`;

        document.getElementById('active-batches').textContent = data.activeBatches;
        
        document.getElementById('monthly-revenue').textContent = `₹${formatInr(data.monthlyRevenue)}`;
        document.getElementById('revenue-change').textContent = `↑ +${data.revenueChangePercentage}% from last month`;
        document.getElementById('revenue-target-bar').style.width = `${data.revenueTargetPercentage}%`;
        document.getElementById('revenue-target-label').textContent = `${data.revenueTargetPercentage}% of target`;
        
        document.getElementById('pending-fees').textContent = `₹${formatInr(data.pendingFees)}`;
        document.getElementById('pending-fees-students').textContent = `▲ ${data.studentsWithPendingFees} students`;
        
        // Performance Metrics
        const perf = data.performanceMetrics;
        document.getElementById('avg-attendance').textContent = `${perf.averageAttendance}%`;
        document.getElementById('avg-attendance-bar').style.width = `${perf.averageAttendance}%`;
        
        document.getElementById('fee-collection').textContent = `${perf.feeCollection}%`;
        document.getElementById('fee-collection-bar').style.width = `${perf.feeCollection}%`;
    };

    fetchDashboardData();
});