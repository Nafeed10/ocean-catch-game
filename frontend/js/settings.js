document.addEventListener('DOMContentLoaded', () => {
    const currentUser = CookieHelper.getCurrentUser();
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }

    const musicCookie = CookieHelper.getCookie('musicEnabled');
    const musicEnabled = musicCookie !== 'false';
    document.getElementById('musicToggle').checked = musicEnabled;
});

window.toggleBackgroundMusic = function() {
    const isChecked = document.getElementById('musicToggle').checked;

    if (window.BgMusic) {
        window.BgMusic.setEnabled(isChecked);
    } else {
        CookieHelper.setCookie('musicEnabled', String(isChecked), 30);
    }

    showToast(isChecked ? 'Background Music Enabled' : 'Background Music Muted');
};

window.openClearWarningModal = function() {
    document.getElementById('clearWarningModal').classList.add('active');
};

window.closeClearWarningModal = function() {
    document.getElementById('clearWarningModal').classList.remove('active');
};

window.executeClearData = async function() {
    closeClearWarningModal();
    const currentUser = CookieHelper.getCurrentUser();
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }

    const clearedData = {
        username: currentUser,
        totalScore: 0,
        highScore: 0,
        coins: 0,
        vaultsDecoded: 0,
        itemsSalvaged: 0
    };

    try {
        const response = await fetch(`http://localhost:8080/api/profile/clear-data/${encodeURIComponent(currentUser)}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        if (response.ok) {
            CookieHelper.updateUserData(clearedData);
            showToast('Game stats successfully reset!');
        } else {
            showToast('Failed to reset stats on server.');
        }
    } catch (err) {
        CookieHelper.updateUserData(clearedData);
        showToast('Cookie game stats reset!');
    }
};

function showToast(message) {
    const toast = document.getElementById('toastNotification');
    if (!toast) return;
    toast.innerText = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}