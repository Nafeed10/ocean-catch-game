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

window.submitNewUsername = async function() {
    const newUsername = document.getElementById('newUsernameInput').value.trim();
    const oldUsername = CookieHelper.getCurrentUser();

    if (!oldUsername) {
        window.location.href = 'index.html';
        return;
    }

    if (!newUsername) {
        showToast('Please enter a valid username.');
        return;
    }

    try {
        const response = await fetch('http://localhost:8080/api/profile/update-username', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ oldUsername, newUsername })
        });

        if (response.ok) {
            const cachedData = CookieHelper.getUserData() || {};
            cachedData.username = newUsername;
            CookieHelper.setUserSession(cachedData);

            document.getElementById('displayUsername').innerText = `USERNAME - ${newUsername}`;
            document.getElementById('newUsernameInput').value = '';
            showToast('Username updated successfully!');
            closeModal('usernameModal');
        } else {
            showToast('Username already taken or server error.');
        }
    } catch (err) {
        const cachedData = CookieHelper.getUserData() || {};
        cachedData.username = newUsername;
        CookieHelper.setUserSession(cachedData);

        document.getElementById('displayUsername').innerText = `USERNAME - ${newUsername}`;
        showToast('Username updated locally!');
        closeModal('usernameModal');
    }
};

window.submitNewPassword = async function() {
    const newPassword = document.getElementById('newPasswordInput').value;
    const confirmPassword = document.getElementById('confirmPasswordInput').value;
    const username = CookieHelper.getCurrentUser();

    if (!username) {
        window.location.href = 'index.html';
        return;
    }

    if (!newPassword || newPassword !== confirmPassword) {
        showToast('Passwords do not match or are empty.');
        return;
    }

    try {
        const response = await fetch('http://localhost:8080/api/profile/update-password', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ username, newPassword })
        });

        if (response.ok) {
            showToast('Password changed successfully!');
            closeModal('passwordModal');
            document.getElementById('newPasswordInput').value = '';
            document.getElementById('confirmPasswordInput').value = '';
        } else {
            showToast('Failed to update password.');
        }
    } catch (err) {
        showToast('Server connection error while updating password.');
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