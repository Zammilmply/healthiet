// js/admin_recipe_management.js
// Dynamically fetch and display all recipes for admin portal
window.initRecipeManagement = function(container) {
    container.innerHTML = '<div>Loading recipes...</div>';
    fetch('/api/recipes', {
        headers: { 'Authorization': 'Bearer ' + (localStorage.getItem('authToken') || '') }
    })
    .then(res => res.json())
    .then(data => {
        if (!data.recipes || !Array.isArray(data.recipes)) {
            container.innerHTML = '<div>No recipes found.</div>';
            return;
        }
        let html = `<table style="width:100%;border-collapse:collapse;background:#fff;color:#222;">
            <thead><tr><th>ID</th><th>Title</th><th>Description</th><th>Actions</th></tr></thead><tbody>`;
        data.recipes.forEach(recipe => {
            html += `<tr>
                <td>${recipe._id}</td>
                <td>${recipe.title}</td>
                <td>${recipe.description || ''}</td>
                <td>
                    <button class="view-recipe-btn" data-id="${recipe._id}">View</button>
                    <button class="edit-recipe-btn" data-id="${recipe._id}">Edit</button>
                    <button class="delete-recipe-btn" data-id="${recipe._id}">Delete</button>
                    <button class="view-recipe-logs-btn" data-id="${recipe._id}">View Usage Logs</button>
                </td>
            </tr>`;
        });
        html += '</tbody></table>';
        container.innerHTML = html;
        // Attach event listeners for actions
        container.querySelectorAll('.view-recipe-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                // Fetch recipe details and show in modal
                fetch(`/api/recipes/${this.dataset.id}`, {
                    headers: { 'Authorization': 'Bearer ' + (localStorage.getItem('authToken') || '') }
                })
                .then(res => res.json())
                .then(recipe => {
                    const html = `
                        <h2>Recipe Details</h2>
                        <p><strong>Title:</strong> ${recipe.title}</p>
                        <p><strong>Description:</strong> ${recipe.description || ''}</p>
                    `;
                    window.openAdminModal(html);
                });
            });
        });
        container.querySelectorAll('.edit-recipe-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                // Fetch recipe details and show edit form in modal
                fetch(`/api/recipes/${this.dataset.id}`, {
                    headers: { 'Authorization': 'Bearer ' + (localStorage.getItem('authToken') || '') }
                })
                .then(res => res.json())
                .then(recipe => {
                    const html = `
                        <h2>Edit Recipe</h2>
                        <form id="editRecipeFormModal">
                            <input type="hidden" name="recipeId" value="${recipe._id}">
                            <label>Title: <input type="text" name="title" value="${recipe.title}" required></label><br>
                            <label>Description: <textarea name="description">${recipe.description || ''}</textarea></label><br>
                            <button type="submit">Save</button>
                        </form>
                        <div id="editRecipeFeedback" style="color: red; margin-top: 8px;"></div>
                    `;
                    window.openAdminModal(html);
                    document.getElementById('editRecipeFormModal').onsubmit = function(e) {
                        e.preventDefault();
                        const form = e.target;
                        const updated = {
                            title: form.title.value,
                            description: form.description.value
                        };
                        fetch(`/api/recipes/${recipe._id}`, {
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
                                document.getElementById('editRecipeFeedback').style.color = 'green';
                                document.getElementById('editRecipeFeedback').textContent = 'Recipe updated successfully!';
                                setTimeout(() => {
                                    window.closeAdminModal && window.closeAdminModal();
                                    window.initRecipeManagement(container); // Refresh list
                                }, 1000);
                            } else {
                                document.getElementById('editRecipeFeedback').style.color = 'red';
                                document.getElementById('editRecipeFeedback').textContent = data.message || 'Failed to update recipe.';
                            }
                        })
                        .catch(() => {
                            document.getElementById('editRecipeFeedback').style.color = 'red';
                            document.getElementById('editRecipeFeedback').textContent = 'Error updating recipe.';
                        });
                    };
                });
            });
        });
        container.querySelectorAll('.delete-recipe-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                if (confirm('Are you sure you want to delete this recipe?')) {
                    deleteRecipe(this.dataset.id, container);
                }
            });
        });
        container.querySelectorAll('.view-recipe-logs-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                fetch(`/api/admin/logs/recipe/${this.dataset.id}`)
                    .then(res => res.json())
                    .then(logs => {
                        let html = `<h2>Recipe Usage Logs</h2><pre>${JSON.stringify(logs, null, 2)}</pre>`;
                        window.openAdminModal(html);
                    });
            });
        });
    })
    .catch(() => {
        container.innerHTML = '<div style="color:red;">Failed to load recipes.</div>';
    });
};

function deleteRecipe(recipeId, container) {
    fetch('/api/recipes/' + recipeId, {
        method: 'DELETE',
        headers: { 'Authorization': 'Bearer ' + (localStorage.getItem('authToken') || '') }
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            window.initRecipeManagement(container);
        } else {
            alert('Failed to delete recipe.');
        }
    })
    .catch(() => alert('Failed to delete recipe.'));
}
