// Navigation component loader
// Include this script to automatically load the universal navigation

function loadNavigation() {
    // Check if navigation already exists
    if (document.querySelector('.universal-nav')) {
        return;
    }

    // Create navigation element
    const nav = document.createElement('nav');
    nav.className = 'universal-nav';
    nav.style.cssText = `
        background: var(--primary-color, #126663);
        color: white;
        padding: 10px 20px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        position: sticky;
        top: 0;
        z-index: 1000;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    `;

    nav.innerHTML = `
        <div class="nav-brand">
            <a href="index.html" style="color: white; text-decoration: none; font-weight: bold; font-size: 1.2em;">Healthiet</a>
        </div>
        
        <div class="nav-links" style="display: flex; gap: 20px;">
            <a href="bmi.html" style="color: white; text-decoration: none;">BMI Calculator</a>
            <a href="caloriecalculator.html" style="color: white; text-decoration: none;">Calorie Calculator</a>
            <a href="services.html" style="color: white; text-decoration: none;">Services</a>
            <a href="contact.html" style="color: white; text-decoration: none;">Contact</a>
        </div>
        
        <div class="nav-auth">
            <!-- Shown when user is logged out -->
            <div data-auth="logged-out" style="display: block;">
                <a href="auth.html" style="background: var(--secondary-color, #0dc9c2); color: white; padding: 8px 16px; border-radius: 5px; text-decoration: none;">Sign In</a>
            </div>
            
            <!-- Shown when user is logged in -->
            <div data-auth="logged-in" style="display: none;">
                <span data-user-name style="margin-right: 10px;">User Name</span>
                <div style="display: inline-block; position: relative;">
                    <button onclick="toggleUserMenu()" style="background: transparent; border: 1px solid white; color: white; padding: 5px 10px; border-radius: 5px; cursor: pointer;">
                        <i class="bi bi-person-circle"></i> <span data-user-role>Role</span>
                    </button>
                    <div id="userMenu" style="display: none; position: absolute; right: 0; top: 100%; background: white; color: black; border: 1px solid #ddd; border-radius: 5px; min-width: 150px; z-index: 1000; box-shadow: 0 4px 8px rgba(0,0,0,0.1);">
                        <a href="#" onclick="goToDashboard()" style="display: block; padding: 10px; text-decoration: none; color: black; border-bottom: 1px solid #eee;">Dashboard</a>
                        <a href="#" data-action="logout" style="display: block; padding: 10px; text-decoration: none; color: black;">Logout</a>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Insert navigation at the beginning of body
    document.body.insertBefore(nav, document.body.firstChild);

    // Add navigation functions to window
    window.toggleUserMenu = function() {
        const menu = document.getElementById('userMenu');
        if (menu) {
            menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
        }
    };

    window.goToDashboard = function() {
        if (window.authManager) {
            window.authManager.redirectToDashboard();
        }
    };

    // Close menu when clicking outside
    document.addEventListener('click', function(e) {
        const menu = document.getElementById('userMenu');
        const button = e.target.closest('button');
        if (menu && !button && !menu.contains(e.target)) {
            menu.style.display = 'none';
        }
    });
}

// Auto-load navigation when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadNavigation);
} else {
    loadNavigation();
}
