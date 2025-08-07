// js/mentor_applications.js
// Dynamic mentor applications management
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication
    if (!window.authManager) {
        console.error('Auth manager not available');
        return;
    }

    const token = window.authManager.getToken();
    if (!token) {
        window.location.href = 'auth.html';
        return;
    }

    // Check if user is admin
    const userRole = window.authManager.getUserRole();
    if (userRole !== 'Admin') {
        alert('Access denied. Only administrators can view mentor applications.');
        window.location.href = 'index.html';
        return;
    }

    // Initialize the page
    initMentorApplicationsPage();
});

async function initMentorApplicationsPage() {
    // Set up filters
    setupFilters();
    
    // Load applications
    await loadMentorApplications();
    
    // Set up modal handlers
    setupModalHandlers();
}

function setupFilters() {
    const statusFilter = document.getElementById('statusFilter');
    const specializationFilter = document.getElementById('specializationFilter');
    
    if (statusFilter) {
        statusFilter.addEventListener('change', filterApplications);
    }
    
    if (specializationFilter) {
        specializationFilter.addEventListener('change', filterApplications);
    }
}

let allApplications = [];

async function loadMentorApplications() {
    const loadingPlaceholder = document.querySelector('.loading-placeholder');
    const applicationsGrid = document.getElementById('applicationsGrid');
    
    if (loadingPlaceholder) {
        loadingPlaceholder.innerHTML = `
            <div class="feedback-message">
                <div class="loading-spinner"></div>
                <p>Loading applications...</p>
            </div>
        `;
    }

    try {
        const token = window.authManager.getToken();
        const response = await fetch('/api/mentor-applications', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        
        if (data.success && data.applications) {
            allApplications = data.applications;
            renderApplications(allApplications);
            updateStatistics(allApplications);
        } else {
            showNoApplicationsMessage();
            updateStatistics([]);
        }

    } catch (error) {
        console.error('Error loading mentor applications:', error);
        showErrorMessage('Failed to load mentor applications. Please try again.');
        updateStatistics([]); // Set stats to zero on error
    }
}

function renderApplications(applications) {
    const applicationsGrid = document.getElementById('applicationsGrid');
    
    if (!applications || applications.length === 0) {
        showNoApplicationsMessage();
        return;
    }

    applicationsGrid.innerHTML = '';

    applications.forEach(application => {
        const card = createApplicationCard(application);
        applicationsGrid.appendChild(card);
    });

    // Add event listeners to buttons
    setupApplicationCardListeners();
}

function createApplicationCard(application) {
    const card = document.createElement('div');
    card.className = 'application-card';
    card.setAttribute('data-id', application._id);
    
    const statusClass = getStatusClass(application.mentorApplicationStatus);
    const formattedDate = new Date(application.createdAt).toLocaleDateString();
    const specialty = Array.isArray(application.specialty) 
        ? application.specialty.join(', ') 
        : (application.specialty || 'Not specified');

    card.innerHTML = `
        <div class="application-header">
            <div class="applicant-info">
                <div class="applicant-avatar">
                    ${getInitials(application.firstName, application.lastName)}
                </div>
                <div class="applicant-details">
                    <h3>${application.firstName || ''} ${application.lastName || ''}</h3>
                    <p class="applicant-email">${application.email}</p>
                </div>
            </div>
            <div class="application-status">
                <span class="status-badge ${statusClass}">
                    ${formatStatus(application.mentorApplicationStatus)}
                </span>
            </div>
        </div>
        
        <div class="application-details">
            <div class="detail-item">
                <span class="detail-label">Specialization:</span>
                <span class="specialization-badge">${specialty}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Bio:</span>
                <span class="detail-value">${truncateText(application.bio || 'No bio provided', 100)}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Applied:</span>
                <span class="detail-value">${formattedDate}</span>
            </div>
        </div>
        
        <div class="actions">
            <button class="view-btn" data-id="${application._id}">
                <i class="bi bi-eye"></i> View Details
            </button>
            ${application.mentorApplicationStatus === 'Pending' ? `
                <button class="approve-btn" data-id="${application._id}">
                    <i class="bi bi-check-circle"></i> Approve
                </button>
                <button class="reject-btn" data-id="${application._id}">
                    <i class="bi bi-x-circle"></i> Reject
                </button>
            ` : ''}
        </div>
    `;

    return card;
}

function setupApplicationCardListeners() {
    // View buttons
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const appId = this.getAttribute('data-id');
            viewApplicationDetails(appId);
        });
    });

    // Approve buttons
    document.querySelectorAll('.approve-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const appId = this.getAttribute('data-id');
            approveApplication(appId);
        });
    });

    // Reject buttons
    document.querySelectorAll('.reject-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const appId = this.getAttribute('data-id');
            rejectApplication(appId);
        });
    });
}

