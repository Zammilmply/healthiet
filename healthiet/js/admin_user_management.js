// js/admin_user_management.js

/**
 * Manages the "Users" section of the Admin Portal, including:
 * - Fetching and rendering a list of all users.
 * - Handling view, edit, and delete actions via modals.
 * - Interacting with the backend API for user data.
 */

// Global elements for modals
const userDetailsModal = document.getElementById('userDetailsModal');
const editUserModal = document.getElementById('editUserModal');
const closeUserDetailsModalBtn = document.getElementById('closeUserDetailsModal');
const closeEditUserModalBtn = document.getElementById('closeEditUserModal');
const editUserForm = document.getElementById('editUserForm');

// Elements for user details display
const detailUserName = document.getElementById('detailUserName');
const detailUserEmail = document.getElementById('detailUserEmail');
const detailUserRole = document.getElementById('detailUserRole');
const detailUserStatus = document.getElementById('detailUserStatus');
const detailUserJoined = document.getElementById('detailUserJoined');
const detailMentorAppStatus = document.getElementById('detailMentorAppStatus');

// Elements for edit user form
const editUserId = document.getElementById('editUserId');
const editUserName = document.getElementById('editUserName');
const editUserEmail = document.getElementById('editUserEmail');
const editUserRole = document.getElementById('editUserRole');
const editUserMentorAppStatus = document.getElementById('editUserMentorAppStatus');

let modalsInitialized = false;

function openModal(modal) {
    modal.classList.add('visible');
    document.body.style.overflow = 'hidden';
    setTimeout(() => modal.querySelector('.modal-content')?.classList.add('show'), 10);
}
function closeModal(modal) {
    modal.classList.remove('visible');
    document.body.style.overflow = '';
    if (modal.querySelector('.modal-content')) {
        modal.querySelector('.modal-content').classList.remove('show');
    }
    // Optionally clear modal content fields here
}

/**
 * Initializes the user management section.
 * This function is called by admin_portal_nav.js when the "Users" sidebar link is clicked.
 */
async function initUserManagement() {
    console.log('Initializing User Management...');
    await fetchAndRenderUsers();
    // Only add modal closing event listeners once
    if (!modalsInitialized) {
        closeUserDetailsModalBtn.addEventListener('click', () => closeModal(userDetailsModal));
        closeEditUserModalBtn.addEventListener('click', () => closeModal(editUserModal));
        window.addEventListener('click', (event) => {
            if (event.target === userDetailsModal) closeModal(userDetailsModal);
            if (event.target === editUserModal) closeModal(editUserModal);
        });
        window.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                if (userDetailsModal.classList.contains('visible')) closeModal(userDetailsModal);
                if (editUserModal.classList.contains('visible')) closeModal(editUserModal);
            }
        });
        // Handle edit form submission
        editUserForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const userId = editUserId.value;
            const updatedData = {
                name: editUserName.value,
                email: editUserEmail.value,
                role: editUserRole.value,
                mentorApplicationStatus: editUserMentorAppStatus.value
            };
            await saveUser(userId, updatedData);
        });
        modalsInitialized = true;
    }
}

/**
 * Fetches all users from the backend and renders them into the user grid.
 */
async function fetchAndRenderUsers() {
    const userGrid = document.getElementById('userGrid');
    if (!userGrid) {
        console.error('User grid element not found.');
        return;
    }
    userGrid.innerHTML = '<p style="color: #666; text-align: center;">Loading users...</p>'; // Show loading

    try {
        // Use globalAuth.fetchAuthenticated to ensure JWT token is included
        const response = await globalAuth.fetchAuthenticated('/api/users');
        if (!response.ok) {
            if (response.status === 403) {
                userGrid.innerHTML = '<p style="color: red; text-align: center;">Access Denied: You do not have permission to view users.</p>';
            } else {
                const errorData = await response.json();
                userGrid.innerHTML = `<p style="color: red; text-align: center;">Failed to fetch users: ${errorData.message || response.statusText}</p>`;
            }
            console.error('Failed to fetch users:', response.status, await response.text());
            return;
        }
        const users = await response.json();

        if (users.length === 0) {
            userGrid.innerHTML = '<p style="text-align: center;">No users found.</p>';
            return;
        }

        userGrid.innerHTML = ''; // Clear loading/previous content

        users.forEach(user => {
            const userCard = document.createElement('div');
            userCard.className = 'user-card';
            userCard.innerHTML = `
                <h3>${user.name}</h3>
                <p><strong>Email:</strong> ${user.email}</p>
                <p><strong>Role:</strong> ${user.role}</p>
                <p><strong>Mentor Status:</strong> ${user.mentorApplicationStatus || 'N/A'}</p>
                <div class="actions">
                    <button class="view-btn" data-id="${user._id}">View</button>
                    <button class="edit-btn" data-id="${user._id}">Edit</button>
                    <button class="delete-btn" data-id="${user._id}">Delete</button>
                </div>
            `;
            userGrid.appendChild(userCard);
        });

        // Attach event listeners to the action buttons after rendering
        userGrid.querySelectorAll('.view-btn').forEach(button => {
            button.addEventListener('click', (e) => showUserDetails(e.target.dataset.id));
        });
        userGrid.querySelectorAll('.edit-btn').forEach(button => {
            button.addEventListener('click', (e) => showEditUser(e.target.dataset.id));
        });
        userGrid.querySelectorAll('.delete-btn').forEach(button => {
            button.addEventListener('click', (e) => deleteUser(e.target.dataset.id));
        });

    } catch (error) {
        console.error('Error fetching users:', error);
        userGrid.innerHTML = '<p style="color: red; text-align: center;">An unexpected error occurred while fetching users.</p>';
    }
}

