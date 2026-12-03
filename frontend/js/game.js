import { fetchVaultPuzzle, createOfflineVaultPuzzle } from './fishApiService.js';
import { fetchMarineConditions } from './marineApiService.js';

let gameState = {
    username: '',
    coins: 1500,
    health: 100,
    score: 0,
    itemsCaught: 0,
    vaultsDecoded: 0,
    toxicsHit: 0,
    isPaused: false,
    isGameOver: false,
    isVaultActive: false,
    hasShield: false,
    subX: window.innerWidth / 2,
    speedMultiplier: 1,
    vaultTimeBonus: 0,
    vaultTimeRemaining: 10,
    vaultTimerInterval: null,
    correctVaultAnswer: null,
    seaScoreMultiplier: 1.0,
    seaFallFactor: 1.0,
    lastSeaCondition: ''
};

let activeItems = [];
let lastSpawnTime = 0;
let marinePollInterval = null;
let vaultSessionId = 0;

// Web Audio API Sound Synthesizer
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type) {
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;

    if (type === 'coin') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880, now + 0.08);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
    } else if (type === 'gem') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(783.99, now);
        osc.frequency.setValueAtTime(1046.50, now + 0.1);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
    } else if (type === 'toxic') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(60, now + 0.3);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
    } else if (type === 'vault') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(330, now);
        osc.frequency.setValueAtTime(440, now + 0.1);
        osc.frequency.setValueAtTime(660, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
    } else if (type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        osc.frequency.setValueAtTime(783.99, now + 0.2);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
    }
}

function showToast(message) {
    const toast = document.getElementById('toastNotification');
    if (!toast) return;
    toast.innerText = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 2500);
}

async function initMarineWeather(isLiveRefresh = false) {
    const seaBadge = document.getElementById('hudSeaState');
    const marine = await fetchMarineConditions();

    gameState.seaScoreMultiplier = marine.scoreMultiplier;
    gameState.seaFallFactor = marine.fallSpeedFactor;

    // Immediately adjust falling speeds of items currently on screen
    for (const item of activeItems) {
        item.speed = item.baseSpeed * gameState.seaFallFactor;
    }

    if (seaBadge) {
        seaBadge.innerText = `🌊 ${marine.zoneName}: ${marine.condition} (${marine.waveHeight}m) • ${marine.scoreMultiplier}x`;
    }

    if (isLiveRefresh && gameState.lastSeaCondition && gameState.lastSeaCondition !== marine.condition) {
        showToast(`🌊 Entered ${marine.zoneName}: ${marine.condition} Seas (${marine.fallSpeedFactor}x Speed, ${marine.scoreMultiplier}x Pts)`);
    }
    gameState.lastSeaCondition = marine.condition;
}

window.addEventListener('DOMContentLoaded', () => {
    const storedUser = window.CookieHelper ? window.CookieHelper.getCurrentUser() : null;
    if (storedUser) {
        gameState.username = storedUser;
    }
    const userData = window.CookieHelper ? (window.CookieHelper.getUserData() || {}) : {};
    if (userData.coins !== undefined) gameState.coins = userData.coins;

    updateHUD();
    generateBubbles();
    initMarineWeather(false);

    // Fetch live marine conditions every 5 seconds while playing
    marinePollInterval = setInterval(() => {
        if (!gameState.isPaused && !gameState.isGameOver && !gameState.isVaultActive) {
            initMarineWeather(true);
        }
    }, 5000);

    initGameEngine();
});

function updateHUD() {
    const coinsEl = document.getElementById('hudCoins');
    const healthEl = document.getElementById('hudHealth');
    const scoreEl = document.getElementById('hudScore');
    const caughtEl = document.getElementById('itemsCaught');
    const shopCoinsEl = document.getElementById('shopCoins');

    if (coinsEl) coinsEl.innerText = gameState.coins;
    if (healthEl) healthEl.innerText = `${Math.max(0, Math.round(gameState.health))}%`;
    if (scoreEl) scoreEl.innerText = gameState.score;
    if (caughtEl) caughtEl.innerText = gameState.itemsCaught;
    if (shopCoinsEl) shopCoinsEl.innerText = gameState.coins;
}

