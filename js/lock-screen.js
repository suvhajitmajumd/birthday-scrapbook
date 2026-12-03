/* ========================================
   LOCK-SCREEN.JS — Countdown + dev access
   ======================================== */

const LockScreen = (() => {
    'use strict';

    const DEFAULT_UNLOCK_DATE = '2026-12-05';
    const DEV_PASSWORD = '0512';
    const DEV_STORAGE_KEY = 'scrapbook_dev_mode';

    const state = {
        isUnlocked: false,
        unlocking: false,
        mainShown: false,
        countdownInterval: null,
        heartsInterval: null,
        devMode: false,
        particlesCreated: false
    };

    let elements = {};
    let unlockAt = new Date(`${DEFAULT_UNLOCK_DATE}T00:00:00`).getTime();
    let initialized = false;

    /* ---------- init ---------- */

    const init = () => {
        if (initialized) return;
        initialized = true;

        cacheElements();
        unlockAt = resolveUnlockDate();
        state.devMode = readDevMode();

        initDevPasswordUI();
        bindEvents();

        if (state.devMode) addDevBadge();
        checkUnlockStatus();

        if (!state.isUnlocked) {
            startCountdown();
            createParticles();
            createFloatingHearts();
        }
    };

    const resolveUnlockDate = () => {
        let configured = DEFAULT_UNLOCK_DATE;
        try {
            if (typeof CONFIG !== 'undefined' && CONFIG && CONFIG.unlockDate) {
                configured = String(CONFIG.unlockDate);
            }
        } catch { /* CONFIG not loaded yet */ }

        const iso = configured.length <= 10 ? `${configured}T00:00:00` : configured;
        const parsed = new Date(iso).getTime();
        return Number.isFinite(parsed)
            ? parsed
            : new Date(`${DEFAULT_UNLOCK_DATE}T00:00:00`).getTime();
    };

    const checkUnlockStatus = () => {
        if (state.isUnlocked) return;
        if (Date.now() >= unlockAt || state.devMode) unlock();
    };

    /* ---------- countdown ---------- */

    const startCountdown = () => {
        if (state.countdownInterval) return;
        updateCountdown();
        state.countdownInterval = window.setInterval(updateCountdown, 1000);
    };

    const stopCountdown = () => {
        if (state.countdownInterval) window.clearInterval(state.countdownInterval);
        state.countdownInterval = null;
    };

    const updateCountdown = () => {
        const diff = unlockAt - Date.now();
        if (diff <= 0) {
            stopCountdown();
            unlock();
            return;
        }

        const totalSeconds = Math.floor(diff / 1000);
        setElementText('days', String(Math.floor(totalSeconds / 86400)));
        setElementText('hours', String(Math.floor((totalSeconds % 86400) / 3600)).padStart(2, '0'));
        setElementText('minutes', String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0'));
        setElementText('seconds', String(totalSeconds % 60).padStart(2, '0'));
    };

    const setElementText = (key, value) => {
        const element = elements[key];
        if (!element || element.textContent === value) return;

        element.style.transform = 'scale(1.3)';
        element.style.color = 'var(--color-accent)';
        element.textContent = value;

        requestAnimationFrame(() => {
            element.style.transform = 'scale(1)';
            window.setTimeout(() => { element.style.color = ''; }, 200);
        });
    };

    /* ---------- ambient decoration ---------- */

    const createParticles = () => {
        const container = document.getElementById('lockParticles');
        if (!container || state.particlesCreated) return;

        const count = window.innerWidth <= 768 ? 15 : 30;
        for (let i = 0; i < count; i += 1) createParticle(container);
        state.particlesCreated = true;
    };

    const createParticle = (container) => {
        const particle = document.createElement('div');
        particle.className = 'lock-screen__particle';

        const size = Math.random() * 4 + 2;
        const colors = ['var(--color-accent)', '#5C6BC0', '#F48FB1'];

        particle.style.cssText = [
            `width: ${size}px`,
            `height: ${size}px`,
            `left: ${Math.random() * 100}%`,
            `animation-delay: ${Math.random() * 8}s`,
            `animation-duration: ${Math.random() * 7 + 8}s`,
            `background: ${colors[Math.floor(Math.random() * colors.length)]}`
        ].join(';');

        container.appendChild(particle);
    };

    const createFloatingHearts = () => {
        const container = document.getElementById('floatingHearts');
        if (!container) return;

        const hearts = ['💖', '💕', '💗', '💓', '💞', '💟', '❤️', '🧡', '💜'];
        const count = window.innerWidth <= 768 ? 8 : 15;

        for (let i = 0; i < count; i += 1) {
            window.setTimeout(() => createHeart(container, hearts), i * 800);
        }

        state.heartsInterval = window.setInterval(() => createHeart(container, hearts), 3000);
    };

    const createHeart = (container, hearts) => {
        if (state.isUnlocked) return;

        const heart = document.createElement('div');
        heart.className = 'floating-heart';
        heart.textContent = hearts[Math.floor(Math.random() * hearts.length)];
        heart.style.left = `${Math.random() * 90 + 5}%`;
        heart.style.fontSize = `${Math.random() + 1}rem`;
        heart.style.animationDuration = `${Math.random() * 8 + 12}s`;
        heart.style.animationDelay = `${Math.random() * 5}s`;

        container.appendChild(heart);
        window.setTimeout(() => heart.remove(), 20000);
    };

    /* ---------- unlock ---------- */

    const unlock = () => {
        if (state.unlocking || state.mainShown) return;

        state.unlocking = true;
        state.isUnlocked = true;
        stopCountdown();

        if (state.heartsInterval) {
            window.clearInterval(state.heartsInterval);
            state.heartsInterval = null;
        }

        const lockScreen = elements.lockScreen;
        if (!lockScreen) {
            state.mainShown = true;
            showMainContent();
            return;
        }

        const delay = state.devMode ? 0 : 900;
        const fade = state.devMode ? 300 : 800;

        window.setTimeout(() => {
            lockScreen.classList.add('unlocked', 'fade-out');

            window.setTimeout(() => {
                lockScreen.style.display = 'none';
                lockScreen.setAttribute('aria-hidden', 'true');
                state.mainShown = true;
                showMainContent();
                window.scrollTo(0, 0);
                document.dispatchEvent(new CustomEvent('scrapbook:unlocked'));
            }, fade);
        }, delay);
    };

    const showMainContent = () => {
        const main = elements.mainContent || document.getElementById('mainContent');
        if (main) {
            main.hidden = false;
            main.style.display = 'block';
            main.style.opacity = '0';
            main.style.transform = 'translateY(20px)';
            main.style.visibility = 'visible';

            requestAnimationFrame(() => {
                main.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
                main.style.opacity = '1';
                main.style.transform = 'translateY(0)';
            });
        }

        ['.hero', '.birthday-note', '.gallery-section', '.notes-section', '.gift-section', '.footer'].forEach((selector, index) => {
            const element = document.querySelector(selector);
            if (!element) return;

            element.style.opacity = '0';
            element.style.transform = 'translateY(30px)';
            element.style.transition = 'opacity 0.6s ease, transform 0.6s ease';

            window.setTimeout(() => {
                element.style.opacity = '1';
                element.style.transform = 'translateY(0)';
            }, 200 + index * 150);
        });
    };

    /* ---------- events ---------- */

    const bindEvents = () => {
        elements.lockIcon?.addEventListener('click', checkUnlockStatus);

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                stopCountdown();
            } else if (!state.isUnlocked) {
                startCountdown();
            }
        });
    };

    /* ---------- developer access ---------- */

    const initDevPasswordUI = () => {
        const heartButton = document.getElementById('devHeartBtn');
        const panel = document.getElementById('devAccess');
        const submitButton = document.getElementById('devBtnSubmit');
        const cancelButton = document.getElementById('devBtnCancel');
        const input = document.getElementById('devPasswordInput');
        const error = document.getElementById('devAccessError');

        if (!heartButton || !panel || !submitButton || !cancelButton || !input || !error) return;

        const hideError = () => { error.hidden = true; };

        heartButton.addEventListener('click', (event) => {
            event.stopPropagation();
            panel.hidden = false;
            input.value = '';
            hideError();
            input.focus();
        });

        cancelButton.addEventListener('click', () => {
            panel.hidden = true;
            hideError();
        });

        input.addEventListener('input', hideError);

        const submit = () => {
            if (input.value === DEV_PASSWORD) {
                state.devMode = true;
                writeDevMode();
                addDevBadge();
                panel.hidden = true;
                hideError();
                unlock();
                return;
            }

            error.hidden = false;
            input.value = '';
            input.focus();
            input.style.animation = 'shake 0.4s ease-in-out';
            window.setTimeout(() => { input.style.animation = ''; }, 400);
        };

        submitButton.addEventListener('click', submit);
        input.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                submit();
            }
        });
    };

    const readDevMode = () => {
        try { return window.localStorage.getItem(DEV_STORAGE_KEY) === DEV_PASSWORD; }
        catch { return false; }
    };

    const writeDevMode = () => {
        try { window.localStorage.setItem(DEV_STORAGE_KEY, DEV_PASSWORD); }
        catch { /* storage may be unavailable */ }
    };

    const clearDevMode = () => {
        try { window.localStorage.removeItem(DEV_STORAGE_KEY); }
        catch { /* storage may be unavailable */ }
    };

    const addDevBadge = () => {
        document.getElementById('dev-badge')?.remove();

        const badge = document.createElement('div');
        badge.id = 'dev-badge';
        badge.textContent = '🔧 DEV';
        badge.title = 'Developer mode active — click to disable';
        badge.addEventListener('click', disableDevMode);
        document.body.appendChild(badge);
    };

    const disableDevMode = () => {
        state.devMode = false;
        clearDevMode();
        document.getElementById('dev-badge')?.remove();
        window.alert('Developer mode disabled. Refresh to lock the scrapbook again.');
    };

    /* ---------- public helpers ---------- */

    const getTimeRemaining = () => {
        const diff = unlockAt - Date.now();
        if (diff <= 0) return null;
        return {
            days: Math.floor(diff / 86400000),
            hours: Math.floor((diff % 86400000) / 3600000),
            minutes: Math.floor((diff % 3600000) / 60000),
            seconds: Math.floor((diff % 60000) / 1000)
        };
    };

    const cacheElements = () => {
        elements = {
            lockScreen: document.getElementById('lockScreen'),
            lockIcon: document.getElementById('lockIcon'),
            days: document.getElementById('days'),
            hours: document.getElementById('hours'),
            minutes: document.getElementById('minutes'),
            seconds: document.getElementById('seconds'),
            mainContent: document.getElementById('mainContent')
        };
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    return {
        init,
        unlock,
        getTimeRemaining,
        isUnlocked: () => state.isUnlocked
    };
})();

window.LockScreen = LockScreen;
