/**
 * Centralized Authentication System for Healthiet Application
 * This file provides consistent authentication across all pages
 */

// Prevent double-loading
if (typeof window.AUTH_CONFIG_LOADED !== 'undefined') {
    console.log('Auth config already loaded, skipping...');
} else {
    window.AUTH_CONFIG_LOADED = true;

// Configuration - only declare if not already defined
if (typeof AUTH_CONFIG === 'undefined') {
    var AUTH_CONFIG = {
        API_BASE_URL: 'http://localhost:5000',
        TOKEN_KEY: 'authToken',
        ROLE_KEY: 'userRole',
        USER_ID_KEY: 'userId',
        SESSION_ID_KEY: 'sessionId'
    };
}

// Store authentication data
function setAuthToken(token, userRole, userId) {
    localStorage.setItem(AUTH_CONFIG.TOKEN_KEY, token);
    localStorage.setItem(AUTH_CONFIG.ROLE_KEY, userRole || 'Public');
    
    if (userId) {
        localStorage.setItem(AUTH_CONFIG.USER_ID_KEY, userId);
    }
    
    // Trigger storage event for other tabs/windows
    window.dispatchEvent(new Event('storage'));
}

// Retrieve JWT token from localStorage
function getAuthToken() {
    return localStorage.getItem(AUTH_CONFIG.TOKEN_KEY) || localStorage.getItem('token') || '';
}

// Retrieve user role from localStorage
function getUserRole() {
    return localStorage.getItem(AUTH_CONFIG.ROLE_KEY) || 'Public';
}

// Retrieve user ID from localStorage
function getUserId() {
    return localStorage.getItem(AUTH_CONFIG.USER_ID_KEY);
}

// Get session ID
function getSessionId() {
    let sessionId = localStorage.getItem(AUTH_CONFIG.SESSION_ID_KEY);
    if (!sessionId) {
        sessionId = 'sess_' + Math.random().toString(36).substr(2, 10) + '_' + Date.now();
        localStorage.setItem(AUTH_CONFIG.SESSION_ID_KEY, sessionId);
    }
    return sessionId;
}

// Check if user is logged in
function isLoggedIn() {
    const token = getAuthToken();
    if (!token) return false;
    
    try {
        // Check if token is expired
        const payload = JSON.parse(atob(token.split('.')[1]));
        const currentTime = Math.floor(Date.now() / 1000);
        return payload.exp > currentTime;
    } catch (e) {
        return false;
    }
}

// Remove authentication data (logout)
function removeAuthToken() {
    localStorage.removeItem(AUTH_CONFIG.TOKEN_KEY);
    localStorage.removeItem(AUTH_CONFIG.ROLE_KEY);
    localStorage.removeItem(AUTH_CONFIG.USER_ID_KEY);
    localStorage.removeItem('token'); // Legacy support
    localStorage.removeItem('menteeLoggedIn'); // Legacy support
    localStorage.removeItem('mentorLoggedIn'); // Legacy support
    localStorage.removeItem('isLoggedIn'); // Legacy support
    
    // Trigger storage event for other tabs/windows
    window.dispatchEvent(new Event('storage'));
}

// Enhanced fetch with authentication
function authFetch(url, options = {}) {
    const token = getAuthToken();
    const headers = options.headers || {};
    
    // Add authorization header if token exists
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    // Add content type if not specified
    if (!headers['Content-Type'] && (options.method === 'POST' || options.method === 'PUT')) {
        headers['Content-Type'] = 'application/json';
    }
    
    // Handle relative URLs
    const fullUrl = url.startsWith('http') ? url : `${AUTH_CONFIG.API_BASE_URL}${url}`;
    
    return fetch(fullUrl, { 
        ...options, 
        headers,
        mode: 'cors'
    }).then(response => {
        // Handle unauthorized responses
        if (response.status === 401) {
            removeAuthToken();
            if (window.location.pathname !== '/auth.html') {
                window.location.href = 'auth.html';
            }
        }
        return response;
    });
}

// Login function
async function login(email, password) {
    try {
        const response = await fetch(`${AUTH_CONFIG.API_BASE_URL}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok && data.token) {
            setAuthToken(data.token, data.user?.role, data.user?.id);
            return { success: true, user: data.user };
        } else {
            return { success: false, message: data.message || 'Login failed' };
        }
    } catch (error) {
        return { success: false, message: 'Network error during login' };
    }
}

// Register function
async function register(userData) {
    try {
        const response = await fetch(`${AUTH_CONFIG.API_BASE_URL}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });
        
        const data = await response.json();
        
        if (response.ok && data.token) {
            setAuthToken(data.token, data.user?.role, data.user?.id);
            return { success: true, user: data.user };
        } else {
            return { success: false, message: data.message || 'Registration failed' };
        }
    } catch (error) {
        return { success: false, message: 'Network error during registration' };
    }
}

