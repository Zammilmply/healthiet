/**
 * Universal Auth Initializer
 * Include this script in every HTML page to ensure consistent authentication
 */

document.addEventListener('DOMContentLoaded', function() {
    // Initialize authentication system
    if (window.initAuth) {
        window.initAuth();
    }
    
    // Page-specific protection based on current page
    const currentPage = window.location.pathname.toLowerCase();
    
    // Admin pages - require Admin role
    if (currentPage.includes('admin')) {
        window.protectPage(['Admin']);
    }
    
    // Mentor pages - require Mentor role
    else if (currentPage.includes('mentor') && !currentPage.includes('mentee')) {
        if (!window.isLoggedIn()) {
            window.location.href = 'auth.html';
        } else {
            const userRole = window.getUserRole();
            console.log('Mentor page access check - Current page:', currentPage, 'User role:', userRole);
            
            // Only mentors and admins should access mentor pages
            if (userRole !== 'Mentor' && userRole !== 'Admin') {
                console.log('User is not a mentor or admin, redirecting to appropriate dashboard');
                window.redirectToDashboard();
            }
        }
    }
    
    // Mentee dashboard - require Mentee role
    else if (currentPage.includes('mentee')) {
        window.protectPage(['Mentee', 'Admin']);
    }
    
    // User management pages - require authentication
    else if (currentPage.includes('user_management') || currentPage.includes('mentor_management')) {
        window.protectPage(['Admin']);
    }
    
    // Profile/dashboard pages - require any authenticated user
    else if (currentPage.includes('dashboard') || currentPage.includes('profile')) {
        window.protectPage();
    }
});

// Enhanced logging with authentication context
if (window.logActivity) {
    const originalLogActivity = window.logActivity;
    window.logActivity = function(activityType, details = {}) {
        // Add authentication context to all activity logs
        const authContext = {
            ...details,
            userId: window.getUserId(),
            userRole: window.getUserRole(),
            sessionId: window.getSessionId()
        };
        return originalLogActivity(activityType, authContext);
    };
}

// Auto-update auth UI when authentication state changes
let authCheckInterval;

function startAuthMonitoring() {
    // Check auth status every 30 seconds
    authCheckInterval = setInterval(() => {
        if (!window.isLoggedIn() && !window.location.pathname.includes('auth.html')) {
            // Token expired, redirect to login
            window.location.href = 'auth.html';
        }
    }, 30000);
}

function stopAuthMonitoring() {
    if (authCheckInterval) {
        clearInterval(authCheckInterval);
    }
}

// Start monitoring if authenticated
if (window.isLoggedIn && window.isLoggedIn()) {
    startAuthMonitoring();
}

// Stop monitoring on page unload
window.addEventListener('beforeunload', stopAuthMonitoring);
