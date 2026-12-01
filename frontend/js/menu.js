/* Menu navigation, cookie session handling, and dynamic effects; implemented with AI assistance */
// 1. Load Authenticated User Session & Stats
window.addEventListener('DOMContentLoaded', () => {
    const username = CookieHelper.getCurrentUser();
    if (!username) {
        window.location.href = 'index.html';
        return;
    }

    document.getElementById('displayUsername').innerText = username;

    const userData = CookieHelper.getUserData() || {};

    // Populate HUD
    document.getElementById('displayCoins').innerText = userData.coins ?? 0;
    document.getElementById('displayHighScore').innerText = userData.highScore ?? 0;

    generateBubbles();
});

// 2. Dynamic Rising Bubble Generator
function generateBubbles() {
    const container = document.getElementById('bubblesContainer');
    const bubbleCount = 22;

    for (let i = 0; i < bubbleCount; i++) {
        const bubble = document.createElement('div');
        bubble.classList.add('bubble');

        const size = Math.random() * 22 + 8;
        bubble.style.width = `${size}px`;
        bubble.style.height = `${size}px`;
        bubble.style.left = `${Math.random() * 100}%`;
        bubble.style.animationDuration = `${Math.random() * 6 + 5}s`;
        bubble.style.animationDelay = `${Math.random() * 5}s`;

        container.appendChild(bubble);
    }
}

// 3. Separate Screen Navigation
function navigateTo(page) {
    window.location.href = page;
}

async function logoutUser() {
    try {
        await fetch('http://localhost:8080/api/auth/logout', {
            method: 'POST',
            credentials: 'include'
        });
    } catch (err) {
        console.warn('Backend logout unreachable, clearing client cookies directly.');
    }

    CookieHelper.clearSession();
    window.location.href = 'index.html';
}