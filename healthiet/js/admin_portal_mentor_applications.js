// JS for fetching and rendering mentor applications in the admin portal

// Redirect to login if not authenticated
if (!window.getAuthToken || !getAuthToken()) {
    window.location.href = 'auth.html';
}

document.addEventListener('DOMContentLoaded', function() {
    const mentorApplicationsSection = document.getElementById('mentorApplicationsSection');
    const mentorApplicationsTable = document.getElementById('mentorApplicationsTable').querySelector('tbody');
    const noMentorApplicationsMessage = document.getElementById('noMentorApplicationsMessage');

    // Show the section
    mentorApplicationsSection.style.display = 'block';

    // Add modal for dynamic details
    let detailsModal = document.getElementById('mentorAppDetailsModal');
    if (!detailsModal) {
        detailsModal = document.createElement('div');
        detailsModal.id = 'mentorAppDetailsModal';
        detailsModal.style.display = 'none';
        detailsModal.style.position = 'fixed';
        detailsModal.style.top = '0';
        detailsModal.style.left = '0';
        detailsModal.style.width = '100vw';
        detailsModal.style.height = '100vh';
        detailsModal.style.background = 'rgba(0,0,0,0.4)';
        detailsModal.style.zIndex = '9999';
        detailsModal.innerHTML = `
            <div id="mentorAppDetailsContent" style="background:#fff;max-width:500px;margin:60px auto;padding:30px;border-radius:10px;position:relative;box-shadow:0 4px 20px rgba(0,0,0,0.2);">
                <button id="closeMentorAppDetails" style="position:absolute;top:10px;right:10px;font-size:1.2em;">&times;</button>
                <div id="mentorAppDetailsBody"></div>
            </div>
        `;
        document.body.appendChild(detailsModal);
        document.getElementById('closeMentorAppDetails').onclick = function() {
            detailsModal.style.display = 'none';
        };
        detailsModal.onclick = function(e) {
            if (e.target === detailsModal) detailsModal.style.display = 'none';
        };
    }

    // Fetch mentor applications from backend
    async function fetchMentorApplications() {
        try {
            const res = await authFetch('/api/mentor-applications', { method: 'GET' });
            let data;
            try {
                data = await res.json();
            } catch (jsonErr) {
                noMentorApplicationsMessage.textContent = 'Server error: Could not parse response.';
                noMentorApplicationsMessage.style.display = 'block';
                mentorApplicationsSection.style.display = 'block';
                return;
            }
            if (!res.ok) {
                noMentorApplicationsMessage.textContent = data.message || 'Failed to load mentor applications (server error).';
                noMentorApplicationsMessage.style.display = 'block';
                mentorApplicationsSection.style.display = 'block';
                return;
            }
            mentorApplicationsTable.innerHTML = '';
            // Support both array and object (with .applications) responses
            const applications = Array.isArray(data) ? data : (Array.isArray(data.applications) ? data.applications : []);
            const pendingApps = applications.filter(app => app && app.mentorApplicationStatus === 'Pending');
            if (pendingApps.length > 0) {
                pendingApps.forEach(app => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${app.firstName || ''} ${app.lastName || ''}</td>
                        <td>${app.email}</td>
                        <td>${app.role}</td>
                        <td>${Array.isArray(app.specialty) ? app.specialty.join(', ') : ''}</td>
                        <td>${app.mentorApplicationStatus}</td>
                        <td class="action-buttons">
                            <button class="details-btn" data-id="${app._id}">Details</button>
                            <button class="approve-btn" data-id="${app._id}">Approve</button>
                            <button class="reject-btn" data-id="${app._id}">Reject</button>
                        </td>
                    `;
                    mentorApplicationsTable.appendChild(tr);
                });
                noMentorApplicationsMessage.style.display = 'none';
            } else {
                noMentorApplicationsMessage.textContent = 'No pending mentor applications.';
                noMentorApplicationsMessage.style.display = 'block';
            }
            mentorApplicationsSection.style.display = 'block';
        } catch (err) {
            mentorApplicationsTable.innerHTML = '';
            let msg = 'Failed to load mentor applications.';
            if (err && err.message) msg += ' ' + err.message;
            noMentorApplicationsMessage.textContent = msg;
            noMentorApplicationsMessage.style.display = 'block';
            mentorApplicationsSection.style.display = 'block';
            console.error('Mentor applications fetch error:', err); // DEBUG
        }
    }

    // --- Approved Mentors Section ---
    let approvedMentorsSection = document.getElementById('approvedMentorsSection');
    if (!approvedMentorsSection) {
        approvedMentorsSection = document.createElement('section');
        approvedMentorsSection.className = 'section-box';
        approvedMentorsSection.id = 'approvedMentorsSection';
        approvedMentorsSection.innerHTML = `
            <h2>Approved Mentors</h2>
            <table id="approvedMentorsTable">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Specialty</th>
                        <th>Bio</th>
                    </tr>
                </thead>
                <tbody></tbody>
            </table>
            <p id="noApprovedMentorsMessage" style="display:none;">No approved mentors.</p>
        `;
        document.querySelector('.container').appendChild(approvedMentorsSection);
    }
    const approvedMentorsTable = document.getElementById('approvedMentorsTable').querySelector('tbody');
    const noApprovedMentorsMessage = document.getElementById('noApprovedMentorsMessage');

    async function fetchApprovedMentors() {
        try {
            const res = await authFetch('/api/mentor-applications', { method: 'GET' });
            let data;
            try {
                data = await res.json();
            } catch (jsonErr) {
                noApprovedMentorsMessage.textContent = 'Server error: Could not parse response.';
                noApprovedMentorsMessage.style.display = 'block';
                return;
            }
            if (!res.ok) {
                noApprovedMentorsMessage.textContent = data.message || 'Failed to load approved mentors (server error).';
                noApprovedMentorsMessage.style.display = 'block';
                return;
            }
            approvedMentorsTable.innerHTML = '';
            const applications = Array.isArray(data) ? data : (Array.isArray(data.applications) ? data.applications : []);
            const approved = applications.filter(app => app.mentorApplicationStatus === 'Approved' && app.role === 'Mentor');
            if (approved.length > 0) {
                approved.forEach(app => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${app.firstName || ''} ${app.lastName || ''}</td>
                        <td>${app.email}</td>
                        <td>${Array.isArray(app.specialty) ? app.specialty.join(', ') : ''}</td>
                        <td>${app.bio || ''}</td>
                    `;
                    approvedMentorsTable.appendChild(tr);
                });
                noApprovedMentorsMessage.style.display = 'none';
            } else {
                noApprovedMentorsMessage.style.display = 'block';
            }
        } catch (err) {
            approvedMentorsTable.innerHTML = '';
            noApprovedMentorsMessage.textContent = 'Failed to load approved mentors.';
            noApprovedMentorsMessage.style.display = 'block';
        }
    }

    // Approve/Reject/Details event delegation
    mentorApplicationsTable.addEventListener('click', async function(e) {
        if (e.target.classList.contains('approve-btn')) {
            const id = e.target.getAttribute('data-id');
            await updateMentorApplicationStatus(id, 'approve');
        } else if (e.target.classList.contains('reject-btn')) {
            const id = e.target.getAttribute('data-id');
            await updateMentorApplicationStatus(id, 'reject');
        } else if (e.target.classList.contains('details-btn')) {
            const id = e.target.getAttribute('data-id');
            // Find the app data from the current table (already fetched)
            const row = e.target.closest('tr');
            const cells = row.querySelectorAll('td');
            // Display all details in modal
            document.getElementById('mentorAppDetailsBody').innerHTML = `
                <h3>Mentor Application Details</h3>
                <p><strong>Name:</strong> ${cells[0].textContent}</p>
                <p><strong>Email:</strong> ${cells[1].textContent}</p>
                <p><strong>Role:</strong> ${cells[2].textContent}</p>
                <p><strong>Specialty:</strong> ${cells[3].textContent}</p>
                <p><strong>Status:</strong> ${cells[4].textContent}</p>
            `;
            detailsModal.style.display = 'block';
        }
    });

    async function updateMentorApplicationStatus(id, action) {
        try {
            const res = await authFetch(`/api/mentor-applications/${action}/${id}`, { method: 'PUT' });
            const data = await res.json();
            await fetchAllMentorData();
        } catch (err) {
            alert('Failed to update application status.');
        }
    }

    // Call both fetchers on load and after approve/reject
    async function fetchAllMentorData() {
        await fetchMentorApplications();
        await fetchApprovedMentors();
    }

    fetchAllMentorData();
});
