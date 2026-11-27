let userId = null;
let currentAuthMode = 'login'; // 'login' or 'register'

// Bind number inputs to the pure CSS engine
const racksInput = document.getElementById('racksInput');
const shelvesInput = document.getElementById('shelvesInput');

racksInput.addEventListener('input', function() {
    let val = parseInt(this.value);
    if (val > 6) {
        alert("Error: The maximum number of cupboards is 6. Please enter a value between 1 and 6.");
        this.value = 6;
        val = 6;
    }
    if(val >= 1 && val <= 6) {
        let el = document.getElementById('racks-' + val);
        if(el) { 
            el.checked = true; 
        }
    }
});

shelvesInput.addEventListener('input', function() {
    let val = parseInt(this.value);
    if (val > 6) {
        alert("Error: The maximum number of shelves is 6. Please enter a value between 1 and 6.");
        this.value = 6;
        val = 6;
    }
    if(val >= 1 && val <= 6) {
        let el = document.getElementById('shelves-' + val);
        if(el) { 
            el.checked = true; 
        }
    }
});

// Enforce 10-digit numeric limit on mobile number inputs
function enforceTenDigitPhone(inputEl) {
    if (!inputEl) return;
    inputEl.addEventListener('input', function() {
        this.value = this.value.replace(/\D/g, '').slice(0, 10);
    });
}

['mobileNumber', 'auth-phone', 'prof-phone'].forEach(id => {
    enforceTenDigitPhone(document.getElementById(id));
});

// Save state to JSON file via our backend
function saveState(isUpdate = false) {
    if (!userId) return Promise.resolve(null); // Don't save if not logged in
    
    const state = {};
    
    // Only save specific user requested fields to database
    const fieldsToSave = [
        'customerName',
        'mobileNumber',
        'emailAddress',
        'racksInput',
        'shelvesInput',
        'auth-password'
    ];
    
    fieldsToSave.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            state[id] = el.value;
        }
    });

    // Also include any dynamically added custom fields
    document.querySelectorAll('.custom-field').forEach(el => {
        if (el.id && el.value) {
            state[el.id] = el.value;
        }
    });

    const method = isUpdate ? 'PUT' : 'POST';

    return fetch('http://localhost:3001/api/state', {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userId, state: state })
    })
    .then(res => res.json())
    .catch(err => {
        console.error('Failed to save state:', err);
        return null;
    });
}

// Restore state from JSON file
function loadState() {
    fetch('http://localhost:3001/api/state?userId=' + encodeURIComponent(userId))
        .then(res => res.json())
        .then(state => {
            if (!state || Object.keys(state).length === 0) {
                console.log("New user started.");
                return; // New user
            }
            
            const standardFields = ['customerName', 'mobileNumber', 'emailAddress', 'racksInput', 'shelvesInput', 'auth-password'];
            
            for (let id in state) {
                let el = document.getElementById(id);
                if (el) {
                    if (el.type === 'radio' || el.type === 'checkbox') {
                        el.checked = state[id];
                    } else if (el.type === 'number' || el.type === 'text' || el.type === 'email' || el.type === 'tel' || el.type === 'password') {
                        el.value = state[id];
                    }
                } else if (!standardFields.includes(id) && id !== '_deleted') {
                    // It's a custom field!
                    let container = document.getElementById('custom-fields-container');
                    if (!container) {
                        container = document.createElement('div');
                        container.id = 'custom-fields-container';
                        const section1 = document.querySelector('.form-section');
                        if (section1) section1.appendChild(container);
                    }
                    if (!document.getElementById(id)) {
                        const group = document.createElement('div');
                        group.className = 'field-group';
                        group.innerHTML = `
                            <label for="${id}" class="field-label">${id} (Custom)</label>
                            <input type="text" id="${id}" class="field-input custom-field" value="${state[id]}">
                        `;
                        container.appendChild(group);
                    }
                }
            }
        })
        .catch(err => console.error('Failed to load state:', err));
}

