// Dynamic Mentee Dashboard with Real-time Features
class MenteeDashboard {
    constructor() {
        this.refreshInterval = null;
        this.statsUpdateInterval = null;
        
        // DOM Elements
        this.profileInfo = document.getElementById('profileInfo');
        this.profileCompletion = document.getElementById('profileCompletion');
    }

    // Initialize dashboard
    async init() {
        try {
            // Check authentication using the centralized AuthManager
            if (!window.authManager || !window.authManager.isAuthenticated()) {
                this.showAuthRequired();
                return;
            }

            // Check if user is actually a mentee
            const userRole = window.authManager.getUserRole();
            if (userRole === 'Mentor') {
                window.location.href = 'mentor_dashboard.html';
                return;
            }

            // Load all data in parallel
            this.showLoadingStates();
            await Promise.all([
                this.loadProfile(),
                this.loadStats(),
                this.loadMentorInfo()
            ]);

            // Set up real-time updates
            this.startRealTimeUpdates();

        } catch (error) {
            console.error('Error initializing dashboard:', error);
            this.showError('Failed to load dashboard. Please refresh the page.');
        }
    }

    // Show loading states
    showLoadingStates() {
        if (this.profileInfo) {
            this.profileInfo.innerHTML = '<div class="loading-spinner"><i class="bi bi-arrow-clockwise"></i> Loading profile...</div>';
        }
    }

    // Show authentication required message
    showAuthRequired() {
        const message = '<div class="auth-required"><i class="bi bi-shield-lock"></i> Please log in to access your dashboard.</div>';
        if (this.profileInfo) this.profileInfo.innerHTML = message;
    }
    // Load user profile data and mentor application status
    async loadProfile() {
        try {
            const token = window.authManager.getToken();
            
            // Load profile and mentor application status in parallel
            const [profileResponse, mentorStatusResponse] = await Promise.all([
                fetch('/api/auth/profile', {
                    headers: { 'Authorization': `Bearer ${token}` }
                }),
                fetch('/api/users/mentor-application-status', {
                    headers: { 'Authorization': `Bearer ${token}` }
                })
            ]);

            if (!profileResponse.ok) {
                if (profileResponse.status === 403) {
                    this.showError('Access denied. Please log in again.');
                } else if (profileResponse.status === 404) {
                    this.showError('Profile not found.');
                } else {
                    this.showError('Failed to load profile.');
                }
                return;
            }

            const profileData = await profileResponse.json();
            let mentorStatusData = null;
            
            if (mentorStatusResponse.ok) {
                mentorStatusData = await mentorStatusResponse.json();
            }

            if (profileData.user) {
                this.renderProfile(profileData.user, mentorStatusData?.data);
                this.calculateProfileCompletion(profileData.user);
            } else {
                this.showError(profileData.message || 'Failed to load profile.');
            }
        } catch (error) {
            console.error('Error loading profile:', error);
            this.showError('Network error loading profile.');
        }
    }