// Logout function
function logout() {
    removeAuthToken();
    window.location.href = 'auth.html';
}

// Get current user profile
async function getCurrentUser() {
    if (!isLoggedIn()) return null;
    
    try {
        const response = await authFetch('/api/auth/profile');
        const data = await response.json();
        
        if (response.ok && data.user) {
            return data.user;
        }
        return null;
    } catch (error) {
        return null;
    }
}

// Check if user has specific role
function hasRole(requiredRole) {
    const userRole = getUserRole();
    if (Array.isArray(requiredRole)) {
        return requiredRole.includes(userRole);
    }
    return userRole === requiredRole;
}

// Redirect to appropriate dashboard based on role
function redirectToDashboard() {
    const role = getUserRole();
    const dashboardUrl = getDashboardUrl(role);
    window.location.href = dashboardUrl;
}

// Protect page - redirect if not authenticated or wrong role
function protectPage(requiredRoles = null) {
    if (!isLoggedIn()) {
        window.location.href = 'auth.html';
        return false;
    }
    
    if (requiredRoles && !hasRole(requiredRoles)) {
        // Redirect to appropriate dashboard if wrong role
        redirectToDashboard();
        return false;
    }
    
    return true;
}

// Update UI based on authentication status
function updateAuthUI() {
    const isAuth = isLoggedIn();
    const userRole = getUserRole();
    
    // Handle sign in button
    const signInButton = document.getElementById('signInButton');
    if (signInButton) {
        signInButton.style.display = isAuth ? 'none' : '';
    }
    
    // Handle profile icon
    const existingIcon = document.getElementById('profileIcon');
    if (existingIcon && existingIcon.parentNode) {
        existingIcon.parentNode.remove();
    }
    
    if (isAuth) {
        const mainHeader = document.getElementById('mainHeader') || 
                          document.getElementById('header') || 
                          document.querySelector('header');
        
        if (mainHeader && !document.getElementById('profileIcon')) {
            const dashboardUrl = getDashboardUrl(userRole);
            const profileLink = document.createElement('a');
            profileLink.href = dashboardUrl;
            profileLink.innerHTML = `<i class="bi bi-person-circle user-profile-icon" id="profileIcon" title="Profile"></i>`;
            profileLink.style.marginLeft = '16px';
            mainHeader.appendChild(profileLink);
        }
    }
    
    // Handle logout buttons
    const logoutButtons = document.querySelectorAll('#adminLogoutBtn, #logoutButton, .logout-btn');
    logoutButtons.forEach(btn => {
        btn.addEventListener('click', logout);
    });
}

// Initialize authentication system
function initAuth() {
    // Listen for storage changes (for multi-tab support)
    window.addEventListener('storage', updateAuthUI);
    
    // Update UI on page load
    updateAuthUI();
    
    // Auto-redirect if on auth page but already logged in (with anti-loop protection)
    if (window.location.pathname.includes('auth.html') && isLoggedIn()) {
        // Prevent infinite redirects by checking if we just came from a dashboard
        const referrer = document.referrer;
        const isFromDashboard = referrer.includes('dashboard') || referrer.includes('admin_portal');
        
        if (!isFromDashboard) {
            setTimeout(() => redirectToDashboard(), 100); // Small delay to prevent race conditions
        }
    }
}

// Expose functions globally
window.setAuthToken = setAuthToken;
window.getAuthToken = getAuthToken;
window.removeAuthToken = removeAuthToken;
window.isLoggedIn = isLoggedIn;
window.authFetch = authFetch;
window.getUserRole = getUserRole;
window.getUserId = getUserId;
window.getSessionId = getSessionId;
window.login = login;
window.register = register;
window.logout = logout;
window.getCurrentUser = getCurrentUser;
window.hasRole = hasRole;
window.redirectToDashboard = redirectToDashboard;
window.protectPage = protectPage;
window.updateAuthUI = updateAuthUI;
window.initAuth = initAuth;

// Dashboard URL mapping
function getDashboardUrl(role) {
    switch (role) {
        case 'Admin':
            return 'admin_portal.html';
        case 'Mentor':
            return 'mentor_dashboard.html';
        case 'Mentee':
            return 'mentee_dashboard.html'; 
        default:
            return 'auth.html';
    }
}

} // Close the conditional block for preventing double-loading