function generateBubbles() {
    const container = document.getElementById('bubblesContainer');
    if (!container) return;
    for (let i = 0; i < 20; i++) {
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
}

let moveLeft = false;
let moveRight = false;

function initGameEngine() {
    const sub = document.getElementById('submarine');
    if (!sub) return;
    gameState.subX = window.innerWidth / 2;

    window.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a') moveLeft = true;
        if (e.key === 'ArrowRight' || e.key === 'd') moveRight = true;
        if (e.key === 'Escape') togglePause();
    });

    window.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a') moveLeft = false;
        if (e.key === 'ArrowRight' || e.key === 'd') moveRight = false;
    });

    function gameLoop(timestamp) {
        if (!gameState.isPaused && !gameState.isGameOver && !gameState.isVaultActive) {
            const step = 9 * gameState.speedMultiplier;
            if (moveLeft) gameState.subX -= step;
            if (moveRight) gameState.subX += step;

            const minX = 20;
            const maxX = window.innerWidth - 80;
            gameState.subX = Math.max(minX, Math.min(maxX, gameState.subX));
            sub.style.left = `${gameState.subX}px`;

            const currentSpawnDelay = Math.max(1000, 1800 - (gameState.itemsCaught * 25));

            if (timestamp - lastSpawnTime > currentSpawnDelay && activeItems.length < 2) {
                spawnGameItem();
                lastSpawnTime = timestamp;
            }

            updateFallingItems();
        }
        requestAnimationFrame(gameLoop);
    }
    requestAnimationFrame(gameLoop);
}

window.startMove = function(dir) {
    if (dir === 'left') moveLeft = true;
    if (dir === 'right') moveRight = true;
};
window.stopMove = function(dir) {
    if (dir === 'left') moveLeft = false;
    if (dir === 'right') moveRight = false;
};

function spawnGameItem() {
    const arena = document.getElementById('gameArena');
    if (!arena) return;
    const itemEl = document.createElement('div');
    itemEl.classList.add('game-item');

    const catalog = [
        { type: 'coin', icon: '🪙', tag: '+50 Coins', tagClass: 'tag-coin', weight: 4 },
        { type: 'gem', icon: '💎', tag: '+150 Coins', tagClass: 'tag-gem', weight: 2 },
        { type: 'toxic', icon: '🛢️', tag: 'TOXIC -15%', tagClass: 'tag-toxic', weight: 3 },
        { type: 'scrap', icon: '⚓', tag: 'DANGER -10%', tagClass: 'tag-toxic', weight: 2 },
        { type: 'vault', icon: '🔐', tag: 'DECODE VAULT', tagClass: 'tag-vault', weight: 1 }
    ];

    const totalWeight = catalog.reduce((sum, i) => sum + i.weight, 0);
    let randomVal = Math.random() * totalWeight;
    let selected = catalog[0];
    for (let cat of catalog) {
        if (randomVal < cat.weight) { selected = cat; break; }
        randomVal -= cat.weight;
    }

    itemEl.innerHTML = `
        <div class="item-icon">${selected.icon}</div>
        <div class="item-tag ${selected.tagClass}">${selected.tag}</div>
    `;

    const randomX = Math.random() * (window.innerWidth - 140) + 70;
    itemEl.style.left = `${randomX}px`;

    const startY = -70;
    itemEl.style.top = `${startY}px`;
    arena.appendChild(itemEl);

    const rawBaseSpeed = (Math.random() * 0.6 + 1.1) + Math.min(1.2, gameState.itemsCaught * 0.03);

    activeItems.push({
        element: itemEl,
        x: randomX,
        y: startY,
        baseSpeed: rawBaseSpeed,
        speed: rawBaseSpeed * gameState.seaFallFactor,
        type: selected.type
    });
}

function updateFallingItems() {
    const sub = document.getElementById('submarine');
    if (!sub) return;
    const subRect = sub.getBoundingClientRect();
    const floorLimit = window.innerHeight - 80;

    for (let i = activeItems.length - 1; i >= 0; i--) {
        let obj = activeItems[i];
        obj.y += obj.speed;
        obj.element.style.top = `${obj.y}px`;

        const itemRect = obj.element.getBoundingClientRect();

        if (
            itemRect.bottom >= subRect.top + 5 &&
            itemRect.top <= subRect.bottom - 5 &&
            itemRect.right >= subRect.left + 10 &&
            itemRect.left <= subRect.right - 10
        ) {
            handleItemCatch(obj.type);
            obj.element.remove();
            activeItems.splice(i, 1);
            continue;
        }

        if (itemRect.top >= floorLimit) {
            obj.element.remove();
            activeItems.splice(i, 1);
        }
    }
}