    // Render profile information
    renderProfile(user, mentorStatus) {
        if (!this.profileInfo) return;
        
        const photoHtml = user.profilePhotoUrl 
            ? `<img src="${user.profilePhotoUrl}" alt="Profile Photo" class="profile-photo">`
            : `<div class="profile-avatar">${this.getInitials(user.firstName, user.lastName)}</div>`;

        // Generate mentor application section
        let mentorApplicationHtml = '';
        if (mentorStatus) {
            const { mentorApplicationStatus, canApply, specialty, bio } = mentorStatus;
            
            if (mentorApplicationStatus === 'Pending') {
                mentorApplicationHtml = `
                    <div class="mentor-application-status pending">
                        <div class="status-header">
                            <i class="bi bi-clock-history"></i>
                            <span>Mentor Application: <strong>Under Review</strong></span>
                        </div>
                        <p>Your application to become a mentor is being reviewed. You'll be notified once a decision is made.</p>
                        ${specialty ? `<p><strong>Applied Specialties:</strong> ${Array.isArray(specialty) ? specialty.join(', ') : specialty}</p>` : ''}
                    </div>
                `;
            } else if (mentorApplicationStatus === 'Approved') {
                mentorApplicationHtml = `
                    <div class="mentor-application-status approved">
                        <div class="status-header">
                            <i class="bi bi-check-circle"></i>
                            <span>Mentor Application: <strong>Approved</strong></span>
                        </div>
                        <p>Congratulations! Your mentor application has been approved.</p>
                    </div>
                `;
            } else if (mentorApplicationStatus === 'Rejected') {
                mentorApplicationHtml = `
                    <div class="mentor-application-status rejected">
                        <div class="status-header">
                            <i class="bi bi-x-circle"></i>
                            <span>Mentor Application: <strong>Not Approved</strong></span>
                        </div>
                        <p>Your mentor application was not approved this time. You can apply again after improving your qualifications.</p>
                        <button class="btn btn-secondary btn-sm" onclick="openMentorApplicationModal()">
                            <i class="bi bi-arrow-clockwise"></i>
                            Apply Again
                        </button>
                    </div>
                `;
            } else if (canApply) {
                mentorApplicationHtml = `
                    <div class="mentor-application-cta">
                        <div class="cta-content">
                            <h4><i class="bi bi-person-badge"></i> Become a Mentor</h4>
                            <p>Help others achieve their health goals by becoming a mentor. Share your knowledge and experience!</p>
                            <button class="btn btn-primary btn-sm" onclick="openMentorApplicationModal()">
                                <i class="bi bi-plus-circle"></i>
                                Apply to be a Mentor
                            </button>
                        </div>
                    </div>
                `;
            }
        }

        this.profileInfo.innerHTML = `
            <div class="profile-card">
                ${photoHtml}
                <div class="profile-details">
                    <h3>${user.firstName || ''} ${user.lastName || ''}</h3>
                    <p><i class="bi bi-envelope"></i> ${user.email}</p>
                    <p><i class="bi bi-calendar"></i> Age: ${user.age || 'Not specified'}</p>
                    <p><i class="bi bi-person"></i> Gender: ${user.gender || 'Not specified'}</p>
                    <p><i class="bi bi-target"></i> Goals: ${this.formatGoals(user.goals)}</p>
                    ${user.joinDate ? `<p><i class="bi bi-calendar-check"></i> Member since ${new Date(user.joinDate).toLocaleDateString()}</p>` : ''}
                </div>
            </div>
            ${mentorApplicationHtml}
        `;
    }

    // Calculate and display profile completion
    calculateProfileCompletion(user) {
        if (!this.profileCompletion) return;
        
        const requiredFields = ['firstName', 'lastName', 'age', 'gender', 'goals'];
        const completedFields = requiredFields.filter(field => {
            const value = user[field];
            return value && (Array.isArray(value) ? value.length > 0 : value.toString().trim());
        });
        
        const completionPercentage = Math.round((completedFields.length / requiredFields.length) * 100);
        
        this.profileCompletion.innerHTML = `
            <div class="profile-completion-card">
                <h4><i class="bi bi-bar-chart"></i> Profile Completion</h4>
                <div class="progress-container">
                    <div class="progress-bar">
                        <div class="progress-bar-fill" style="width: ${completionPercentage}%"></div>
                    </div>
                    <span class="progress-percentage">${completionPercentage}%</span>
                </div>
                <p class="completion-text">${completionPercentage}% complete - ${requiredFields.length - completedFields.length} fields remaining</p>
                ${completionPercentage < 100 ? '<button class="btn btn-primary btn-sm" onclick="window.location.href=\'update_profile.html\'">Complete Profile</button>' : '<p class="completion-badge">🎉 Profile Complete!</p>'}
            </div>
        `;
    }

    // Load user statistics and activity data
    async loadStats() {
        try {
            const token = window.authManager.getToken();
            const response = await fetch('/api/calculator-logs/me', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                const data = await response.json();
                this.updateQuickStats(data);
            }
        } catch (error) {
            console.error('Error loading stats:', error);
            // Don't show error for stats - it's not critical
        }
    }