// ==================== ADMIN PANEL LOGIC ====================
window.loadAdminTable = function() {
    fetch('http://localhost:3001/api/all-states')
        .then(res => res.json())
        .then(data => {
            const users = Object.values(data);
            
            // Standard fields to show first
            const standardFields = ['id', 'userId', 'customerName', 'emailAddress', 'mobileNumber', 'racksInput', 'shelvesInput', 'updateCount'];
            
            // Find all unique fields
            const allFieldsSet = new Set(standardFields);
            users.forEach(u => {
                Object.keys(u).forEach(k => {
                    if (k !== 'userId' && k !== 'id' && k !== '_deleted') {
                        allFieldsSet.add(k);
                    }
                });
            });
            const allFields = Array.from(allFieldsSet);
            
            // Generate Header
            const thead = document.getElementById('db-table-header');
            if(thead) {
                thead.innerHTML = allFields.map(f => `<th>${f === 'id' ? 'ID' : (f === 'updateCount' ? 'UPDATES' : f.toUpperCase())}</th>`).join('') + 
                                  `<th style="width: 220px; text-align: right;">Actions</th>`;
            }
                              
            // Generate Rows
            const tbody = document.getElementById('db-table-body');
            if(tbody) {
                tbody.innerHTML = '';
                
                users.forEach(user => {
                    const tr = document.createElement('tr');
                    tr.dataset.uid = user.userId;
                    
                    let html = '';
                    allFields.forEach(f => {
                        if (f === 'id') {
                            html += `<td>
                                <input type="text" class="row-input" data-field="id" value="${user[f] || ''}" style="font-weight: 700; color: var(--accent-hover); width: 45px; text-align: center;">
                            </td>`;
                        } else if (f === 'updateCount') {
                            html += `<td style="font-weight: 700; text-align: center; color: var(--accent-hover);">${user[f] || 0}</td>`;
                        } else if (f === 'userId') {
                            html += `<td style="font-weight: 500;">${user[f] || ''}</td>`;
                        } else if (f === 'mobileNumber') {
                            html += `<td>
                                <input type="tel" class="row-input" data-field="${f}" value="${user[f] || ''}" maxlength="10" pattern="[0-9]{10}" inputmode="numeric" oninput="this.value = this.value.replace(/\\D/g, '').slice(0, 10)" placeholder="-">
                            </td>`;
                        } else {
                            html += `<td>
                                <input type="text" class="row-input" data-field="${f}" value="${user[f] || ''}" placeholder="-">
                            </td>`;
                        }
                    });
                    
                    html += `<td style="text-align: right;">
                        <div class="admin-actions" style="justify-content: flex-end;">
                            <button class="admin-btn admin-btn-update" onclick="updateRow('${user.userId}')">Update</button>
                            <button class="admin-btn admin-btn-alter" onclick="alterRow('${user.userId}')">Alter</button>
                            <button class="admin-btn admin-btn-delete" onclick="deleteRow('${user.userId}')">Delete</button>
                        </div>
                    </td>`;
                    
                    tr.innerHTML = html;
                    tbody.appendChild(tr);
                });
            }
        });
};

window.updateRow = function(uid) {
    const tr = document.querySelector(`tr[data-uid="${uid}"]`);
    if (!tr) return;
    
    const state = {};
    tr.querySelectorAll('.row-input').forEach(input => {
        if (input.value.trim() !== '') {
            state[input.dataset.field] = input.value;
        }
    });

    if (state.mobileNumber && !/^\d{10}$/.test(state.mobileNumber)) {
        alert("Error: Mobile number must be exactly 10 digits.");
        return;
    }
    
    fetch('http://localhost:3001/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: uid, state: state })
    })
    .then(res => res.json())
    .then(data => {
        const custId = data.id || state.id || (tr.querySelector('[data-field="id"]') ? tr.querySelector('[data-field="id"]').value : '') || uid;
        const custName = data.customerName || state.customerName || (tr.querySelector('[data-field="customerName"]') ? tr.querySelector('[data-field="customerName"]').value : '') || 'Customer';
        const count = data.updateCount || 1;
        const timesText = count === 1 ? '1 time' : `${count} times`;

        alert(`✅ Thank you, ${custName}!\n\nCustomer ID: #${custId}\nStatus: Record updated successfully.\nTotal Updates: ${timesText}`);
        loadAdminTable();
    })
    .catch(err => {
        console.error('Update failed:', err);
        alert('Error updating row.');
    });
};

