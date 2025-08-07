// js/admin_portal_nav.js

/**
 * Handles the navigation for the admin portal sidebar.
 * This script controls which content is displayed in the main content area
 * based on the sidebar link clicked.
 */

document.addEventListener('DOMContentLoaded', () => {
    const adminMainContent = document.getElementById('adminMainContent');
    const sidebarLinks = document.querySelectorAll('.sidebar-link');
    const welcomeSection = document.getElementById('adminDashboardWelcome');

    /**
     * Updates the active state of sidebar links.
     * @param {HTMLElement} activeLink - The link that should be marked as active.
     */
    function setActiveLink(activeLink) {
        sidebarLinks.forEach(link => link.classList.remove('active'));
        if (activeLink) {
            activeLink.classList.add('active');
        }
    }

    /**
     * Clears the main content area and shows a loading indicator.
     */
    function showLoading() {
        adminMainContent.innerHTML = '<div style="text-align: center; padding: 50px;"><p style="color: #666;">Loading content...</p></div>';
    }

    /**
     * Handles clicks on sidebar navigation links.
     * @param {Event} event - The click event.
     */
    async function handleSidebarClick(event) {
        event.preventDefault();
        const targetId = event.currentTarget.id;
        setActiveLink(event.currentTarget);
        showLoading();
        switch (targetId) {
            case 'sidebar-dashboard':
                // Load analytics dashboard dynamically
                try {
                    const res = await fetch('/api/admin/analytics', { headers: { 'Authorization': 'Bearer ' + (localStorage.getItem('authToken') || '') } });
                    const data = await res.json();
                    if (res.ok && data.success) {
                        adminMainContent.innerHTML = '';
                        adminMainContent.appendChild(renderUsageLogs(data.usageLogs || []));
                        adminMainContent.appendChild(renderCalculatorStats(data.calculatorStats || {}));
                        adminMainContent.appendChild(renderSessionBreakdown(data.sessionBreakdown || {}));
                    } else {
                        adminMainContent.innerHTML = `<div style='color:red;'>${data.message || 'Failed to load analytics.'}</div>`;
                    }
                } catch (err) {
                    adminMainContent.innerHTML = `<div style='color:red;'>Network error loading analytics.</div>`;
                }
                break;
            case 'sidebar-users':
                // Load user management dynamically
                window.initUserManagement(adminMainContent);
                break;
            case 'sidebar-mentors':
                // Load mentor management dynamically
                window.initMentorManagement(adminMainContent);
                break;
            case 'sidebar-recipes':
                // Load recipe management dynamically
                window.initRecipeManagement(adminMainContent);
                break;
            case 'sidebar-mentor-applications':
                // Load mentor applications dynamically
                window.initMentorApplications(adminMainContent);
                break;
            default:
                adminMainContent.innerHTML = '<div>Section not found.</div>';
        }
    }

    // Attach event listeners to all sidebar links
    sidebarLinks.forEach(link => {
        link.addEventListener('click', handleSidebarClick);
    });

    // --- Analytics Section Dynamic Loading ---
    const analyticsSection = document.getElementById('adminAnalyticsSection');
    if (analyticsSection) {
        analyticsSection.addEventListener('section:show', function() {
            // Find the analytics content container (could be a placeholder or chart area)
            let analyticsContent = analyticsSection.querySelector('.chart-container') || analyticsSection;
            if (window.initAnalytics) {
                window.initAnalytics(analyticsContent);
            } else {
                const script = document.createElement('script');
                script.src = 'js/admin_analytics.js';
                script.onload = () => window.initAnalytics && window.initAnalytics(analyticsContent);
                document.body.appendChild(script);
            }
        });
    }

    // Optionally, trigger the dashboard view on initial load
    // This makes sure the welcome message is displayed correctly on page load
    const dashboardLink = document.getElementById('sidebar-dashboard');
    if (dashboardLink) {
        dashboardLink.click();
    }
});