function handleItemCatch(type) {
    gameState.itemsCaught++;
    if (type === 'coin') {
        gameState.coins += 50;
        gameState.score += Math.round(100 * gameState.seaScoreMultiplier);
        playSound('coin');
    } else if (type === 'gem') {
        gameState.coins += 150;
        gameState.score += Math.round(300 * gameState.seaScoreMultiplier);
        playSound('gem');
    } else if (type === 'toxic') {
        gameState.toxicsHit++;
        if (!gameState.hasShield) {
            gameState.health -= 15;
            playSound('toxic');
            if (gameState.health <= 0) triggerGameOver();
        }
    } else if (type === 'scrap') {
        gameState.toxicsHit++;
        if (!gameState.hasShield) {
            gameState.health -= 10;
            playSound('toxic');
            if (gameState.health <= 0) triggerGameOver();
        }
    } else if (type === 'vault') {
        playSound('vault');
        triggerApiVaultModal();
    }
    updateHUD();
}

async function triggerApiVaultModal() {
    if (gameState.isVaultActive || gameState.isGameOver) return;

    gameState.isVaultActive = true;
    const currentSession = ++vaultSessionId;

    const modal = document.getElementById('vaultModal');
    const vaultImg = document.getElementById('vaultImage');
    const answerInput = document.getElementById('vaultAnswerInput');
    const questionPrompt = document.getElementById('vaultQuestionPrompt');
    const timerBar = document.getElementById('vaultTimerDisplay');

    if (gameState.vaultTimerInterval) {
        clearInterval(gameState.vaultTimerInterval);
        gameState.vaultTimerInterval = null;
    }

    gameState.correctVaultAnswer = null;

    if (vaultImg) {
        vaultImg.onload = null;
        vaultImg.onerror = null;
        vaultImg.src = '';
    }
    if (answerInput) answerInput.value = '';
    if (questionPrompt) questionPrompt.innerText = 'Fetching new puzzle...';
    if (timerBar) timerBar.innerText = 'Loading...';
    if (modal) modal.classList.add('active');

    const puzzle = await fetchVaultPuzzle();

    if (currentSession !== vaultSessionId || !gameState.isVaultActive || gameState.isGameOver) {
        return;
    }

    gameState.correctVaultAnswer = puzzle.correctAnswer;
    if (questionPrompt) questionPrompt.innerText = puzzle.prompt;

    if (vaultImg) {
        let timerStarted = false;

        const beginTimerOnce = () => {
            if (timerStarted || currentSession !== vaultSessionId || !gameState.isVaultActive) return;
            timerStarted = true;
            clearTimeout(imageTimeout);
            startVaultTimer(currentSession);
        };

        // Fallback timer safeguard if external image takes longer than 5 seconds to load
        const imageTimeout = setTimeout(() => {
            if (!timerStarted && currentSession === vaultSessionId && gameState.isVaultActive) {
                console.warn('Vault image load took too long, switching to local offline puzzle.');
                const offlineFallback = createOfflineVaultPuzzle();
                gameState.correctVaultAnswer = offlineFallback.correctAnswer;
                if (questionPrompt) questionPrompt.innerText = offlineFallback.prompt;
                vaultImg.src = offlineFallback.imageUrl;
                beginTimerOnce();
            }
        }, 5000);

        vaultImg.onload = () => {
            if (currentSession === vaultSessionId) {
                beginTimerOnce();
            }
        };

        vaultImg.onerror = () => {
            if (currentSession !== vaultSessionId) return;
            if (vaultImg.dataset.fallbackApplied !== '1') {
                vaultImg.dataset.fallbackApplied = '1';
                const offlineFallback = createOfflineVaultPuzzle();
                gameState.correctVaultAnswer = offlineFallback.correctAnswer;
                if (questionPrompt) questionPrompt.innerText = offlineFallback.prompt;
                vaultImg.src = offlineFallback.imageUrl;
            } else {
                beginTimerOnce();
            }
        };

        vaultImg.dataset.fallbackApplied = '0';
        vaultImg.src = puzzle.imageUrl;
    } else {
        startVaultTimer(currentSession);
    }
}

// Global Keypad Actions
window.appendKey = function(num) {
    const input = document.getElementById('vaultAnswerInput');
    if (input) {
        input.value += String(num);
    }
};

window.clearKeypad = function() {
    const input = document.getElementById('vaultAnswerInput');
    if (input) {
        input.value = '';
    }
};