/**
 * Displays the user details modal with information for a specific user.
 * @param {string} userId - The ID of the user to display.
 */
function showUserDetails(userId) {
    // Fetch user details and show in modal
    fetch(`http://localhost:5000/api/users/${userId}`, {
        headers: { 'Authorization': 'Bearer ' + (localStorage.getItem('authToken') || '') }
    })
    .then(res => res.json())
    .then(user => {
        const html = `
            <h2>User Details</h2>
            <p><strong>Name:</strong> ${user.firstName || ''} ${user.lastName || ''}</p>
            <p><strong>Email:</strong> ${user.email}</p>
            <p><strong>Role:</strong> ${user.role}</p>
            <p><strong>Status:</strong> ${user.mentorApplicationStatus || ''}</p>
            <p><strong>Joined:</strong> ${user.createdAt ? new Date(user.createdAt).toLocaleString() : ''}</p>
        `;
        window.openAdminModal(html);
    });
}

/**
 * Displays the edit user modal, pre-populating it with existing user data.
 * @param {string} userId - The ID of the user to edit.
 */
function showEditUser(userId) {
    // Fetch user details and show edit form in modal
    fetch(`/api/users/${userId}`, {
        headers: { 'Authorization': 'Bearer ' + (localStorage.getItem('authToken') || '') }
    })
    .then(res => res.json())
    .then(user => {
        const html = `
            <h2>Edit User</h2>
            <form id="editUserFormModal">
                <input type="hidden" name="userId" value="${user._id}">
                <label>Name: <input type="text" name="name" value="${user.firstName || ''} ${user.lastName || ''}" required></label><br>
                <label>Email: <input type="email" name="email" value="${user.email}" required></label><br>
                <label>Role: <select name="role">
                    <option value="Mentee"${user.role==='Mentee'?' selected':''}>Mentee</option>
                    <option value="Mentor"${user.role==='Mentor'?' selected':''}>Mentor</option>
                    <option value="Admin"${user.role==='Admin'?' selected':''}>Admin</option>
                </select></label><br>
                <label>Status: <input type="text" name="mentorApplicationStatus" value="${user.mentorApplicationStatus || ''}"></label><br>
                <button type="submit">Save</button>
            </form>
        `;
        window.openAdminModal(html);
        document.getElementById('editUserFormModal').onsubmit = function(e) {
            e.preventDefault();
            const form = e.target;
            const updated = {
                name: form.name.value,
                email: form.email.value,
                role: form.role.value,
                mentorApplicationStatus: form.mentorApplicationStatus.value
            };
            fetch(`/api/users/${userId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + (localStorage.getItem('authToken') || '')
                },
                body: JSON.stringify(updated)
            })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    window.closeAdminModal();
                    window.initUserManagement(document.getElementById('userGrid'));
                } else {
                    alert('Failed to update user.');
                }
            });
        };
    });
}

/**
 * Sends a PUT request to the backend to save updated user data.
 * @param {string} userId - The ID of the user to update.
 * @param {Object} updatedData - The data object containing updated user fields.
 */
async function saveUser(userId, updatedData) {
    try {
        const response = await globalAuth.fetchAuthenticated(`/api/users/${userId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to save user: ${errorData.message || response.statusText}`);
        }

        console.log('User saved successfully!');
        closeModal(editUserModal); // Close the modal
        await fetchAndRenderUsers(); // Refresh the user list
    } catch (error) {
        console.error('Error saving user:', error);
        alert(`Could not save user: ${error.message}`);
    }
}

/**
 * Deletes a user by ID after confirming with the admin.
 * @param {string} userId - The ID of the user to delete.
 */
async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        return;
    }
    try {
        const response = await globalAuth.fetchAuthenticated(`/api/users/${userId}`, { method: 'DELETE' });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to delete user: ${errorData.message || response.statusText}`);
        }

        console.log('User deleted successfully!');
        await fetchAndRenderUsers(); // Refresh the user list
    } catch (error) {
        console.error('Error deleting user:', error);
        alert(`Could not delete user: ${error.message}`);
    }
}

// Add after user details rendering logic
function addUserManagementControls(userId, container) {
    // Add View Logs button
    const viewLogsBtn = document.createElement('button');
    viewLogsBtn.textContent = 'View Logs';
    viewLogsBtn.onclick = function() {
        fetch(`/api/admin/logs/user/${userId}`)
            .then(res => res.json())
            .then(logs => {
                let html = `<h2>User Activity Logs</h2><pre>${JSON.stringify(logs, null, 2)}</pre>`;
                window.openAdminModal(html);
            });
    };
    container.appendChild(viewLogsBtn);

    // Add Change Role dropdown
    const roleSelect = document.createElement('select');
    ['Mentee', 'Mentor', 'Admin'].forEach(role => {
        const opt = document.createElement('option');
        opt.value = role;
        opt.textContent = role;
        roleSelect.appendChild(opt);
    });
    const changeRoleBtn = document.createElement('button');
    changeRoleBtn.textContent = 'Change Role';
    changeRoleBtn.onclick = function() {
        fetch(`/api/admin/users/${userId}/role`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: roleSelect.value })
        }).then(() => window.location.reload());
    };
    container.appendChild(roleSelect);
    container.appendChild(changeRoleBtn);
}

