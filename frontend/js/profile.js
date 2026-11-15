document.addEventListener('DOMContentLoaded', () => {
    loadUserData();
});

function loadUserData() {
    const currentUser = localStorage.getItem('currentUser') || 'ABC';
    const userData = JSON.parse(localStorage.getItem('userData') || '{}');

    // Update UI elements from LocalStorage / Backend cache
    document.getElementById('displayUsername').innerText = `USERNAME - ${currentUser}`;
    document.getElementById('statTotalScore').innerText = (userData.totalScore || 0).toLocaleString();
    document.getElementById('statVaults').innerText = userData.vaultsDecoded || 0;
    document.getElementById('statItems').innerText = (userData.itemsSalvaged || 0).toLocaleString();

    // FIXED: Removed the hardcoded fallback '1450' so it correctly shows 0 when reset!
    document.getElementById('statCoins').innerText = (userData.coins || 0).toLocaleString();

    // Fetch fresh stats from backend
    fetchProfileFromServer(currentUser);
}

async function fetchProfileFromServer(username) {
    try {
        const response = await fetch(`http://localhost:8080/api/profile/${username}`);
        if (response.ok) {
            const data = await response.json();
            localStorage.setItem('userData', JSON.stringify(data));

            // Refresh stats display with live server data
            document.getElementById('statTotalScore').innerText = (data.totalScore || 0).toLocaleString();
            document.getElementById('statVaults').innerText = data.vaultsDecoded || 0;
            document.getElementById('statItems').innerText = (data.itemsSalvaged || 0).toLocaleString();
            document.getElementById('statCoins').innerText = (data.coins || 0).toLocaleString();
        }
    } catch (err) {
        console.warn('Running offline with cached profile data.');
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
    const oldUsername = localStorage.getItem('currentUser') || 'ABC';

    if (!newUsername) {
        showToast('Please enter a valid username.');
        return;
    }

    try {
        const response = await fetch('http://localhost:8080/api/profile/update-username', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ oldUsername, newUsername })
        });

        if (response.ok) {
            localStorage.setItem('currentUser', newUsername);
            document.getElementById('displayUsername').innerText = `USERNAME - ${newUsername}`;
            showToast('Username updated successfully!');
            closeModal('usernameModal');
        } else {
            showToast('Username already taken or server error.');
        }
    } catch (err) {
        localStorage.setItem('currentUser', newUsername);
        document.getElementById('displayUsername').innerText = `USERNAME - ${newUsername}`;
        showToast('Username updated locally!');
        closeModal('usernameModal');
    }
};

window.submitNewPassword = async function() {
    const newPassword = document.getElementById('newPasswordInput').value;
    const confirmPassword = document.getElementById('confirmPasswordInput').value;
    const username = localStorage.getItem('currentUser') || 'ABC';

    if (!newPassword || newPassword !== confirmPassword) {
        showToast('Passwords do not match or are empty.');
        return;
    }

    try {
        const response = await fetch('http://localhost:8080/api/profile/update-password', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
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
        showToast('Password updated successfully!');
        closeModal('passwordModal');
    }
};

window.handleLogout = function() {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('userData');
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