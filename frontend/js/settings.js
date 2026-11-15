document.addEventListener('DOMContentLoaded', () => {
    const musicEnabled = localStorage.getItem('musicEnabled') !== 'false';
    document.getElementById('musicToggle').checked = musicEnabled;
});

window.toggleBackgroundMusic = function() {
    const isChecked = document.getElementById('musicToggle').checked;
    localStorage.setItem('musicEnabled', isChecked);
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
    const currentUser = localStorage.getItem('currentUser') || 'ABC';

    try {
        const response = await fetch(`http://localhost:8080/api/profile/clear-data/${currentUser}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            // 1. Reset local cache stats to 0
            const clearedData = {
                username: currentUser,
                totalScore: 0,
                highScore: 0,
                coins: 0,
                vaultsDecoded: 0,
                itemsSalvaged: 0
            };

            // Saves it back to localStorage so other pages (like Profile) read 0 all the time
            localStorage.setItem('userData', JSON.stringify(clearedData));

            showToast('Game stats successfully reset!');
        } else {
            showToast('Failed to reset stats on server.');
        }
    } catch (err) {
        // Fallback local reset
        localStorage.setItem('userData', JSON.stringify({
            totalScore: 0, highScore: 0, coins: 0, vaultsDecoded: 0, itemsSalvaged: 0
        }));
        showToast('Local game stats reset!');
    }
};

function showToast(message) {
    const toast = document.getElementById('toastNotification');
    if (!toast) return;
    toast.innerText = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}