function getInitials(firstName, lastName) {
    const first = firstName ? firstName.charAt(0).toUpperCase() : '';
    const last = lastName ? lastName.charAt(0).toUpperCase() : '';
    return first + last || 'U';
}

function getStatusClass(status) {
    switch (status) {
        case 'Pending': return 'status-pending';
        case 'Approved': return 'status-approved';
        case 'Rejected': return 'status-rejected';
        default: return 'status-pending';
    }
}

function formatStatus(status) {
    return status ? status.charAt(0).toUpperCase() + status.slice(1).toLowerCase() : 'Pending';
}

function truncateText(text, maxLength) {
    if (!text) return 'N/A';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
}

function filterApplications() {
    const statusFilter = document.getElementById('statusFilter').value;
    const specializationFilter = document.getElementById('specializationFilter').value;

    let filteredApplications = allApplications.filter(app => {
        const statusMatch = statusFilter === 'all' || 
            app.mentorApplicationStatus.toLowerCase() === statusFilter.toLowerCase();
        
        const specializationMatch = specializationFilter === 'all' || 
            (Array.isArray(app.specialty) && app.specialty.some(s => 
                s.toLowerCase().includes(specializationFilter.toLowerCase())
            )) ||
            (typeof app.specialty === 'string' && 
                app.specialty.toLowerCase().includes(specializationFilter.toLowerCase()));

        return statusMatch && specializationMatch;
    });

    renderApplications(filteredApplications);
}