    // Update quick stats display
    updateQuickStats(data) {
        // Create or update stats section
        let statsSection = document.getElementById('quickStats');
        if (!statsSection) {
            // Create stats section after profile section
            const profileSection = document.getElementById('profileSection');
            if (profileSection) {
                statsSection = document.createElement('div');
                statsSection.id = 'quickStats';
                statsSection.className = 'dashboard-section';
                profileSection.insertAdjacentElement('afterend', statsSection);
            } else {
                return;
            }
        }

        const calculatorCount = data && data.data ? data.data.length : 0;
        const recentCalculations = data && data.data ? data.data.slice(0, 3) : [];

        statsSection.innerHTML = `
            <div class="section-header">
                <h2><i class="bi bi-graph-up"></i> Your Activity</h2>
            </div>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon">
                        <i class="bi bi-calculator"></i>
                    </div>
                    <div class="stat-content">
                        <h3>${calculatorCount}</h3>
                        <p>Calculations</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">
                        <i class="bi bi-calendar-check"></i>
                    </div>
                    <div class="stat-content">
                        <h3>${this.getDaysActive()}</h3>
                        <p>Days Active</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">
                        <i class="bi bi-trophy"></i>
                    </div>
                    <div class="stat-content">
                        <h3>${this.getProgressLevel(calculatorCount)}</h3>
                        <p>Progress Level</p>
                    </div>
                </div>
            </div>
            ${recentCalculations.length > 0 ? this.renderRecentActivity(recentCalculations) : ''}
        `;
    }

    // Get number of days user has been active
    getDaysActive() {
        // This is a simplified calculation - could be enhanced with actual login data
        const user = window.authManager.getUser();
        if (user && user.createdAt) {
            const created = new Date(user.createdAt);
            const now = new Date();
            const diffTime = Math.abs(now - created);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            return diffDays;
        }
        return 1;
    }

    // Get progress level based on activity
    getProgressLevel(calculatorCount) {
        if (calculatorCount >= 20) return 'Expert';
        if (calculatorCount >= 10) return 'Advanced';
        if (calculatorCount >= 5) return 'Intermediate';
        return 'Beginner';
    }

    // Render recent activity
    renderRecentActivity(calculations) {
        return `
            <div class="recent-activity">
                <h4><i class="bi bi-clock-history"></i> Recent Activity</h4>
                <div class="activity-list">
                    ${calculations.map(calc => `
                        <div class="activity-item">
                            <div class="activity-icon">
                                <i class="bi bi-${calc.calculatorType === 'BMI' ? 'person' : 'speedometer2'}"></i>
                            </div>
                            <div class="activity-content">
                                <p><strong>${calc.calculatorType || 'Calculation'}</strong></p>
                                <p class="activity-date">${new Date(calc.loggedAt).toLocaleDateString()}</p>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    // Load mentor information
    async loadMentorInfo() {
        try {
            const token = window.authManager.getToken();
            const response = await fetch('/api/users/my-mentor', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.success && data.mentor) {
                    this.renderMentorInfo(data.mentor);
                    // Show chat button and change text for change mentor button
                    const chatBtn = document.getElementById('chatBtn');
                    const mentorActionText = document.getElementById('mentorActionText');
                    const historyBtn = document.getElementById('historyBtn');
                    if (chatBtn) chatBtn.style.display = 'flex';
                    if (historyBtn) historyBtn.style.display = 'flex';
                    if (mentorActionText) mentorActionText.textContent = 'Change Mentor';
                } else {
                    this.showNoMentor();
                }
            } else {
                this.showNoMentor();
            }
        } catch (error) {
            console.error('Error loading mentor info:', error);
            this.showNoMentor();
        }
    }

