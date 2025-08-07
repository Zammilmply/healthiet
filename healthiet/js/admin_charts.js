// Admin Charts Management
let userGrowthChart = null;
let userDistributionChart = null;

// Initialize charts
function initializeCharts() {
    // User Growth Chart
    const userGrowthCtx = document.getElementById('userGrowthChart');
    if (userGrowthCtx) {
        userGrowthChart = new Chart(userGrowthCtx.getContext('2d'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'User Growth',
                    data: [],
                    borderColor: '#126663',
                    backgroundColor: 'rgba(18,102,99,0.08)',
                    fill: true,
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true } }
            }
        });
    }

    // User Distribution Chart
    const userDistributionCtx = document.getElementById('userDistributionChart');
    if (userDistributionCtx) {
        userDistributionChart = new Chart(userDistributionCtx.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: ['Mentees', 'Mentors', 'Admins'],
                datasets: [{
                    label: 'User Distribution',
                    data: [],
                    backgroundColor: [
                        'rgba(33,150,243,0.5)',
                        'rgba(76,175,80,0.5)',
                        'rgba(244,67,54,0.5)',
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { position: 'bottom' } }
            }
        });
    }
}

// Helper to fetch JSON with auth
async function fetchWithAuth(url) {
    const token = localStorage.getItem('authToken') || localStorage.getItem('token') || '';
    // Use localhost:3000 as backend server
    const baseUrl = 'http://localhost:5000';
    const fullUrl = url.startsWith('http') ? url : `${baseUrl}${url}`;
    try {
        const res = await fetch(fullUrl, { 
            headers: { 'Authorization': 'Bearer ' + token },
            mode: 'cors'
        });
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        return await res.json();
    } catch (error) {
        console.error('Fetch error:', error);
        return { success: false, error: error.message };
    }
}

// Function to update user growth chart based on period
async function updateUserGrowthChart(period = 'month') {
    if (!userGrowthChart) return;
    
    try {
        const growthRes = await fetchWithAuth(`/api/logs/analytics/user-growth?period=${period}`);
        if (growthRes.success && growthRes.data) {
            const labels = growthRes.data.map(item => item.label || item._id);
            const data = growthRes.data.map(item => item.count || 0);
            
            userGrowthChart.data.labels = labels;
            userGrowthChart.data.datasets[0].data = data;
            userGrowthChart.update();
        } else {
            console.error('Failed to load user growth data:', growthRes);
        }
    } catch (error) {
        console.error('Error updating user growth chart:', error);
    }
}

// Function to update user distribution chart
async function updateUserDistributionChart() {
    if (!userDistributionChart) return;
    
    try {
        const distributionRes = await fetchWithAuth('/api/logs/analytics/user-distribution');
        if (distributionRes.labels && distributionRes.data) {
            userDistributionChart.data.labels = distributionRes.labels;
            userDistributionChart.data.datasets[0].data = distributionRes.data;
            userDistributionChart.update();
        } else {
            console.error('Failed to load user distribution data:', distributionRes);
        }
    } catch (error) {
        console.error('Error updating user distribution chart:', error);
    }
}

// Initialize charts when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Wait for Chart.js to be available
    if (typeof Chart !== 'undefined') {
        initializeCharts();
        
        // Load initial data
        updateUserGrowthChart('month');
        updateUserDistributionChart();
        
        // Add event listeners for period buttons
        const weekBtn = document.getElementById('userGrowthWeek');
        const monthBtn = document.getElementById('userGrowthMonth');
        const yearBtn = document.getElementById('userGrowthYear');
        
        if (weekBtn) {
            weekBtn.addEventListener('click', function() {
                document.querySelectorAll('.chart-actions button').forEach(btn => btn.classList.remove('active'));
                this.classList.add('active');
                updateUserGrowthChart('week');
            });
        }
        
        if (monthBtn) {
            monthBtn.addEventListener('click', function() {
                document.querySelectorAll('.chart-actions button').forEach(btn => btn.classList.remove('active'));
                this.classList.add('active');
                updateUserGrowthChart('month');
            });
        }
        
        if (yearBtn) {
            yearBtn.addEventListener('click', function() {
                document.querySelectorAll('.chart-actions button').forEach(btn => btn.classList.remove('active'));
                this.classList.add('active');
                updateUserGrowthChart('year');
            });
        }
    } else {
        console.error('Chart.js not loaded');
    }
});

// Export functions for global use
window.updateUserGrowthChart = updateUserGrowthChart;
window.updateUserDistributionChart = updateUserDistributionChart;