window.submitVaultAnswer = function() {
    if (!gameState.isVaultActive) return;

    const inputEl = document.getElementById('vaultAnswerInput');
    const rawText = inputEl ? inputEl.value.trim() : '';
    const inputVal = rawText !== '' ? parseInt(rawText, 10) : NaN;
    const expectedVal = gameState.correctVaultAnswer;

    if (gameState.vaultTimerInterval) {
        clearInterval(gameState.vaultTimerInterval);
        gameState.vaultTimerInterval = null;
    }

    const isCorrect =
        typeof expectedVal === 'number' &&
        !Number.isNaN(expectedVal) &&
        !Number.isNaN(inputVal) &&
        inputVal === expectedVal;

    closeVaultModal();

    if (isCorrect) {
        playSound('success');
        const bonusPts = Math.round(1000 * gameState.seaScoreMultiplier);
        gameState.score += bonusPts;
        gameState.coins += 300;
        gameState.vaultsDecoded++;
        activateShieldBuff();
        showToast(`Vault Decoded! +${bonusPts} Pts, +300 Coins & 10s Shield`);
        updateHUD();
    } else {
        playSound('toxic');
        showToast(`Wrong Answer! (Expected ${expectedVal})`);
        updateHUD();
        triggerGameOver();
    }
};

function activateShieldBuff() {
    gameState.hasShield = true;
    const sub = document.getElementById('submarine');
    if (sub) sub.classList.add('shielded');
    setTimeout(() => {
        gameState.hasShield = false;
        if (sub) sub.classList.remove('shielded');
    }, 10000);
}

function startVaultTimer(sessionId = vaultSessionId) {
    if (gameState.vaultTimerInterval) {
        clearInterval(gameState.vaultTimerInterval);
        gameState.vaultTimerInterval = null;
    }

    gameState.vaultTimeRemaining = 10 + gameState.vaultTimeBonus;
    const timerBar = document.getElementById('vaultTimerDisplay');
    if (timerBar) {
        timerBar.innerText = `00:${gameState.vaultTimeRemaining < 10 ? '0' : ''}${gameState.vaultTimeRemaining}`;
    }

    gameState.vaultTimerInterval = setInterval(() => {
        if (sessionId !== vaultSessionId || !gameState.isVaultActive) {
            clearInterval(gameState.vaultTimerInterval);
            gameState.vaultTimerInterval = null;
            return;
        }

        gameState.vaultTimeRemaining--;
        if (timerBar) {
            timerBar.innerText = `00:${gameState.vaultTimeRemaining < 10 ? '0' : ''}${Math.max(0, gameState.vaultTimeRemaining)}`;
        }

        if (gameState.vaultTimeRemaining <= 0) {
            clearInterval(gameState.vaultTimerInterval);
            gameState.vaultTimerInterval = null;
            closeVaultModal();
            showToast('Time Expired!');
            triggerGameOver();
        }
    }, 1000);
}

function closeVaultModal() {
    vaultSessionId++;
    if (gameState.vaultTimerInterval) {
        clearInterval(gameState.vaultTimerInterval);
        gameState.vaultTimerInterval = null;
    }
    const modal = document.getElementById('vaultModal');
    if (modal) modal.classList.remove('active');
    gameState.isVaultActive = false;
}

window.togglePause = function() {
    gameState.isPaused = !gameState.isPaused;
    const modal = document.getElementById('pauseModal');
    if (!modal) return;
    if (gameState.isPaused) modal.classList.add('active');
    else modal.classList.remove('active');
};

window.resumeGame = function() {
    gameState.isPaused = false;
    const modal = document.getElementById('pauseModal');
    if (modal) modal.classList.remove('active');
};

window.restartGame = function() {
    window.location.reload();
};