    // Load mentor details
    async loadMentorDetails(mentorId) {
        try {
            const token = window.authManager.getToken();
            const response = await fetch(`/api/users/public/${mentorId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                const mentorData = await response.json();
                this.renderMentorInfo(mentorData);
            } else {
                this.showNoMentor();
            }
        } catch (error) {
            console.error('Error loading mentor details:', error);
            this.showNoMentor();
        }
    }

    // Render mentor information
    renderMentorInfo(mentor) {
        const mentorSection = document.getElementById('mentorInfo');
        if (!mentorSection) return;

        const photoHtml = mentor.profilePhotoUrl 
            ? `<img src="${mentor.profilePhotoUrl}" alt="Mentor Photo" class="mentor-photo" style="width:80px;height:80px;border-radius:50%;object-fit:cover;">`
            : `<div class="mentor-avatar">${this.getInitials(mentor.firstName, mentor.lastName)}</div>`;

        mentorSection.innerHTML = `
            <div class="mentor-card connected">
                ${photoHtml}
                <div class="mentor-details">
                    <h4>${mentor.firstName || ''} ${mentor.lastName || ''}</h4>
                    <p class="mentor-specialty">${Array.isArray(mentor.specialty) ? mentor.specialty.join(', ') : 'Health & Wellness Coach'}</p>
                    <p class="mentor-bio">${mentor.bio || 'Your dedicated health mentor'}</p>
                    <div class="mentor-actions">
                        <button class="btn btn-primary btn-sm" onclick="window.open('mentee_chat.html', '_blank')">
                            <i class="bi bi-chat-dots"></i>
                            Send Message
                        </button>
                       
                    <div class="mentor-stats">
                        <small><i class="bi bi-calendar"></i> Connected since ${new Date(mentor.createdAt || Date.now()).toLocaleDateString()}</small>
                    </div>
                </div>
            </div>
        `;
    }

    // Show no mentor message
    showNoMentor() {
        const mentorSection = document.getElementById('mentorInfo');
        if (!mentorSection) return;

        mentorSection.innerHTML = `
            <div class="mentor-card">
                <div class="mentor-avatar">
                    <i class="bi bi-person-plus"></i>
                </div>
                <div class="mentor-details">
                    <h4>Looking for a mentor?</h4>
                    <p>Connect with a health professional to guide your journey and get personalized advice</p>
                    <div class="mentor-benefits">
                        <div class="benefit-item">
                            <i class="bi bi-chat-dots"></i>
                            <span>Direct messaging</span>
                        </div>
                        <div class="benefit-item">
                            <i class="bi bi-calendar-check"></i>
                            <span>Progress tracking</span>
                        </div>
                        <div class="benefit-item">
                            <i class="bi bi-trophy"></i>
                            <span>Goal achievement</span>
                        </div>
                    </div>
                    <button class="btn btn-primary" onclick="openMentorSelection()">
                        <i class="bi bi-search"></i>
                        Find a Mentor
                    </button>
                </div>
            </div>
        `;
        
        // Hide chat button and reset button text
        const chatBtn = document.getElementById('chatBtn');
        const mentorActionText = document.getElementById('mentorActionText');
        const historyBtn = document.getElementById('historyBtn');
        if (chatBtn) chatBtn.style.display = 'none';
        if (historyBtn) historyBtn.style.display = 'none';
        if (mentorActionText) mentorActionText.textContent = 'Find Mentor';
    }

    // Enhanced error handling
    showError(message, isTemporary = false) {
        console.error(message);
        
        // Create or update error display
        let errorContainer = document.getElementById('dashboardError');
        if (!errorContainer) {
            errorContainer = document.createElement('div');
            errorContainer.id = 'dashboardError';
            errorContainer.className = 'error-banner';
            const main = document.querySelector('main');
            if (main && main.firstChild) {
                main.insertBefore(errorContainer, main.firstChild);
            }
        }

        errorContainer.innerHTML = `
            <div class="error-content">
                <i class="bi bi-exclamation-triangle"></i>
                <span>${message}</span>
                <button class="error-close" onclick="this.parentElement.parentElement.remove()">
                    <i class="bi bi-x"></i>
                </button>
            </div>
        `;

        errorContainer.style.display = 'block';

        // Auto-hide temporary errors
        if (isTemporary) {
            setTimeout(() => {
                if (errorContainer && errorContainer.parentNode) {
                    errorContainer.remove();
                }
            }, 5000);
        }
    }

    // Show success message
    showSuccess(message) {
        let successContainer = document.getElementById('dashboardSuccess');
        if (!successContainer) {
            successContainer = document.createElement('div');
            successContainer.id = 'dashboardSuccess';
            successContainer.className = 'success-banner';
            const main = document.querySelector('main');
            if (main && main.firstChild) {
                main.insertBefore(successContainer, main.firstChild);
            }
        }

        successContainer.innerHTML = `
            <div class="success-content">
                <i class="bi bi-check-circle"></i>
                <span>${message}</span>
                <button class="success-close" onclick="this.parentElement.parentElement.remove()">
                    <i class="bi bi-x"></i>
                </button>
            </div>
        `;

        successContainer.style.display = 'block';

        // Auto-hide after 3 seconds
        setTimeout(() => {
            if (successContainer && successContainer.parentNode) {
                successContainer.remove();
            }
        }, 3000);
    }

    // Start real-time updates
    startRealTimeUpdates() {
        // Update stats every minute
        this.statsUpdateInterval = setInterval(() => {
            this.loadStats();
        }, 60000);
    }

    // Stop real-time updates
    stopRealTimeUpdates() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
        if (this.statsUpdateInterval) {
            clearInterval(this.statsUpdateInterval);
            this.statsUpdateInterval = null;
        }
    }

    // Utility functions
    getInitials(firstName, lastName) {
        const first = firstName ? firstName.charAt(0).toUpperCase() : '';
        const last = lastName ? lastName.charAt(0).toUpperCase() : '';
        return first + last || 'U';
    }

    formatGoals(goals) {
        if (!goals) return 'Not specified';
        if (Array.isArray(goals)) return goals.join(', ');
        return goals.toString();
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // Cleanup when leaving page
    destroy() {
        this.stopRealTimeUpdates();
    }

}

// Global utility functions for dashboard interactions
window.viewMentorProfile = function(mentorId) {
    window.location.href = `mentee_profile_view.html?mentorId=${mentorId}`;
};


window.openGoalModal = function() {
    alert('Goal setting feature coming soon! For now, you can update your goals in your profile.');
    window.location.href = 'update_profile.html';
};

// --- MENTOR SELECTION FUNCTIONALITY --- //

let availableMentors = [];
let filteredMentors = [];

window.openMentorSelection = async function() {
    const modal = document.getElementById('mentorSelectionModal');
    modal.style.display = 'flex';
    
    await loadAvailableMentors();
};

window.closeMentorSelection = function() {
    const modal = document.getElementById('mentorSelectionModal');
    modal.style.display = 'none';
};

async function loadAvailableMentors() {
    try {
        const token = window.authManager.getToken();
        const response = await fetch('/api/users/available-mentors', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();
        if (data.success) {
            availableMentors = data.mentors;
            filteredMentors = [...availableMentors];
            renderMentorsList();
            populateSpecialtyFilter();
        } else {
            document.getElementById('mentorsList').innerHTML = '<p>Failed to load mentors. Please try again.</p>';
        }
    } catch (error) {
        console.error('Error loading mentors:', error);
        document.getElementById('mentorsList').innerHTML = '<p>Error loading mentors. Please try again.</p>';
    }
}

function renderMentorsList() {
    const mentorsList = document.getElementById('mentorsList');
    
    if (filteredMentors.length === 0) {
        mentorsList.innerHTML = '<p style="text-align:center;color:#666;padding:2rem;">No mentors found matching your criteria. Try adjusting your search or filters.</p>';
        return;
    }

    mentorsList.innerHTML = '';
    
    filteredMentors.forEach(mentor => {
        const mentorCard = document.createElement('div');
        mentorCard.className = 'mentor-selection-card';
        
        const photoHtml = mentor.profilePhotoUrl 
            ? `<img src="${mentor.profilePhotoUrl}" alt="Mentor Photo" style="width:60px;height:60px;border-radius:50%;object-fit:cover;">`
            : `<div class="mentor-selection-avatar">${getInitials(mentor.firstName, mentor.lastName)}</div>`;

        const specialties = Array.isArray(mentor.specialty) ? mentor.specialty : [mentor.specialty || 'General Health'];
        
        mentorCard.innerHTML = `
            <div class="mentor-card-header">
                ${photoHtml}
                <div class="mentor-card-info">
                    <h4>${mentor.firstName || ''} ${mentor.lastName || ''}</h4>
                    <p>${mentor.email}</p>
                </div>
            </div>
            <div class="mentor-specialty-tags">
                ${specialties.map(specialty => `<span class="specialty-tag">${specialty}</span>`).join('')}
            </div>
            <div class="mentor-bio">
                ${mentor.bio || 'Experienced health and wellness professional dedicated to helping you achieve your goals.'}
            </div>
            <div class="mentor-stats">
                <span><i class="bi bi-people"></i> ${mentor.menteeCount || 0} mentees</span>
                <span><i class="bi bi-calendar"></i> Joined ${new Date(mentor.createdAt).toLocaleDateString()}</span>
                <span><i class="bi bi-star-fill"></i> Verified Mentor</span>
            </div>
            <div class="mentor-availability">
                <div class="availability-indicator active">
                    <i class="bi bi-circle-fill"></i>
                    <span>Available for new mentees</span>
                </div>
            </div>
            <button class="select-mentor-btn" onclick="selectMentor('${mentor._id}')">
                <i class="bi bi-person-check"></i>
                Select as My Mentor
            </button>
        `;
        
        mentorsList.appendChild(mentorCard);
    });
}

function populateSpecialtyFilter() {
    const specialtyFilter = document.getElementById('specialtyFilter');
    const specialties = new Set();
    
    availableMentors.forEach(mentor => {
        if (Array.isArray(mentor.specialty)) {
            mentor.specialty.forEach(s => specialties.add(s));
        } else if (mentor.specialty) {
            specialties.add(mentor.specialty);
        }
    });
    
    // Clear existing options except "All Specialties"
    specialtyFilter.innerHTML = '<option value="">All Specialties</option>';
    
    [...specialties].sort().forEach(specialty => {
        const option = document.createElement('option');
        option.value = specialty;
        option.textContent = specialty;
        specialtyFilter.appendChild(option);
    });
}

window.filterMentors = function() {
    const searchTerm = document.getElementById('mentorSearchInput').value.toLowerCase();
    const selectedSpecialty = document.getElementById('specialtyFilter').value;
    
    filteredMentors = availableMentors.filter(mentor => {
        const nameMatch = `${mentor.firstName || ''} ${mentor.lastName || ''}`.toLowerCase().includes(searchTerm);
        const emailMatch = mentor.email.toLowerCase().includes(searchTerm);
        const bioMatch = (mentor.bio || '').toLowerCase().includes(searchTerm);
        
        const specialtyMatch = !selectedSpecialty || 
            (Array.isArray(mentor.specialty) ? mentor.specialty.includes(selectedSpecialty) : mentor.specialty === selectedSpecialty);
        
        return (nameMatch || emailMatch || bioMatch) && specialtyMatch;
    });
    
    renderMentorsList();
};

window.selectMentor = async function(mentorId) {
    if (!confirm('Are you sure you want to select this mentor? This will become your new mentor and you can start chatting immediately.')) {
        return;
    }

    try {
        const token = window.authManager.getToken();
        const response = await fetch('/api/users/assign-mentor', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ mentorId })
        });

        const data = await response.json();
        if (data.success) {
            const dashboard = new MenteeDashboard();
            dashboard.showSuccess('Mentor assigned successfully! You can now chat with your mentor.');
            closeMentorSelection();
            
            // Reload mentor info
            await dashboard.loadMentorInfo();
            
            // Show chat option
            setTimeout(() => {
                const chatBtn = document.getElementById('chatBtn');
                if (chatBtn && chatBtn.style.display !== 'none') {
                    chatBtn.style.animation = 'pulse 2s infinite';
                    setTimeout(() => {
                        chatBtn.style.animation = '';
                    }, 4000);
                }
            }, 500);
        } else {
            alert('Failed to assign mentor: ' + (data.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error assigning mentor:', error);
        alert('Failed to assign mentor. Please try again.');
    }
};

// Add mentor history functionality
window.viewMentorHistory = async function() {
    try {
        const token = window.authManager.getToken();
        const response = await fetch('/api/users/mentor-history', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const data = await response.json();
        if (data.success) {
            showMentorHistoryModal(data.history);
        } else {
            alert('Failed to load mentor history');
        }
    } catch (error) {
        console.error('Error loading mentor history:', error);
        alert('Failed to load mentor history');
    }
};

function showMentorHistoryModal(history) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3><i class="bi bi-clock-history"></i> Mentor History</h3>
                <button class="close-modal" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div class="modal-body">
                ${history && history.length > 0 ? 
                    history.map(entry => `
                        <div class="history-entry">
                            <div class="history-mentor">
                                <strong>${entry.mentorId ? `${entry.mentorId.firstName || ''} ${entry.mentorId.lastName || ''}`.trim() : 'Unknown Mentor'}</strong>
                                <span class="history-specialty">${entry.mentorId && Array.isArray(entry.mentorId.specialty) ? entry.mentorId.specialty.join(', ') : 'Health Coach'}</span>
                            </div>
                            <div class="history-dates">
                                <div><i class="bi bi-calendar-plus"></i> Assigned: ${new Date(entry.assignedAt).toLocaleDateString()}</div>
                                ${entry.unassignedAt ? `<div><i class="bi bi-calendar-x"></i> Ended: ${new Date(entry.unassignedAt).toLocaleDateString()}</div>` : '<div class="current-mentor"><i class="bi bi-check-circle"></i> Current Mentor</div>'}
                                ${entry.reason ? `<div class="history-reason">Reason: ${entry.reason}</div>` : ''}
                            </div>
                        </div>
                    `).join('') :
                    '<p class="empty-history">No mentor history found.</p>'
                }
            </div>
        </div>
    `;
    
    // Close modal when clicking outside
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.remove();
        }
    });
    