async function viewApplicationDetails(appId) {
    try {
        const token = window.authManager.getToken();
        const response = await fetch(`/api/mentor-applications/${appId}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch application details');
        }

        const data = await response.json();
        
        if (data.success && data.application) {
            showApplicationModal(data.application);
        } else {
            alert('Failed to load application details');
        }

    } catch (error) {
        console.error('Error loading application details:', error);
        alert('Failed to load application details. Please try again.');
    }
}

function showApplicationModal(application) {
    const modal = document.getElementById('applicationModal');
    if (!modal) return;

    // Populate modal with application data
    document.getElementById('modalFullName').textContent = 
        `${application.firstName || ''} ${application.lastName || ''}`;
    document.getElementById('modalEmail').textContent = application.email;
    document.getElementById('modalSpecialization').textContent = 
        Array.isArray(application.specialty) ? application.specialty.join(', ') : 
        (application.specialty || 'Not specified');
    document.getElementById('modalExperience').textContent = 
        application.experience || 'Not provided';
    document.getElementById('modalCertifications').textContent = 
        application.certifications || 'Not provided';
    document.getElementById('modalEducation').textContent = 
        application.education || 'Not provided';
    document.getElementById('modalAppDate').textContent = 
        new Date(application.createdAt).toLocaleDateString();
    document.getElementById('modalStatement').textContent = 
        application.bio || 'No bio provided';

    // Set status badge
    const statusSpan = document.getElementById('modalStatus');
    statusSpan.textContent = formatStatus(application.mentorApplicationStatus);
    statusSpan.className = `status-badge ${getStatusClass(application.mentorApplicationStatus)}`;

    // Set up action buttons
    const approveBtn = document.getElementById('approveBtn');
    const rejectBtn = document.getElementById('rejectBtn');
    
    if (application.mentorApplicationStatus === 'Pending') {
        approveBtn.style.display = 'inline-block';
        rejectBtn.style.display = 'inline-block';
        
        approveBtn.onclick = () => {
            modal.style.display = 'none';
            approveApplication(application._id);
        };
        
        rejectBtn.onclick = () => {
            modal.style.display = 'none';
            rejectApplication(application._id);
        };
    } else {
        approveBtn.style.display = 'none';
        rejectBtn.style.display = 'none';
    }

    // Show modal
    modal.style.display = 'flex';
}

async function approveApplication(appId) {
    if (!confirm('Are you sure you want to approve this mentor application?')) {
        return;
    }

    try {
        const token = window.authManager.getToken();
        const response = await fetch(`/api/mentor-applications/approve/${appId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (data.success) {
            showFeedback('Application approved successfully!', 'success');
            await loadMentorApplications(); // Reload applications and update stats
        } else {
            alert(`Failed to approve application: ${data.message}`);
        }

    } catch (error) {
        console.error('Error approving application:', error);
        alert('Failed to approve application. Please try again.');
    }
}

async function rejectApplication(appId) {
    const reason = prompt('Please provide a reason for rejection (optional):');
    
    if (!confirm('Are you sure you want to reject this mentor application?')) {
        return;
    }

    try {
        const token = window.authManager.getToken();
        const response = await fetch(`/api/mentor-applications/reject/${appId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ reason: reason || '' })
        });

        const data = await response.json();

        if (data.success) {
            showFeedback('Application rejected.', 'info');
            await loadMentorApplications(); // Reload applications and update stats
        } else {
            alert(`Failed to reject application: ${data.message}`);
        }

    } catch (error) {
        console.error('Error rejecting application:', error);
        alert('Failed to reject application. Please try again.');
    }
}

function setupModalHandlers() {
    const modal = document.getElementById('applicationModal');
    const closeBtn = modal?.querySelector('.close-modal');

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }

    // Close modal when clicking outside
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    }
}

function showNoApplicationsMessage() {
    const applicationsGrid = document.getElementById('applicationsGrid');
    applicationsGrid.innerHTML = `
        <div class="no-applications">
            <div class="feedback-message">
                <i class="bi bi-inbox"></i>
                <h3>No Applications Found</h3>
                <p>There are currently no mentor applications to review.</p>
            </div>
        </div>
    `;
}

function showErrorMessage(message) {
    const applicationsGrid = document.getElementById('applicationsGrid');
    applicationsGrid.innerHTML = `
        <div class="error-message">
            <div class="feedback-message">
                <i class="bi bi-exclamation-triangle"></i>
                <h3>Error</h3>
                <p>${message}</p>
                <button onclick="loadMentorApplications()" class="btn btn-primary">
                    <i class="bi bi-arrow-clockwise"></i> Retry
                </button>
            </div>
        </div>
    `;
}

function showFeedback(message, type = 'info') {
    const feedback = document.getElementById('applicationFeedback');
    if (!feedback) return;

    feedback.className = `feedback-message ${type}`;
    feedback.innerHTML = `
        <i class="bi bi-${type === 'success' ? 'check-circle' : type === 'error' ? 'x-circle' : 'info-circle'}"></i>
        <p>${message}</p>
    `;
    feedback.style.display = 'block';

    // Hide after 5 seconds
    setTimeout(() => {
        feedback.style.display = 'none';
    }, 5000);
}

function updateStatistics(applications) {
    const totalApplications = applications.length;
    const pendingApplications = applications.filter(app => app.mentorApplicationStatus === 'Pending').length;
    const approvedApplications = applications.filter(app => app.mentorApplicationStatus === 'Approved').length;
    const rejectedApplications = applications.filter(app => app.mentorApplicationStatus === 'Rejected').length;

    // Update the stats display
    const totalElement = document.getElementById('totalApplications');
    const pendingElement = document.getElementById('pendingApplications');
    const approvedElement = document.getElementById('approvedApplications');
    const rejectedElement = document.getElementById('rejectedApplications');

    if (totalElement) totalElement.textContent = totalApplications;
    if (pendingElement) pendingElement.textContent = pendingApplications;
    if (approvedElement) approvedElement.textContent = approvedApplications;
    if (rejectedElement) rejectedElement.textContent = rejectedApplications;
}

// Export functions for global access
window.loadMentorApplications = loadMentorApplications;
window.viewApplicationDetails = viewApplicationDetails;
window.approveApplication = approveApplication;
window.rejectApplication = rejectApplication;
