// js/admin_mentor_management.js
// Dynamically fetch and display all mentors for admin portal
window.initMentorManagement = function(container) {
    container.innerHTML = '<div>Loading mentors...</div>';
    fetch('/api/users?role=Mentor', {
        headers: { 'Authorization': 'Bearer ' + (localStorage.getItem('authToken') || '') }
    })
    .then(res => res.json())
    .then(data => {
        if (!data.users || !Array.isArray(data.users)) {
            container.innerHTML = '<div>No mentors found.</div>';
            return;
        }
        let html = `<table style="width:100%;border-collapse:collapse;background:#fff;color:#222;">
            <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Specialty</th><th>Bio</th><th>Status</th><th>Registered</th><th>Last Login</th><th>Actions</th></tr></thead><tbody>`;
        data.users.forEach(mentor => {
            html += `<tr>
                <td>${mentor._id}</td>
                <td>${mentor.firstName || ''} ${mentor.lastName || ''}</td>
                <td>${mentor.email}</td>
                <td>${Array.isArray(mentor.specialty) ? mentor.specialty.join(', ') : mentor.specialty || ''}</td>
                <td>${mentor.bio || ''}</td>
                <td>${mentor.status || ''}</td>
                <td>${mentor.createdAt ? new Date(mentor.createdAt).toLocaleDateString() : ''}</td>
                <td>${mentor.lastLogin ? new Date(mentor.lastLogin).toLocaleString() : ''}</td>
                <td style="min-width:200px;">
                    <button class="view-mentor-btn" data-id="${mentor._id}">View</button>
                    <button class="edit-mentor-btn" data-id="${mentor._id}">Edit</button>
                    <button class="delete-mentor-btn" data-id="${mentor._id}">Delete</button>
                    <button class="view-mentor-logs-btn" data-id="${mentor._id}">View Logs</button>
                    ${mentor.status === 'pending' ? `<button class="approve-mentor-btn" data-id="${mentor._id}">Approve</button><button class="reject-mentor-btn" data-id="${mentor._id}">Reject</button>` : ''}
                    ${mentor.status === 'active' ? `<button class="suspend-mentor-btn" data-id="${mentor._id}">Suspend</button>` : ''}
                </td>
            </tr>`;
        });
        html += '</tbody></table>';
        container.innerHTML = html;
        // Attach event listeners for actions
        container.querySelectorAll('.view-mentor-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                // Fetch mentor details and show in modal
                fetch(`/api/users/${this.dataset.id}`, {
                    headers: { 'Authorization': 'Bearer ' + (localStorage.getItem('authToken') || '') }
                })
                .then(res => res.json())
                .then(mentor => {
                    const html = `
                        <h2>Mentor Details</h2>
                        <p><strong>Name:</strong> ${mentor.firstName || ''} ${mentor.lastName || ''}</p>
                        <p><strong>Email:</strong> ${mentor.email}</p>
                        <p><strong>Specialty:</strong> ${Array.isArray(mentor.specialty) ? mentor.specialty.join(', ') : mentor.specialty || ''}</p>
                        <p><strong>Bio:</strong> ${mentor.bio || ''}</p>
                        <p><strong>Status:</strong> ${mentor.status || ''}</p>
                        <p><strong>Registered:</strong> ${mentor.createdAt ? new Date(mentor.createdAt).toLocaleDateString() : ''}</p>
                        <p><strong>Last Login:</strong> ${mentor.lastLogin ? new Date(mentor.lastLogin).toLocaleString() : ''}</p>
                    `;
                    window.openAdminModal(html);
                });
            });
        });
        container.querySelectorAll('.edit-mentor-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                // Fetch mentor details and show edit form in modal
                fetch(`/api/users/${this.dataset.id}`, {
                    headers: { 'Authorization': 'Bearer ' + (localStorage.getItem('authToken') || '') }
                })
                .then(res => res.json())
                .then(mentor => {
                    const html = `
                        <h2>Edit Mentor</h2>
                        <form id="editMentorFormModal">
                            <input type="hidden" name="mentorId" value="${mentor._id}">
                            <label>First Name: <input type="text" name="firstName" value="${mentor.firstName || ''}" required></label><br>
                            <label>Last Name: <input type="text" name="lastName" value="${mentor.lastName || ''}" required></label><br>
                            <label>Email: <input type="email" name="email" value="${mentor.email}" required></label><br>
                            <label>Specialty: <input type="text" name="specialty" value="${Array.isArray(mentor.specialty) ? mentor.specialty.join(', ') : mentor.specialty || ''}"></label><br>
                            <label>Bio: <textarea name="bio">${mentor.bio || ''}</textarea></label><br>
                            <button type="submit">Save</button>
                        </form>
                    `;
                    window.openAdminModal(html);
                    document.getElementById('editMentorFormModal').onsubmit = function(e) {
                        e.preventDefault();
                        const form = e.target;
                        const updated = {
                            firstName: form.firstName.value.trim(),
                            lastName: form.lastName.value.trim(),
                            email: form.email.value.trim(),
                            specialty: form.specialty.value.split(',').map(s => s.trim()).filter(Boolean),
                            bio: form.bio.value
                        };
                        fetch(`/api/users/${mentor._id}`, {
                            method: 'PUT',
                            headers: {
                                'Content-Type': 'application/json',
                                'Authorization': 'Bearer ' + (localStorage.getItem('authToken') || '')
                            },
                            body: JSON.stringify(updated)
                        })
                        .then(res => res.json())
                        .then(data => {
                            if (data && data.success) {
                                alert('User updated successfully!');
                                window.closeAdminModal();
                                fetchAndRenderUsers();
                            } else {
                                alert('Failed to update user: ' + (data.message || 'Unknown error'));
                            }
                        })
                        .catch(err => {
                            alert('Error updating user: ' + err.message);
                        });
                    };
                });
            });
        });
        container.querySelectorAll('.delete-mentor-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                if (confirm('Are you sure you want to delete this mentor?')) {
                    container.innerHTML = '<div>Deleting mentor...</div>';
                    deleteMentor(this.dataset.id, container);
                }
            });
        });
        container.querySelectorAll('.view-mentor-logs-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const mentorId = this.dataset.id;
                window.openAdminModal('<div>Loading logs...</div>');
                Promise.all([
                    fetch(`/api/admin/logs/mentor/${mentorId}`),
                    fetch(`/api/admin/logs/mentor/${mentorId}/chat`),
                    fetch(`/api/admin/logs/mentor/${mentorId}/mentees`)
                ]).then(async ([usageRes, chatRes, menteeRes]) => {
                    const usageLogs = await usageRes.json();
                    const chatLogs = await chatRes.json();
                    const menteeAssignments = await menteeRes.json();
                    let html = `<h2>Mentor Logs</h2>`;
                    html += `<div style='display:flex;gap:10px;'>
                        <button onclick="document.getElementById('usageTab').style.display='block';document.getElementById('chatTab').style.display='none';document.getElementById('menteeTab').style.display='none';">Usage Logs</button>
                        <button onclick="document.getElementById('usageTab').style.display='none';document.getElementById('chatTab').style.display='block';document.getElementById('menteeTab').style.display='none';">Chat Logs</button>
                        <button onclick="document.getElementById('usageTab').style.display='none';document.getElementById('chatTab').style.display='none';document.getElementById('menteeTab').style.display='block';">Mentee Assignments</button>
                    </div>`;
                    html += `<div id='usageTab' style='display:block;'><h3>Usage Logs</h3><pre>${JSON.stringify(usageLogs, null, 2)}</pre></div>`;
                    html += `<div id='chatTab' style='display:none;'><h3>Chat Logs</h3><pre>${JSON.stringify(chatLogs, null, 2)}</pre></div>`;
                    html += `<div id='menteeTab' style='display:none;'><h3>Mentee Assignments</h3><pre>${JSON.stringify(menteeAssignments, null, 2)}</pre></div>`;
                    window.openAdminModal(html);
                });
            });
        });
        container.querySelectorAll('.approve-mentor-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                container.innerHTML = '<div>Approving mentor...</div>';
                fetch(`/api/admin/mentors/${this.dataset.id}/approve`, { method: 'POST' })
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            alert('Mentor approved successfully.');
                            window.initMentorManagement(container);
                        } else {
                            alert('Failed to approve mentor.');
                        }
                    })
                    .catch(err => {
                        alert('Error approving mentor: ' + err.message);
                    });
            });
        });
        container.querySelectorAll('.reject-mentor-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                container.innerHTML = '<div>Rejecting mentor...</div>';
                fetch(`/api/admin/mentors/${this.dataset.id}/reject`, { method: 'POST' })
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            alert('Mentor rejected successfully.');
                            window.initMentorManagement(container);
                        } else {
                            alert('Failed to reject mentor.');
                        }
                    })
                    .catch(err => {
                        alert('Error rejecting mentor: ' + err.message);
                    });
            });
        });
        container.querySelectorAll('.suspend-mentor-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                container.innerHTML = '<div>Suspending mentor...</div>';
                fetch(`/api/admin/mentors/${this.dataset.id}/suspend`, { method: 'POST' })
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            alert('Mentor suspended successfully.');
                            window.initMentorManagement(container);
                        } else {
                            alert('Failed to suspend mentor.');
                        }
                    })
                    .catch(err => {
                        alert('Error suspending mentor: ' + err.message);
                    });
            });
        });
    })
    .catch(err => {
        container.innerHTML = '<div>Error loading mentors: ' + err.message + '</div>';
    });
};