window.alterRow = function(uid) {
    const fieldName = prompt("Enter the name of the new field you want to add:");
    if (!fieldName) return;
    
    const fieldValue = prompt(`Enter the value for ${fieldName}:`);
    if (fieldValue === null) return;
    
    // Fetch the complete existing state for the user
    fetch('http://localhost:3001/api/state?userId=' + encodeURIComponent(uid))
        .then(res => res.json())
        .then(serverState => {
            const state = { ...serverState };
            
            // Also grab any modified inputs from the UI just in case
            const tr = document.querySelector(`tr[data-uid="${uid}"]`);
            if (tr) {
                tr.querySelectorAll('.row-input').forEach(input => {
                    if (input.value.trim() !== '') {
                        state[input.dataset.field] = input.value;
                    }
                });
            }
            
            // Add the new field
            state[fieldName] = fieldValue;
            
            // Use POST so the complete data is saved ONLY to the local database
            fetch('http://localhost:3001/api/state', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: uid, state: state })
            })
            .then(res => res.json())
            .then(data => {
                const custId = data.id || state.id || uid;
                const custName = data.customerName || state.customerName || 'Customer';
                const count = data.updateCount || 1;
                const timesText = count === 1 ? '1 time' : `${count} times`;
                alert(`✅ Thank you, ${custName}!\n\nCustomer ID: #${custId}\nStatus: Record updated successfully.\nTotal Updates: ${timesText}`);
                loadAdminTable();
            });
        })
        .catch(err => {
            console.error('Failed to alter row:', err);
            alert('Error altering row.');
        });
};

window.deleteRow = function(uid) {
    if (confirm('Warning: Are you sure you want to delete this configuration? This cannot be undone.')) {
        fetch('http://localhost:3001/api/state?userId=' + encodeURIComponent(uid), {
            method: 'DELETE'
        }).then(res => {
            if (res.ok) {
                alert('Configuration deleted successfully.');
                loadAdminTable();
            } else {
                alert('Failed to delete configuration.');
            }
        });
    }
};

const btnAdminRefresh = document.getElementById('btn-admin-refresh');
if(btnAdminRefresh) {
    btnAdminRefresh.addEventListener('click', loadAdminTable);
}

const btnAdminSave = document.getElementById('btn-admin-save');
if(btnAdminSave) {
    btnAdminSave.addEventListener('click', function() {
        if (!userId) {
            alert("Please login first to save a new record.");
            return;
        }
        const mobileEl = document.getElementById('mobileNumber');
        if (mobileEl && mobileEl.value.trim() !== '' && !/^\d{10}$/.test(mobileEl.value.trim())) {
            alert("Error: Mobile number must be exactly 10 digits.");
            return;
        }
        saveState(false).then(data => {
            if (data) {
                const custId = data.id || userId;
                const custName = data.customerName || (document.getElementById('customerName') ? document.getElementById('customerName').value : '') || 'Customer';
                const count = data.updateCount || 1;
                const timesText = count === 1 ? '1 time' : `${count} times`;
                alert(`✅ Thank you, ${custName}!\n\nCustomer ID: #${custId}\nStatus: Record updated successfully.\nTotal Updates: ${timesText}`);
            } else {
                alert("New record saved to local DB!");
            }
            setTimeout(loadAdminTable, 300);
        });
    });
}
// ===========================================================

// Login Logic & Profile Modal Handling
window.addEventListener('DOMContentLoaded', () => {
    let currentUser = localStorage.getItem('library_last_user');
    
    if (currentUser) {
        userId = currentUser;
        loadState();
        updateProfileUI(true);
        const loginModal = document.getElementById('login-modal');
        if (loginModal) loginModal.style.display = 'none';
    } else {
        updateProfileUI(false);
        const loginModal = document.getElementById('login-modal');
        if (loginModal) loginModal.style.display = 'flex';
    }
});

function updateProfileUI(isLoggedIn) {
    const logoutBtn = document.querySelector('button[onclick="handleLogout()"]');
    const loginBtn = document.getElementById('btn-login-prof');
    if (logoutBtn && loginBtn) {
        if (isLoggedIn) {
            logoutBtn.style.display = 'block';
            loginBtn.style.display = 'none';
        } else {
            logoutBtn.style.display = 'none';
            loginBtn.style.display = 'block';
        }
    }
}

// Auth Tab Switcher
window.switchAuthTab = function(mode) {
    currentAuthMode = mode;
    const btnLogin = document.getElementById('tab-login');
    const btnRegister = document.getElementById('tab-register');
    const regFields = document.getElementById('register-fields');
    const submitBtn = document.getElementById('auth-submit-btn');
    
    if (mode === 'login') {
        btnLogin.style.borderBottomColor = '#b45309';
        btnLogin.style.color = '#b45309';
        btnRegister.style.borderBottomColor = 'transparent';
        btnRegister.style.color = '#63574b';
        regFields.style.display = 'none';
        submitBtn.textContent = 'Sign In';
        document.getElementById('auth-name').required = false;
    } else {
        btnRegister.style.borderBottomColor = '#b45309';
        btnRegister.style.color = '#b45309';
        btnLogin.style.borderBottomColor = 'transparent';
        btnLogin.style.color = '#63574b';
        regFields.style.display = 'flex';
        submitBtn.textContent = 'Create Account';
        document.getElementById('auth-name').required = true;
    }
};

