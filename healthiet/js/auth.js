// Centralized Authentication System
// This file provides authentication functionality for all pages

class AuthManager {
    constructor() {
        this.baseURL = 'http://localhost:5000';
        this.tokenKey = 'authToken';
        this.userKey = 'currentUser';
        this.init();
    }

    init() {
        // Auto-check authentication status on page load
        this.checkAuthStatus();
        
        // Listen for storage changes (logout from another tab)
        window.addEventListener('storage', (e) => {
            if (e.key === this.tokenKey && !e.newValue) {
                this.handleLogout();
            }
        });
    }

    // Get stored token
    getToken() {
        return localStorage.getItem(this.tokenKey) || localStorage.getItem('token');
    }

    // Get stored user data
    getUser() {
        const userStr = localStorage.getItem(this.userKey);
        return userStr ? JSON.parse(userStr) : null;
    }

    // Set authentication data
    setAuth(token, user) {
        localStorage.setItem(this.tokenKey, token);
        localStorage.setItem('token', token); // Backward compatibility
        localStorage.setItem(this.userKey, JSON.stringify(user));
        
        // Backward compatibility with old auth system
        localStorage.setItem('userRole', user.role);
        localStorage.setItem('userId', user._id || user.id);
        
        this.updateUIForLoggedInUser(user);
    }

    // Clear authentication data
    clearAuth() {
        // Clear all possible auth-related items
        localStorage.removeItem(this.tokenKey);
        localStorage.removeItem('token');
        localStorage.removeItem(this.userKey);
        localStorage.removeItem('sessionId');
        
        // Backward compatibility with old auth system
        localStorage.removeItem('userRole');
        localStorage.removeItem('userId');
        
        // Clear any legacy auth items that might cause auto-login
        localStorage.removeItem('mentorLoggedIn');
        localStorage.removeItem('menteeLoggedIn');
        localStorage.removeItem('adminLoggedIn');
        localStorage.removeItem('loggedIn');
        localStorage.removeItem('isLoggedIn');
        
        this.updateUIForLoggedOutUser();
    }

    // Check if user is authenticated
    isAuthenticated() {
        const token = this.getToken();
        if (!token) return false;

        try {
            // Check if token is expired
            const payload = JSON.parse(atob(token.split('.')[1]));
            const now = Date.now() / 1000;
            return payload.exp > now;
        } catch (e) {
            return false;
        }
    }

    // Get user role
    getUserRole() {
        const user = this.getUser();
        if (user) {
            // Try multiple ways to get the role from user object
            const role = user.role || user.userRole || (user.isAdmin ? 'Admin' : null);
            if (role) return role;
        }
        
        // Fallback: check legacy storage
        const legacyRole = localStorage.getItem('userRole');
        if (legacyRole) {
            console.log('AuthManager: Using legacy userRole:', legacyRole);
            return legacyRole;
        }
        
        return null;
    }

    // Get user ID
    getUserId() {
        const user = this.getUser();
        if (user) {
            // Try multiple ways to get the user ID from user object
            const userId = user.id || user._id || user.userId;
            if (userId) return userId;
        }
        
        // Fallback: check legacy storage
        const legacyUserId = localStorage.getItem('userId');
        if (legacyUserId) {
            console.log('AuthManager: Using legacy userId:', legacyUserId);
            return legacyUserId;
        }
        
        return null;
    }

    // Get or create session ID
    getSessionId() {
        let sessionId = localStorage.getItem('sessionId');
        if (!sessionId) {
            sessionId = 'sess_' + Math.random().toString(36).substr(2, 10) + '_' + Date.now();
            localStorage.setItem('sessionId', sessionId);
        }
        return sessionId;
    }