    document.body.appendChild(modal);
}

window.unassignMentor = async function() {
    if (!confirm('Are you sure you want to change your mentor? You can select a new one immediately after.')) {
        return;
    }

    try {
        const token = window.authManager.getToken();
        const response = await fetch('/api/users/unassign-mentor', {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        if (data.success) {
            // Show success message
            const dashboard = new MenteeDashboard();
            dashboard.showSuccess('Mentor changed successfully! You can now select a new mentor.');
            
            // Reload mentor info first
            await dashboard.loadMentorInfo();
            
            // Automatically open mentor selection
            setTimeout(() => {
                openMentorSelection();
            }, 1000);
        } else {
            alert('Failed to change mentor: ' + (data.message || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error changing mentor:', error);
        alert('Failed to change mentor. Please try again.');
    }
};

function getInitials(firstName, lastName) {
    const first = firstName ? firstName.charAt(0).toUpperCase() : '';
    const last = lastName ? lastName.charAt(0).toUpperCase() : '';
    return first + last || 'M';
}

// Close modal when clicking outside
document.addEventListener('DOMContentLoaded', function() {
    const modal = document.getElementById('mentorSelectionModal');
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeMentorSelection();
            }
        });
    }
});

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.menteeDashboard = new MenteeDashboard();
    window.menteeDashboard.init();
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (window.menteeDashboard) {
        window.menteeDashboard.destroy();
    }
});