window.handleAuthSubmit = function(e) {
    e.preventDefault();
    
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value; // In a real app, hash/verify this
    
    if (currentAuthMode === 'register') {
        const phone = document.getElementById('auth-phone').value.trim();
        if (phone !== '' && !/^\d{10}$/.test(phone)) {
            alert("Error: Mobile number must be exactly 10 digits.");
            return;
        }
    }

    userId = email; // Use email as unique identifier
    localStorage.setItem('library_last_user', userId);
    
    if (currentAuthMode === 'register') {
        const name = document.getElementById('auth-name').value;
        const phone = document.getElementById('auth-phone').value.trim();
        
        // Populate sidebar fields automatically
        const sidebarName = document.getElementById('customerName');
        const sidebarEmail = document.getElementById('emailAddress');
        const sidebarPhone = document.getElementById('mobileNumber');
        
        if (sidebarName) sidebarName.value = name;
        if (sidebarEmail) sidebarEmail.value = email;
        if (sidebarPhone) sidebarPhone.value = phone;
        
        saveState();
        alert('Account created and logged in!');
    } else {
        loadState();
        alert('Logged in successfully!');
    }
    
    document.getElementById('login-modal').style.display = 'none';
    updateProfileUI(true);
};

window.closeProfileModal = function() {
    document.getElementById('profile-modal').style.display = 'none';
};

window.saveProfileDetails = function() {
    const profName = document.getElementById('prof-name').value;
    const profEmail = document.getElementById('prof-email').value;
    const profPhone = document.getElementById('prof-phone').value.trim();
    
    if (profPhone !== '' && !/^\d{10}$/.test(profPhone)) {
        alert("Error: Mobile number must be exactly 10 digits.");
        return;
    }
    
    const sidebarName = document.getElementById('customerName');
    const sidebarEmail = document.getElementById('emailAddress');
    const sidebarPhone = document.getElementById('mobileNumber');
    
    if (sidebarName) sidebarName.value = profName;
    if (sidebarEmail) sidebarEmail.value = profEmail;
    if (sidebarPhone) sidebarPhone.value = profPhone;
    
    // If email changed, we should ideally migrate the user ID, but for simplicity:
    if (profEmail && profEmail !== userId) {
        userId = profEmail;
        localStorage.setItem('library_last_user', userId);
    }
    
    if (userId) {
        saveState(true).then(data => {
            closeProfileModal();
            if (data) {
                const custId = data.id || userId;
                const custName = data.customerName || profName || 'Customer';
                const count = data.updateCount || 1;
                const timesText = count === 1 ? '1 time' : `${count} times`;
                alert(`✅ Thank you, ${custName}!\n\nCustomer ID: #${custId}\nStatus: Record updated successfully.\nTotal Updates: ${timesText}`);
            } else {
                alert('Profile updated successfully!');
            }
            loadAdminTable();
        });
    } else {
        closeProfileModal();
        alert('Profile updated successfully!');
    }
};

window.handleLogout = function() {
    localStorage.removeItem('library_last_user');
    userId = null;
    
    // Clear fields
    ['customerName', 'emailAddress', 'mobileNumber', 'prof-name', 'prof-email', 'prof-phone'].forEach(id => {
        let el = document.getElementById(id);
        if(el) el.value = '';
    });
    
    updateProfileUI(false);
    closeProfileModal();
    
    // Show login modal again
    document.getElementById('auth-form').reset();
    document.getElementById('login-modal').style.display = 'flex';
};

window.handleLogin = function() {
    closeProfileModal();
    document.getElementById('auth-form').reset();
    document.getElementById('login-modal').style.display = 'flex';
};

// Hook the profile button click to load current sidebar values into modal
window.openProfilePage = function() {
    const sidebarName = document.getElementById('customerName');
    const sidebarEmail = document.getElementById('emailAddress');
    const sidebarPhone = document.getElementById('mobileNumber');
    
    if (sidebarName) document.getElementById('prof-name').value = sidebarName.value;
    if (sidebarEmail) document.getElementById('prof-email').value = sidebarEmail.value;
    if (sidebarPhone) document.getElementById('prof-phone').value = sidebarPhone.value;
    
    document.getElementById('profile-modal').style.display = 'flex';
};

// Load admin table on start
document.addEventListener('DOMContentLoaded', loadAdminTable);
