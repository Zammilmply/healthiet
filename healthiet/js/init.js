// Universal initialization script for all pages
// Include this script after auth.js to set up page-specific functionality

document.addEventListener('DOMContentLoaded', function() {
    // Initialize based on current page
    const currentPage = window.location.pathname.split('/').pop();
    
    // Page-specific initialization
    switch (currentPage) {
        case 'admin_portal.html':
            initAdminPortal();
            break;
        case 'mentee_dashboard.html':
            initMenteeDashboard();
            break;
        case 'mentor_dashboard.html':
            initMentorDashboard();
            break;
        case 'bmi.html':
            initBMIPage();
            break;
        case 'caloriecalculator.html':
            initCaloriePage();
            break;
        case 'auth.html':
            initAuthPage();
            break;
        case 'mentor_management.html':
            initMentorManagement();
            break;
        case 'user_management.html':
            initUserManagement();
            break;
        default:
            initPublicPage();
    }
});

function initAdminPortal() {
    // Admin portal requires admin role
    if (!window.authManager.requireAuth('Admin')) {
        return;
    }
    console.log('Admin portal initialized');
}

function initMenteeDashboard() {
    // Mentee dashboard requires mentee role
    if (!window.authManager.requireAuth('Mentee')) {
        return;
    }
    console.log('Mentee dashboard initialized');
}

function initMentorDashboard() {
    // Mentor dashboard requires mentor role
    if (!window.authManager.requireAuth('Mentor')) {
        return;
    }
    console.log('Mentor dashboard initialized');
}

function initBMIPage() {
    // BMI page is public but enhance with auth features
    console.log('BMI calculator initialized');
    
    // Override the BMI logging function to use our centralized system
    window.logBMICalculation = function(inputs, results) {
        if (window.authManager) {
            window.authManager.logActivity('BMI_CALCULATION', {
                bmi: results.bmi,
                category: results.category,
                inputs: inputs
            });
        }
    };
}

function initCaloriePage() {
    // Calorie page is public but enhance with auth features
    console.log('Calorie calculator initialized');
    
    // Override the calorie logging function to use our centralized system
    window.logCalorieCalculation = function(inputs, results) {
        if (window.authManager) {
            window.authManager.logActivity('CALORIE_CALCULATION', {
                calories: results.calories,
                bmr: results.bmr,
                inputs: inputs
            });
        }
    };
}

function initAuthPage() {
    // Auth page - redirect if already logged in
    if (window.authManager.isAuthenticated()) {
        window.authManager.redirectToDashboard();
        return;
    }
    console.log('Auth page initialized');
}

function initMentorManagement() {
    // Mentor management requires admin role
    if (!window.authManager.requireAuth('Admin')) {
        return;
    }
    console.log('Mentor management initialized');
}

function initUserManagement() {
    // User management requires admin role
    if (!window.authManager.requireAuth('Admin')) {
        return;
    }
    console.log('User management initialized');
}

function initPublicPage() {
    // Public pages don't require auth but show different UI based on login status
    console.log('Public page initialized');
}

// Global error handler for authentication errors
window.addEventListener('unhandledrejection', function(event) {
    if (event.reason && event.reason.message === 'Unauthorized') {
        console.warn('Authentication error caught:', event.reason);
        event.preventDefault(); // Prevent the error from being logged to console
    }
});

// Global fetch wrapper that handles auth errors
const originalFetch = window.fetch;
window.fetch = function(...args) {
    return originalFetch.apply(this, args)
        .then(response => {
            if (response.status === 401 && window.authManager) {
                window.authManager.handleUnauthorized();
            }
            return response;
        });
};
