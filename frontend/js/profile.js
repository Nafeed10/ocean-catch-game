document.addEventListener('DOMContentLoaded', () => {
    loadUserData();
});

function loadUserData() {
    const currentUser = CookieHelper.getCurrentUser();
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }

    const userData = CookieHelper.getUserData() || {};

    // Update UI elements from Cookie cache
    document.getElementById('displayUsername').innerText = `USERNAME - ${currentUser}`;
    document.getElementById('statTotalScore').innerText = (userData.totalScore || 0).toLocaleString();
    document.getElementById('statVaults').innerText = userData.vaultsDecoded || 0;
    document.getElementById('statItems').innerText = (userData.itemsSalvaged || 0).toLocaleString();
    document.getElementById('statCoins').innerText = (userData.coins || 0).toLocaleString();

    // Fetch fresh stats from backend
    fetchProfileFromServer(currentUser);
}

async function fetchProfileFromServer(username) {
    try {
        const response = await fetch(`http://localhost:8080/api/profile/${encodeURIComponent(username)}`, {
            credentials: 'include'
        });
        if (response.ok) {
            const data = await response.json();
            CookieHelper.updateUserData(data);

            // Refresh stats display with live server data
            document.getElementById('statTotalScore').innerText = (data.totalScore || 0).toLocaleString();
            document.getElementById('statVaults').innerText = data.vaultsDecoded || 0;
            document.getElementById('statItems').innerText = (data.itemsSalvaged || 0).toLocaleString();
            document.getElementById('statCoins').innerText = (data.coins || 0).toLocaleString();
        }
    } catch (err) {
        console.warn('Running offline with cached cookie profile data.');
    }
}

// Modal Handlers
window.openModal = function(modalId) {
    document.getElementById(modalId).classList.add('active');
};

window.closeModal = function(modalId) {
    document.getElementById(modalId).classList.remove('active');
};

window.togglePasswordVisibility = function(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;

    const eyeOpen = btn.querySelector('.eye-open');
    const eyeClosed = btn.querySelector('.eye-closed');
    const isPassword = input.type === 'password';

    input.type = isPassword ? 'text' : 'password';
    if (eyeOpen) eyeOpen.style.display = isPassword ? 'none' : 'block';
    if (eyeClosed) eyeClosed.style.display = isPassword ? 'block' : 'none';
    btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
};

window.submitNewUsername = async function () {
    const input = document.getElementById('newUsernameInput');
    const newUsername = input ? input.value.trim() : '';
    const currentUser = window.CookieHelper ? window.CookieHelper.getCurrentUser() : '';

    if (!newUsername || (currentUser && newUsername.toLowerCase() === currentUser.toLowerCase())) {
        showToast('Please type a new username');
        return;
    }

    try {
        const response = await fetch('http://localhost:8080/api/profile/update-username', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                oldUsername: currentUser,
                newUsername
            })
        });

        const data = await response.json().catch(() => ({}));
        if (response.ok) {
            if (window.CookieHelper && data.username) {
                window.CookieHelper.setCurrentUser(data.username);
            }
            const displayEl = document.getElementById('displayUsername');
            if (displayEl) displayEl.innerText = `USERNAME - ${newUsername}`;
            showToast(data.message || 'Username updated successfully');
            closeModal('usernameModal');
        } else {
            showToast(data.message || 'Username is taken');
        }
    } catch (err) {
        console.error('Error updating username:', err);
        showToast('Could not connect to backend server.');
    }
};

window.submitNewPassword = async function () {
    const newPassEl = document.getElementById('newPasswordInput');
    const confirmPassEl = document.getElementById('confirmPasswordInput');
    const newPassword = newPassEl ? newPassEl.value : '';
    const confirmPassword = confirmPassEl ? confirmPassEl.value : '';
    const currentUser = window.CookieHelper ? window.CookieHelper.getCurrentUser() : '';

    if (!newPassword.trim()) {
        showToast('Please type a new password');
        return;
    }

    if (newPassword !== confirmPassword) {
        showToast('Passwords do not match');
        return;
    }

    try {
        const response = await fetch('http://localhost:8080/api/profile/update-password', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                username: currentUser,
                newPassword
            })
        });

        const data = await response.json().catch(() => ({}));
        if (response.ok) {
            if (newPassEl) newPassEl.value = '';
            if (confirmPassEl) confirmPassEl.value = '';
            showToast(data.message || 'Password updated successfully');
            closeModal('passwordModal');
        } else {
            showToast(data.message || 'Please type a new password');
        }
    } catch (err) {
        console.error('Error updating password:', err);
        showToast('Could not connect to backend server.');
    }
};

window.handleLogout = async function() {
    try {
        await fetch('http://localhost:8080/api/auth/logout', {
            method: 'POST',
            credentials: 'include'
        });
    } catch (err) {
        console.warn('Backend logout unreachable, clearing client cookies directly.');
    }

    CookieHelper.clearSession();
    showToast('Logged out successfully');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
};

function showToast(message) {
    const toast = document.getElementById('toastNotification');
    if (!toast) return;
    toast.innerText = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}