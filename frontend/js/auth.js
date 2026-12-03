// Initial structure generated with AI; debugging, adjustments, and integration completed with my assistance.

const API_BASE_URL = 'http://localhost:8080/api/auth';

// Bubbles & active session check on load
window.addEventListener('DOMContentLoaded', () => {
    // If user already has an active session cookie it will go the menu page
    if (CookieHelper.getCurrentUser()) {
        window.location.href = 'menu.html';
        return;
    }

    const container = document.getElementById('bubblesContainer');
    for (let i = 0; i < 18; i++) {
        const bubble = document.createElement('div');
        bubble.classList.add('bubble');
        const size = Math.random() * 20 + 8;
        bubble.style.width = `${size}px`;
        bubble.style.height = `${size}px`;
        bubble.style.left = `${Math.random() * 100}%`;
        bubble.style.animationDuration = `${Math.random() * 6 + 5}s`;
        bubble.style.animationDelay = `${Math.random() * 5}s`;
        container.appendChild(bubble);
    }
});

function togglePasswordVisibility(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;

    const eyeOpen = btn.querySelector('.eye-open');
    const eyeClosed = btn.querySelector('.eye-closed');
    const isPassword = input.type === 'password';

    input.type = isPassword ? 'text' : 'password';
    if (eyeOpen) eyeOpen.style.display = isPassword ? 'none' : 'block';
    if (eyeClosed) eyeClosed.style.display = isPassword ? 'block' : 'none';
    btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
}

function switchTab(tab) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const loginBtn = document.getElementById('loginTabBtn');
    const registerBtn = document.getElementById('registerTabBtn');
    const messageArea = document.getElementById('messageArea');
    messageArea.innerText = '';
    messageArea.className = '';

    if (tab === 'login') {
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        loginBtn.classList.add('active');
        registerBtn.classList.remove('active');
    } else {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        registerBtn.classList.add('active');
        loginBtn.classList.remove('active');
    }
}

async function handleLogin(event) {
    event.preventDefault();
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    const messageArea = document.getElementById('messageArea');

    try {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ username, password })
        });

        if (response.ok) {
            const userObj = await response.json();
            messageArea.className = 'success-msg';
            messageArea.innerText = 'Login successful! Diving in...';

            CookieHelper.setUserSession(userObj);

            setTimeout(() => {
                window.location.href = 'menu.html';
            }, 800);
        } else {
            const errorText = await response.text();
            messageArea.className = 'error-msg';
            messageArea.innerText = errorText;
        }
    } catch (error) {
        messageArea.className = 'error-msg';
        messageArea.innerText = 'Server connection error. Is the backend running?';
    }
}

async function handleRegister(event) {
    event.preventDefault();
    const username = document.getElementById('regUsername').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    const messageArea = document.getElementById('messageArea');

    if (password !== confirmPassword) {
        messageArea.className = 'error-msg';
        messageArea.innerText = 'Passwords do not match!';
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ username, password })
        });

        const data = await response.text();
        if (response.ok) {
            // Clear registration cookie so user explicitly logs in on the login tab
            CookieHelper.clearSession();
            messageArea.className = 'success-msg';
            messageArea.innerText = 'Registration successful! Please login.';
            setTimeout(() => { switchTab('login'); }, 1500);
        } else {
            messageArea.className = 'error-msg';
            messageArea.innerText = data;
        }
    } catch (error) {
        messageArea.className = 'error-msg';
        messageArea.innerText = 'Server connection error';
    }
}