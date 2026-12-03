/* ========================================
   REVEAL.JS — scroll reveals, warm and subtle
   Elements with data-reveal fade gently upward once they reach the screen.
   One-way: once shown they never hide again, so content is never trapped
   off-screen — even on a fast flick. Without JS the page renders normally
   (see the .js gate in css/design.css).
   ======================================== */

const Reveal = (() => {
    'use strict';

    /* reveal once the element's top crosses this share of the viewport */
    const TRIGGER_AT = 0.9;

    /* while the scrapbook is still locked there is no layout to measure,
       so poll gently until it opens rather than revealing everything */
    const LOCKED_POLL_MS = 300;

    const pending = new Set();
    let ticking = false;

    /* ---------- the check ---------- */

    const isLocked = () => {
        const main = document.getElementById('mainContent');
        return !!main && main.hidden;
    };

    const check = () => {
        ticking = false;

        if (isLocked()) {
            window.setTimeout(check, LOCKED_POLL_MS);
            return;
        }

        const trigger = window.innerHeight * TRIGGER_AT;

        pending.forEach((el) => {
            // top above the trigger line => it has reached the reader
            if (el.getBoundingClientRect().top < trigger) {
                el.classList.add('is-visible');
                pending.delete(el);
            }
        });
    };

    /* one check per frame, however fast the page scrolls */
    const schedule = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(check);
    };

    /* ---------- collect ---------- */

    const observeNew = () => {
        document.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((el) => {
            const delay = Number.parseInt(el.dataset.revealDelay || '', 10);
            if (Number.isFinite(delay) && delay > 0) {
                el.style.transitionDelay = `${delay}ms`;
            }
            pending.add(el);
        });

        check();
    };

    /* Call after content is injected later (gallery, notes, etc.). */
    const refresh = () => observeNew();

    /* ---------- boot ---------- */

    const init = () => {
        observeNew();

        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    return { init, refresh };
})();

window.Reveal = Reveal;