// --- MENTOR APPLICATION FUNCTIONALITY --- //

window.openMentorApplicationModal = function() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 600px;">
            <div class="modal-header">
                <h3><i class="bi bi-person-badge"></i> Apply to Become a Mentor</h3>
                <button class="close-modal" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div class="modal-body">
                <form id="mentorApplicationForm">
                    <div class="form-group">
                        <label for="mentorSpecialty"><i class="bi bi-star"></i> Specialties (Select your areas of expertise)</label>
                        <div class="specialty-checkboxes">
                            <label><input type="checkbox" name="specialty" value="Weight Loss"> Weight Loss</label>
                            <label><input type="checkbox" name="specialty" value="Muscle Building"> Muscle Building</label>
                            <label><input type="checkbox" name="specialty" value="Nutrition"> Nutrition</label>
                            <label><input type="checkbox" name="specialty" value="Mental Health"> Mental Health</label>
                            <label><input type="checkbox" name="specialty" value="Fitness Training"> Fitness Training</label>
                            <label><input type="checkbox" name="specialty" value="Yoga"> Yoga</label>
                            <label><input type="checkbox" name="specialty" value="Sports Nutrition"> Sports Nutrition</label>
                            <label><input type="checkbox" name="specialty" value="General Wellness"> General Wellness</label>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label for="mentorBio"><i class="bi bi-person"></i> Professional Bio</label>
                        <textarea id="mentorBio" name="bio" rows="4" required 
                                  placeholder="Tell us about your background, qualifications, and why you want to become a mentor. Include any relevant experience or certifications."></textarea>
                        <small>Minimum 100 characters required</small>
                    </div>
                    
                    <div class="form-group">
                        <label for="mentorExperience"><i class="bi bi-briefcase"></i> Experience (Optional)</label>
                        <textarea id="mentorExperience" name="experience" rows="3" 
                                  placeholder="Describe your relevant work experience, certifications, or achievements in health and wellness."></textarea>
                    </div>
                    
                    <div class="form-group">
                        <label for="mentorQualifications"><i class="bi bi-award"></i> Qualifications (Optional)</label>
                        <textarea id="mentorQualifications" name="qualifications" rows="3" 
                                  placeholder="List any certifications, degrees, or credentials relevant to health coaching or mentoring."></textarea>
                    </div>
                    
                    <div class="application-disclaimer">
                        <p><strong>Note:</strong> All mentor applications are reviewed by our team. We'll contact you within 3-5 business days with our decision.</p>
                    </div>
                </form>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
                <button type="button" class="btn btn-primary" onclick="submitMentorApplication()">
                    <i class="bi bi-send"></i> Submit Application
                </button>
            </div>
        </div>
    `;
    
    // Close modal when clicking outside
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.remove();
        }
    });
    
    document.body.appendChild(modal);
};

window.submitMentorApplication = async function() {
    const form = document.getElementById('mentorApplicationForm');
    const formData = new FormData(form);
    
    // Get selected specialties
    const specialtyCheckboxes = form.querySelectorAll('input[name="specialty"]:checked');
    const specialties = Array.from(specialtyCheckboxes).map(cb => cb.value);
    
    if (specialties.length === 0) {
        alert('Please select at least one specialty.');
        return;
    }
    
    const bio = formData.get('bio');
    if (!bio || bio.trim().length < 100) {
        alert('Please provide a bio with at least 100 characters.');
        return;
    }
    
    const submitBtn = document.querySelector('.modal-footer .btn-primary');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="bi bi-arrow-clockwise"></i> Submitting...';
    
    try {
        const token = window.authManager.getToken();
        const response = await fetch('/api/users/apply-mentor', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                specialty: specialties,
                bio: bio.trim(),
                experience: formData.get('experience')?.trim(),
                qualifications: formData.get('qualifications')?.trim()
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Close modal
            document.querySelector('.modal').remove();
            
            // Show success message
            const dashboard = new MenteeDashboard();
            dashboard.showSuccess(data.message);
            
            // Refresh profile to show new status
            await dashboard.loadProfile();
        } else {
            alert('Failed to submit application: ' + (data.message || 'Please try again.'));
        }
    } catch (error) {
        console.error('Error submitting mentor application:', error);
        alert('Failed to submit application. Please check your connection and try again.');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
};