    // Get dashboard URL based on role
    getDashboardUrl(role) {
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

    // Make authenticated API request
    async apiRequest(endpoint, options = {}) {
        const token = this.getToken();
        const url = endpoint.startsWith('http') ? endpoint : `${this.baseURL}${endpoint}`;
        
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` })
            },
            mode: 'cors'
        };

        const finalOptions = {
            ...defaultOptions,
            ...options,
            headers: {
                ...defaultOptions.headers,
                ...options.headers
            }
        };

        try {
            const response = await fetch(url, finalOptions);
            
            if (response.status === 401) {
                this.handleUnauthorized();
                throw new Error('Unauthorized');
            }

            return response;
        } catch (error) {
            console.error('API Request failed:', error);
            throw error;
        }
    }

    // Login function
    async login(email, password) {
        try {
            const response = await this.apiRequest('/api/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            console.log('Debug - Login response data:', data);

            if (response.ok && data.token) {
                this.setAuth(data.token, data.user);
                this.logActivity('USER_LOGIN', { email, role: data.user.role });
                return { success: true, user: data.user };
            } else {
                return { success: false, message: data.message || 'Login failed' };
            }
        } catch (error) {
            return { success: false, message: 'Network error during login' };
        }
    }

    // Register function
    async register(userData) {
        try {
            const response = await this.apiRequest('/api/auth/register', {
                method: 'POST',
                body: JSON.stringify(userData)
            });

            const data = await response.json();

            if (response.ok && data.token) {
                this.setAuth(data.token, data.user);
                this.logActivity('USER_REGISTRATION', { email: userData.email, role: data.user.role });
                return { success: true, user: data.user };
            } else {
                return { success: false, message: data.message || 'Registration failed' };
            }
        } catch (error) {
            return { success: false, message: 'Network error during registration' };
        }
    }

    // Logout function
    logout() {
        this.clearAuth();
        this.redirectToLogin();
    }

    // Handle unauthorized access
    handleUnauthorized() {
        this.clearAuth();
        this.showMessage('Your session has expired. Please log in again.', 'warning');
        setTimeout(() => this.redirectToLogin(), 2000);
    }

    // Handle logout
    handleLogout() {
        this.updateUIForLoggedOutUser();
        this.redirectToLogin();
    }

    // Redirect to login page
    redirectToLogin() {
        if (!window.location.pathname.includes('auth.html') && 
            !window.location.pathname.includes('index.html')) {
            window.location.href = 'auth.html';
        }
    }

    // Redirect to appropriate dashboard
    redirectToDashboard() {
        const user = this.getUser();
        if (!user) return;

        switch (user.role) {
            case 'Admin':
                window.location.href = 'admin_portal.html';
                break;
            case 'Mentor':
                window.location.href = 'mentor_dashboard.html';
                break;
            case 'Mentee':
                window.location.href = 'mentee_dashboard.html';
                break;
            default:
                window.location.href = 'index.html';
        }
    }

    // Check authentication status and update UI
    checkAuthStatus() {
        if (this.isAuthenticated()) {
            const user = this.getUser();
            this.updateUIForLoggedInUser(user);
        } else {
            this.updateUIForLoggedOutUser();
            // Don't redirect if on public pages
            const publicPages = ['index.html', 'auth.html', 'contact.html', 'services.html'];
            const currentPage = window.location.pathname.split('/').pop();
            if (!publicPages.includes(currentPage) && currentPage !== '') {
                this.redirectToLogin();
            }
        }
    }

    // Update UI for logged in user
    updateUIForLoggedInUser(user) {
        // Update user info displays
        const userNameElements = document.querySelectorAll('[data-user-name]');
        userNameElements.forEach(el => {
            el.textContent = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email;
        });

        const userEmailElements = document.querySelectorAll('[data-user-email]');
        userEmailElements.forEach(el => {
            el.textContent = user.email;
        });

        const userRoleElements = document.querySelectorAll('[data-user-role]');
        userRoleElements.forEach(el => {
            el.textContent = user.role;
        });

        // Show/hide elements based on auth status
        const loggedInElements = document.querySelectorAll('[data-auth="logged-in"]');
        loggedInElements.forEach(el => el.style.display = 'block');

        const loggedOutElements = document.querySelectorAll('[data-auth="logged-out"]');
        loggedOutElements.forEach(el => el.style.display = 'none');

        // Show/hide elements based on role
        const roleElements = document.querySelectorAll('[data-role]');
        roleElements.forEach(el => {
            const requiredRoles = el.getAttribute('data-role').split(',');
            el.style.display = requiredRoles.includes(user.role) ? 'block' : 'none';
        });

        // Add logout functionality to logout buttons
        const logoutButtons = document.querySelectorAll('[data-action="logout"]');
        logoutButtons.forEach(btn => {
            btn.onclick = () => this.logout();
        });
    }

    // Update UI for logged out user
    updateUIForLoggedOutUser() {
        const loggedInElements = document.querySelectorAll('[data-auth="logged-in"]');
        loggedInElements.forEach(el => el.style.display = 'none');

        const loggedOutElements = document.querySelectorAll('[data-auth="logged-out"]');
        loggedOutElements.forEach(el => el.style.display = 'block');

        const roleElements = document.querySelectorAll('[data-role]');
        roleElements.forEach(el => el.style.display = 'none');
    }

    // Show message to user
    showMessage(message, type = 'info') {
        // Try to find existing message container
        let messageContainer = document.getElementById('auth-message');
        
        if (!messageContainer) {
            // Create message container if it doesn't exist
            messageContainer = document.createElement('div');
            messageContainer.id = 'auth-message';
            messageContainer.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 15px 20px;
                border-radius: 5px;
                color: white;
                font-weight: bold;
                z-index: 10000;
                max-width: 400px;
            `;
            document.body.appendChild(messageContainer);
        }

        // Set message and style
        messageContainer.textContent = message;
        messageContainer.className = `alert alert-${type}`;
        
        // Color based on type
        const colors = {
            success: '#28a745',
            error: '#dc3545',
            warning: '#ffc107',
            info: '#17a2b8'
        };
        messageContainer.style.backgroundColor = colors[type] || colors.info;
        messageContainer.style.display = 'block';

        // Auto-hide after 5 seconds
        setTimeout(() => {
            messageContainer.style.display = 'none';
        }, 5000);
    }

