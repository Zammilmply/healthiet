// js/admin_analytics.js
// Dynamically fetch and display analytics for admin portal
function renderUsageLogs(logs) {
    const table = document.createElement('table');
    table.className = 'analytics-table';
    table.innerHTML = `<thead><tr><th>User</th><th>Action</th><th>Timestamp</th></tr></thead><tbody></tbody>`;
    logs.forEach(log => {
        const row = document.createElement('tr');
        row.innerHTML = `<td>${log.userEmail || log.userId}</td><td>${log.action}</td><td>${new Date(log.timestamp).toLocaleString()}</td>`;
        table.querySelector('tbody').appendChild(row);
    });
    return table;
}

function renderCalculatorStats(stats) {
    const table = document.createElement('table');
    table.className = 'analytics-table';
    table.innerHTML = `<thead><tr><th>Calculator</th><th>Usage Count</th></tr></thead><tbody></tbody>`;
    Object.entries(stats).forEach(([calc, count]) => {
        const row = document.createElement('tr');
        row.innerHTML = `<td>${calc}</td><td>${count}</td>`;
        table.querySelector('tbody').appendChild(row);
    });
    return table;
}

function renderSessionBreakdown(sessions) {
    const table = document.createElement('table');
    table.className = 'analytics-table';
    table.innerHTML = `<thead><tr><th>Role</th><th>Session Count</th></tr></thead><tbody></tbody>`;
    Object.entries(sessions).forEach(([role, count]) => {
        const row = document.createElement('tr');
        row.innerHTML = `<td>${role}</td><td>${count}</td>`;
        table.querySelector('tbody').appendChild(row);
    });
    return table;
}

function renderActivityBreakdown(activities) {
    const table = document.createElement('table');
    table.className = 'analytics-table';
    table.innerHTML = `<thead><tr><th>Activity</th><th>Count</th></tr></thead><tbody></tbody>`;
    Object.entries(activities).forEach(([activity, count]) => {
        const row = document.createElement('tr');
        row.innerHTML = `<td>${activity}</td><td>${count}</td>`;
        table.querySelector('tbody').appendChild(row);
    });
    return table;
}

// Helper: fetch with auth
function fetchWithAuth(url) {
    const token = localStorage.getItem('authToken') || '';
    const baseURL = 'http://localhost:5000';
    const fullURL = url.startsWith('http') ? url : `${baseURL}${url}`;
    return fetch(fullURL, { headers: { 'Authorization': 'Bearer ' + token } });
}

// Chart.js chart instances (avoid redeclaration)
let userGrowthChartInstance = null;
let userDistributionChartInstance = null;

window.initAnalytics = async function(container) {
    container.innerHTML = '<div>Loading analytics...</div>';
    try {
        // Fetch user growth chart data
        const userGrowthRes = await fetchWithAuth('/api/logs/analytics/user-growth');
        const userGrowthData = await userGrowthRes.json();

        // Fetch user distribution chart data
        const userDistRes = await fetchWithAuth('/api/logs/analytics/user-distribution');
        const userDistData = await userDistRes.json();
        
        // Fetch recent activities (usage logs)
        const recentLogsRes = await fetchWithAuth('/api/logs/analytics/logs');
        const recentLogsData = await recentLogsRes.json();
        const logs = Array.isArray(recentLogsData.logs) ? recentLogsData.logs : [];

        container.innerHTML = `
            <div style="display:flex;flex-wrap:wrap;gap:32px;">
                <div style="flex:1;min-width:320px;">
                    <h3>User Growth</h3>
                    <canvas id="userGrowthChart"></canvas>
                </div>
                <div style="flex:1;min-width:320px;">
                    <h3>User Distribution</h3>
                    <canvas id="userDistributionChart"></canvas>
                </div>
            </div>
            <div style="margin-top:32px;">
                <h3>Recent Activities</h3>
                <div id="recentActivitiesTable"></div>
            </div>
        `;

        // Render User Growth Chart
        if (userGrowthData.success && Array.isArray(userGrowthData.data)) {
            const labels = userGrowthData.data.map(item => item._id);
            const data = userGrowthData.data.map(item => item.count);

            const ctxGrowth = document.getElementById('userGrowthChart').getContext('2d');
            if (userGrowthChartInstance) userGrowthChartInstance.destroy();
            userGrowthChartInstance = new Chart(ctxGrowth, {
                type: 'line',
                data: {
                    labels,
                    datasets: [{
                        label: 'User Growth',
                        data,
                        borderColor: 'rgba(75, 192, 192, 1)',
                        backgroundColor: 'rgba(75, 192, 192, 0.2)',
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        legend: { position: 'top' },
                        title: { display: true, text: 'User Growth Over Time' }
                    }
                }
            });
        } else {
            console.error('Failed to load user growth data:', userGrowthData.message || 'Unknown error');
        }

        // Render User Distribution Chart
        if (userDistData.success) {
            const ctxDist = document.getElementById('userDistributionChart').getContext('2d');
            if (userDistributionChartInstance) userDistributionChartInstance.destroy();
            userDistributionChartInstance = new Chart(ctxDist, {
                type: 'doughnut',
                data: {
                    labels: userDistData.labels || [],
                    datasets: [{
                        label: 'Distribution',
                        data: userDistData.data || [],
                        backgroundColor: [
                            '#007bff', '#28a745', '#ffc107', '#dc3545', '#6c757d'
                        ]
                    }]
                },
                options: {
                    responsive: true,
                    plugins: { legend: { position: 'bottom' } }
                }
            });
        } else {
            console.error('Failed to load user distribution data:', userDistData.message || 'Unknown error');
        }

        // Render recent activities table
        const recentTable = renderUsageLogs(logs.map(log => ({
            userEmail: log.userId && (log.userId.email || (log.userId.firstName + ' ' + log.userId.lastName)) || 'Guest',
            action: log.eventType || log.action || 'Unknown',
            timestamp: log.timestamp
        })));
        document.getElementById('recentActivitiesTable').appendChild(recentTable);

    } catch (err) {
        console.error('Analytics error:', err);
        container.innerHTML = `<div style='color:red;'>Failed to load analytics: ${err.message}</div>`;
    }
};window.loadAdminAnalytics = function(container) {
    if (window.initAnalytics) {
        window.initAnalytics(container);
    }
};
// Optionally, add some basic CSS for .analytics-grid and .analytics-card if not present in your stylesheet.
