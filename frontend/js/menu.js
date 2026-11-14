/* Menu navigation, session storage handling, and dynamic effects; implemented with AI assistance */
// 1. Load Authenticated User Session & Stats
window.addEventListener('DOMContentLoaded', () => {
    const username = localStorage.getItem('currentUser');
    if (!username) {
        window.location.href = 'index.html';
        return;
    }

    document.getElementById('displayUsername').innerText = username;

    const userData = JSON.parse(localStorage.getItem('userData') || '{}');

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

function logoutUser() {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('userData');
    window.location.href = 'index.html';
}