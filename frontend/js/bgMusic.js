(function () {
    const STORAGE_KEY_TIME = 'oceanCatchMusicTime';
    const STORAGE_KEY_STEP = 'oceanCatchSynthStep';

    let audioEl = null;
    let fallbackCtx = null;
    let fallbackInterval = null;
    let lastSavedAt = 0;
    let isSeekingInitial = false;

    function isMusicEnabled() {
        const cookieVal = window.CookieHelper ? CookieHelper.getCookie('musicEnabled') : null;
        return cookieVal !== 'false';
    }

    function savePlaybackPosition() {
        if (!isMusicEnabled()) return;
        if (audioEl && !audioEl.paused && !isNaN(audioEl.currentTime)) {
            sessionStorage.setItem(STORAGE_KEY_TIME, String(audioEl.currentTime));
        }
    }

    function restorePlaybackPosition(player, onReady) {
        const savedTime = parseFloat(sessionStorage.getItem(STORAGE_KEY_TIME));
        if (isNaN(savedTime) || savedTime <= 0) {
            onReady();
            return;
        }

        const applyTime = () => {
            try {
                const targetTime = (player.duration && isFinite(player.duration))
                    ? savedTime % player.duration
                    : savedTime;
                player.addEventListener('seeked', onReady, { once: true });
                player.currentTime = targetTime;
            } catch (e) {
                onReady();
            }
        };

        if (player.readyState >= 1) {
            applyTime();
        } else {
            player.addEventListener('loadedmetadata', applyTime, { once: true });
        }
    }

    function startFallbackSynth() {
        if (fallbackInterval) return;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;

        if (!fallbackCtx) fallbackCtx = new AudioContextClass();
        if (fallbackCtx.state === 'suspended') fallbackCtx.resume();

        const notes = [261.63, 329.63, 392.00, 493.88, 392.00, 329.63, 293.66, 392.00];
        let step = parseInt(sessionStorage.getItem(STORAGE_KEY_STEP) || '0', 10);

        const playNote = () => {
            if (!fallbackCtx || !isMusicEnabled()) return;
            const now = fallbackCtx.currentTime;
            const osc = fallbackCtx.createOscillator();
            const gain = fallbackCtx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(notes[step % notes.length], now);

            gain.gain.setValueAtTime(0.001, now);
            gain.gain.exponentialRampToValueAtTime(0.06, now + 0.12);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

            osc.connect(gain);
            gain.connect(fallbackCtx.destination);

            osc.start(now);
            osc.stop(now + 0.9);

            step++;
            sessionStorage.setItem(STORAGE_KEY_STEP, String(step));
        };

        playNote();
        fallbackInterval = setInterval(playNote, 900);
    }

    function stopFallbackSynth() {
        if (fallbackInterval) {
            clearInterval(fallbackInterval);
            fallbackInterval = null;
        }
    }

    function getAudioElement() {
        if (audioEl) return audioEl;

        audioEl = document.getElementById('bgMusic');
        if (!audioEl) {
            audioEl = document.createElement('audio');
            audioEl.id = 'bgMusic';
            audioEl.src = 'assets/audio/bg-music.mp3';
            audioEl.loop = true;
            audioEl.preload = 'auto';
            document.body.appendChild(audioEl);
        }
        audioEl.volume = 0.4;

        // Continuously saves current timestamp while playing
        audioEl.addEventListener('timeupdate', () => {
            const now = Date.now();
            if (now - lastSavedAt > 250) {
                savePlaybackPosition();
                lastSavedAt = now;
            }
        });

        isSeekingInitial = true;
        restorePlaybackPosition(audioEl, () => {
            isSeekingInitial = false;
            if (isMusicEnabled()) {
                startAudioPlayback(audioEl);
            }
        });

        return audioEl;
    }

    function removeUnlockListeners() {
        document.removeEventListener('pointerdown', unlockAndPlay);
        document.removeEventListener('keydown', unlockAndPlay);
        document.removeEventListener('touchstart', unlockAndPlay);
    }

    function unlockAndPlay() {
        if (isMusicEnabled()) {
            playMusic();
        }
        removeUnlockListeners();
    }

    function startAudioPlayback(player) {
        const playPromise = player.play();

        if (playPromise !== undefined) {
            playPromise.then(() => {
                stopFallbackSynth();
                removeUnlockListeners();
            }).catch((err) => {
                if (err.name === 'NotAllowedError') {
                    document.addEventListener('pointerdown', unlockAndPlay);
                    document.addEventListener('keydown', unlockAndPlay);
                    document.addEventListener('touchstart', unlockAndPlay);
                } else {
                    startFallbackSynth();
                }
            });
        }
    }

    function playMusic() {
        const player = getAudioElement();
        if (!isSeekingInitial) {
            startAudioPlayback(player);
        }
    }

    function pauseMusic() {
        removeUnlockListeners();
        if (audioEl) {
            audioEl.pause();
        }
        stopFallbackSynth();
    }

    window.BgMusic = {
        setEnabled(enabled) {
            if (window.CookieHelper) {
                CookieHelper.setCookie('musicEnabled', String(enabled), 30);
            }
            if (enabled) {
                playMusic();
            } else {
                pauseMusic();
                sessionStorage.removeItem(STORAGE_KEY_TIME);
                sessionStorage.removeItem(STORAGE_KEY_STEP);
            }
        }
    };

    // Save exact position right before navigating to another page
    window.addEventListener('pagehide', savePlaybackPosition);
    window.addEventListener('beforeunload', savePlaybackPosition);

    document.addEventListener('DOMContentLoaded', () => {
        if (isMusicEnabled()) {
            playMusic();
        }
    });
})();