// Add New User Modal logic
function showAddUserModal() {
    const html = `
        <h2>Add New User</h2>
        <form id="addUserFormModal">
            <label>First Name: <input type="text" name="firstName" required></label><br>
            <label>Last Name: <input type="text" name="lastName" required></label><br>
            <label>Email: <input type="email" name="email" required></label><br>
            <label>Password: <input type="password" name="password" required></label><br>
            <label>Role: <select name="role">
                <option value="Mentee">Mentee</option>
                <option value="Mentor">Mentor</option>
                <option value="Admin">Admin</option>
            </select></label><br>
            <button type="submit">Add User</button>
        </form>
        <div id="addUserFeedback" style="color: red; margin-top: 8px;"></div>
    `;
    window.openAdminModal(html);
    document.getElementById('addUserFormModal').onsubmit = async function(e) {
        e.preventDefault();
        const form = e.target;
        const newUser = {
            firstName: form.firstName.value.trim(),
            lastName: form.lastName.value.trim(),
            email: form.email.value.trim(),
            password: form.password.value,
            role: form.role.value
        };
        try {
            const res = await fetch('/api/users', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + (localStorage.getItem('authToken') || '')
                },
                body: JSON.stringify(newUser)
            });
            const data = await res.json();
            if (data.success) {
                document.getElementById('addUserFeedback').style.color = 'green';
                document.getElementById('addUserFeedback').textContent = 'User added successfully!';
                setTimeout(async () => {
                    window.closeAdminModal && window.closeAdminModal();
                    await fetchAndRenderUsers();
                }, 1000);
            } else {
                document.getElementById('addUserFeedback').style.color = 'red';
                document.getElementById('addUserFeedback').textContent = data.message || 'Failed to add user.';
            }
        } catch (err) {
            document.getElementById('addUserFeedback').style.color = 'red';
            document.getElementById('addUserFeedback').textContent = 'Error adding user.';
        }
    };
}

// Add button to open Add User Modal
if (document.getElementById('userGrid')) {
    let addUserBtn = document.getElementById('addUserBtn');
    if (!addUserBtn) {
        addUserBtn = document.createElement('button');
        addUserBtn.id = 'addUserBtn';
        addUserBtn.textContent = 'Add New User';
        addUserBtn.style = 'margin-bottom:16px;';
        addUserBtn.className = 'btn btn-primary';
        document.getElementById('userGrid').parentNode.insertBefore(addUserBtn, document.getElementById('userGrid'));
        addUserBtn.onclick = showAddUserModal;
    }
}