async function saveProgress() {
    const existingUserData = window.CookieHelper ? (window.CookieHelper.getUserData() || {}) : {};
    const previousHighScore = existingUserData.highScore || 0;
    const previousTotalScore = existingUserData.totalScore || 0;
    const previousItemsSalvaged = existingUserData.itemsSalvaged || 0;
    const previousVaultsDecoded = existingUserData.vaultsDecoded || 0;

    const newHighScore = Math.max(previousHighScore, gameState.score);
    const newTotalScore = previousTotalScore + gameState.score;
    const newItemsSalvaged = previousItemsSalvaged + gameState.itemsCaught;
    const newVaultsDecoded = previousVaultsDecoded + gameState.vaultsDecoded;

    const payload = {
        username: gameState.username,
        coins: gameState.coins,
        totalScore: newTotalScore,
        highScore: newHighScore,
        vaultsDecoded: newVaultsDecoded,
        itemsSalvaged: newItemsSalvaged
    };

    try {
        const response = await fetch('http://localhost:8080/api/game/update-score', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            const updatedUser = await response.json();
            if (window.CookieHelper) {
                window.CookieHelper.updateUserData(updatedUser);
            }
            showToast('Progress saved successfully!');
        } else {
            showToast('Failed to save progress.');
        }
    } catch (err) {
        console.error('Server connection error:', err);
        showToast('Could not connect to backend server.');
    }
}

window.saveAndExit = async function() {
    await saveProgress();
    setTimeout(() => {
        window.location.href = 'menu.html';
    }, 1000);
};

window.exitToMenu = function() {
    window.location.href = 'menu.html';
};

window.openShop = function() {
    gameState.isPaused = true;
    const modal = document.getElementById('shopModal');
    if (modal) modal.classList.add('active');
};

window.closeShop = function() {
    gameState.isPaused = false;
    const modal = document.getElementById('shopModal');
    if (modal) modal.classList.remove('active');
};

window.buyUpgrade = function(type) {
    if (type === 'repair' && gameState.coins >= 100) {
        gameState.coins -= 100;
        gameState.health = Math.min(100, gameState.health + 50);
        playSound('success');
        showToast('Purchased Repair Kit (+50% Hull)');
    } else if (type === 'speed' && gameState.coins >= 250) {
        gameState.coins -= 250;
        gameState.speedMultiplier += 0.35;
        playSound('success');
        showToast('Purchased Movement Boost');
    } else if (type === 'extender' && gameState.coins >= 200) {
        gameState.coins -= 200;
        gameState.vaultTimeBonus += 5;
        playSound('success');
        showToast('Purchased Vault Time Extender (+5s)');
    } else {
        showToast('Not enough coins!');
    }
    updateHUD();
};

async function triggerGameOver() {
    if (gameState.isGameOver) return;
    gameState.isGameOver = true;
    if (marinePollInterval) clearInterval(marinePollInterval);

    await saveProgress();

    const scoreEl = document.getElementById('goFinalScore');
    const itemsEl = document.getElementById('goItemsSalvaged');
    const vaultsEl = document.getElementById('goVaultsDecoded');
    const pollutionEl = document.getElementById('goPollutionPrevented');
    const modalEl = document.getElementById('gameOverModal');

    if (scoreEl) scoreEl.innerText = `${gameState.score.toLocaleString()} pts`;
    if (itemsEl) itemsEl.innerText = gameState.itemsCaught;
    if (vaultsEl) vaultsEl.innerText = gameState.vaultsDecoded;

    const pollutionPrevented = gameState.itemsCaught > 0
        ? Math.max(0, Math.round(100 - (gameState.toxicsHit / gameState.itemsCaught) * 100))
        : 100;
    if (pollutionEl) pollutionEl.innerText = `${pollutionPrevented}%`;

    await fetchAndRenderLeaderboard();

    if (modalEl) modalEl.classList.add('active');
}

async function fetchAndRenderLeaderboard() {
    const listContainer = document.getElementById('leaderboardList');
    if (!listContainer) return;
    listContainer.innerHTML = '<div class="leaderboard-row"><span>Loading ranks...</span></div>';

    try {
        const response = await fetch('http://localhost:8080/api/game/leaderboard', {
            credentials: 'include'
        });
        if (response.ok) {
            const users = await response.json();
            listContainer.innerHTML = '';

            users.slice(0, 3).forEach((user, index) => {
                const row = document.createElement('div');
                row.classList.add('leaderboard-row');
                row.innerHTML = `
                    <span>Rank ${index + 1}</span>
                    <span>${user.username}</span>
                    <span>${(user.highScore || 0).toLocaleString()} pts</span>
                `;
                listContainer.appendChild(row);
            });
        } else {
            listContainer.innerHTML = '<div class="leaderboard-row"><span>Failed to load ranks</span></div>';
        }
    } catch (err) {
        console.error('Error fetching leaderboard:', err);
        listContainer.innerHTML = '<div class="leaderboard-row"><span>Offline leaderboard</span></div>';
    }
}