    // Log user activity
    logActivity(activityType, details = {}) {
        // Enhance details with current authentication context
        const enhancedDetails = {
            ...details,
            userId: this.getUserId(),
            userRole: this.getUserRole(),
            sessionId: this.getSessionId(),
            isAuthenticated: this.isAuthenticated()
        };
        
        if (typeof window.logActivity === 'function') {
            window.logActivity(activityType, enhancedDetails);
        } else {
            console.warn('logActivity function not available');
        }
    }

    // Require authentication for current page
    requireAuth(requiredRole = null) {
        if (!this.isAuthenticated()) {
            this.showMessage('Please log in to access this page.', 'warning');
            this.redirectToLogin();
            return false;
        }

        if (requiredRole) {
            const userRole = this.getUserRole();
            const user = this.getUser();
            console.log('Debug - Required role:', requiredRole);
            console.log('Debug - User role:', userRole);
            console.log('Debug - Full user object:', user);
            
            // Make role comparison case-insensitive and handle variations
            const normalizedUserRole = userRole ? userRole.toLowerCase().trim() : '';
            const normalizedRequiredRole = requiredRole ? requiredRole.toLowerCase().trim() : '';
            
            if (normalizedUserRole !== normalizedRequiredRole && requiredRole !== 'any') {
                console.log('Debug - Role mismatch:', normalizedUserRole, '!==', normalizedRequiredRole);
                this.showMessage('You do not have permission to access this page.', 'error');
                this.redirectToDashboard();
                return false;
            }
        }

        return true;
    }

    // Initialize login form
    initLoginForm(formSelector = '#loginForm') {
        const form = document.querySelector(formSelector);
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const email = form.querySelector('[name="email"]').value;
            const password = form.querySelector('[name="password"]').value;
            const submitBtn = form.querySelector('[type="submit"]');
            
            // Disable submit button
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Logging in...';
            }

            const result = await this.login(email, password);
            
            if (result.success) {
                this.showMessage('Login successful!', 'success');
                setTimeout(() => this.redirectToDashboard(), 1000);
            } else {
                this.showMessage(result.message, 'error');
            }

            // Re-enable submit button
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Log In';
            }
        });
    }

    // Initialize register form
    initRegisterForm(formSelector = '#registerForm') {
        const form = document.querySelector(formSelector);
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(form);
            const userData = Object.fromEntries(formData.entries());
            const submitBtn = form.querySelector('[type="submit"]');
            
            // Disable submit button
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Registering...';
            }

            const result = await this.register(userData);
            
            if (result.success) {
                this.showMessage('Registration successful!', 'success');
                setTimeout(() => this.redirectToDashboard(), 1000);
            } else {
                this.showMessage(result.message, 'error');
            }

            // Re-enable submit button
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Register';
            }
        });
    }
}

// Create global auth manager instance
window.authManager = new AuthManager();

// Backward compatibility functions
window.getAuthToken = () => window.authManager.getToken();
window.isLoggedIn = () => window.authManager.isAuthenticated();
window.getCurrentUser = () => window.authManager.getUser();
window.getUserRole = () => window.authManager.getUserRole();
window.getUserId = () => window.authManager.getUserId();
window.getSessionId = () => window.authManager.getSessionId();
window.getDashboardUrl = (role) => window.authManager.getDashboardUrl(role);
window.logout = () => window.authManager.logout();

// Auto-initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Initialize login form if present
    window.authManager.initLoginForm();
    
    // Initialize register form if present
    window.authManager.initRegisterForm();
    
    // Log page view
    window.authManager.logActivity('PAGE_VIEW', {
        pageTitle: document.title,
        url: window.location.href
    });
});

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthManager;
}
