/* ========================================
   EPUB-VIEWER.JS — Built-in ebook reader
   Uses epub.js (loaded via CDN) to render .epub files directly in the scrapbook.
   No Google Drive link needed — just place your .epub file in /ebooks and set CONFIG.ebookPath.
   ======================================== */

const EpubViewer = (() => {
    'use strict';

    /* ---------- internal state ---------- */

    let state = {
        book: null,
        rendition: null,
        isOpen: false,
        currentBook: null,
        bookmark: null
    };

    let elements = {};
    let initialized = false;

    /* ---------- internal helpers ---------- */

    const ensureModal = () => {
        if (document.getElementById('epubViewer')) return;
        const modal = document.createElement('div');
        modal.id = 'epubViewer';
        modal.className = 'epub-viewer';
        modal.hidden = true;
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-label', 'Ebook reader');
        modal.innerHTML = `
            <button type="button" class="epub-viewer__close" id="epubViewerClose" aria-label="Close reader">✕</button>
            <div class="epub-viewer__header">
                <h3 class="epub-viewer__title" id="epubViewerTitle">Reading</h3>
                <p class="epub-viewer__author" id="epubViewerAuthor"></p>
            </div>
            <div class="epub-viewer__content" id="epubViewerContent"></div>
            <div class="epub-viewer__footer">
                <div class="epub-viewer__nav">
                    <button type="button" class="epub-viewer__btn epub-viewer__btn--prev" id="epubViewerPrev" aria-label="Previous page">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
                    </button>
                    <button type="button" class="epub-viewer__btn epub-viewer__btn--toc" id="epubViewerToc" aria-label="Table of contents">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 2v20M4.93 4.93l2.83 2.83M19.07 19.07l2.83-2.83M4.93 19.07l2.83-2.83M19.07 4.93l-2.83 2.83"/></svg>
                    </button>
                    <button type="button" class="epub-viewer__btn epub-viewer__btn--bookmark" id="epubViewerBookmark" aria-label="Bookmark">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
                    </button>
                    <button type="button" class="epub-viewer__btn epub-viewer__btn--next" id="epubViewerNext" aria-label="Next page">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
                    </button>
                </div>
                <div class="epub-viewer__progress-wrap">
                    <span class="epub-viewer__progress-label" id="epubViewerProgressLabel">0%</span>
                    <div class="epub-viewer__progress-bar">
                        <div class="epub-viewer__progress-fill" id="epubViewerProgressFill"></div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    };

    const cacheElements = () => {
        elements = {
            modal: document.getElementById('epubViewer'),
            modalClose: document.getElementById('epubViewerClose'),
            content: document.getElementById('epubViewerContent'),
            bookTitle: document.getElementById('epubViewerTitle'),
            bookAuthor: document.getElementById('epubViewerAuthor'),
            prevBtn: document.getElementById('epubViewerPrev'),
            nextBtn: document.getElementById('epubViewerNext'),
            tocBtn: document.getElementById('epubViewerToc'),
            bookmarkBtn: document.getElementById('epubViewerBookmark'),
            progressLabel: document.getElementById('epubViewerProgressLabel'),
            progressFill: document.getElementById('epubViewerProgressFill')
        };
    };

    const bindEvents = () => {
        if (elements.modalClose) {
            elements.modalClose.addEventListener('click', close);
        }

        if (elements.prevBtn) {
            elements.prevBtn.addEventListener('click', prevPage);
        }
        if (elements.nextBtn) {
            elements.nextBtn.addEventListener('click', nextPage);
        }
        if (elements.bookmarkBtn) {
            elements.bookmarkBtn.addEventListener('click', toggleBookmark);
        }

        document.addEventListener('keydown', (event) => {
            if (!state.isOpen) return;
            if (event.key === 'Escape') close();
            if (event.key === 'ArrowLeft') prevPage();
            if (event.key === 'ArrowRight') nextPage();
        });

        if (elements.modal) {
            elements.modal.addEventListener('click', (event) => {
                if (event.target === elements.modal) close();
            });
        }
    };

    const updateProgress = () => {
        if (!state.rendition || !state.rendition.location) return;
        const location = state.rendition.location();
        if (!location || !location.percentage) return;

        const pct = Math.round(location.percentage * 100);
        if (elements.progressFill) elements.progressFill.style.width = pct + '%';
        if (elements.progressLabel) elements.progressLabel.textContent = pct + '%';
    };

    const updateNav = () => {
        if (elements.bookmarkBtn) {
            elements.bookmarkBtn.classList.toggle('active', !!state.bookmark);
        }
    };

    const updateBookmarkUI = () => {
        if (!state.rendition || !state.rendition.location) return;
        const location = state.rendition.location();
        if (!location || !location.start || !location.start.cfi) return;
        if (elements.bookmarkBtn) {
            elements.bookmarkBtn.classList.toggle('active', state.bookmark === location.start.cfi);
        }
    };

    const loadBook = async () => {
        if (typeof ePub === 'undefined') {
            if (elements.content) {
                elements.content.innerHTML = `
                    <div style="padding:2rem; text-align:center; color:var(--color-muted);">
                        <div style="font-size:2rem; margin-bottom:1rem;">📚</div>
                        <p>ePub.js library is still loading. Please refresh and try again.</p>
                    </div>
                `;
            }
            return;
        }

        try {
            state.book = ePub(state.currentBook.url);

            state.rendition = state.book.renderTo(elements.content, {
                width: '100%',
                height: '100%',
                flow: 'auto',
                manager: 'continuous',
                spread: 'none'
            });

            state.book.loaded.metadata.then((metadata) => {
                const title = metadata.title || state.currentBook.title;
                const creator = metadata.creator || '';
                if (elements.bookTitle) elements.bookTitle.textContent = title;
                if (elements.bookAuthor) elements.bookAuthor.textContent = creator ? `by ${creator}` : '';
                document.title = `${title} — ${document.title}`;
            });

            state.rendition.display();
            updateProgress();
            updateNav();

            state.rendition.on('relocated', () => {
                updateProgress();
                updateNav();
                updateBookmarkUI();
            });

        } catch (error) {
            console.error('❌ Failed to load epub:', error);
            if (elements.content) {
                elements.content.innerHTML = `
                    <div style="padding:2rem; text-align:center; color:var(--color-muted);">
                        <div style="font-size:2rem; margin-bottom:1rem;">⚠️</div>
                        <p>Could not load the ebook.</p>
                        <p style="font-size:0.875rem; margin-top:0.5rem;">Place your .epub file in the /ebooks folder and set CONFIG.ebookPath in js/main.js.</p>
                    </div>
                `;
            }
        }
    };

    /* ---------- public API ---------- */

    const init = (bookUrl, bookTitle) => {
        state.currentBook = { url: bookUrl, title: bookTitle || 'Your Gift' };
        ensureModal();
        cacheElements();
        bindEvents();
        initialized = true;
    };

    const open = async () => {
        if (!initialized) init();
        if (state.isOpen) return;
        state.isOpen = true;

        if (elements.modal) {
            elements.modal.hidden = false;
            elements.modal.offsetHeight; // force reflow
            elements.modal.classList.add('open');
        }
        document.body.style.overflow = 'hidden';
        if (elements.modalClose) elements.modalClose.focus();

        if (!state.rendition) {
            await loadBook();
        } else if (state.rendition.display) {
            state.rendition.display();
            updateProgress();
            updateNav();
        }
    };

    const close = () => {
        if (!state.isOpen) return;
        state.isOpen = false;

        if (elements.modal && elements.modal.classList) {
            elements.modal.classList.remove('open');
        }
        document.body.style.overflow = '';

        if (state.rendition && state.rendition.display) {
            state.rendition.display(() => {});
        }

        if (elements.modal) {
            window.setTimeout(() => {
                elements.modal.hidden = true;
            }, 300);
        }
    };

    const prevPage = () => {
        if (!state.rendition || !state.rendition.prev) return;
        state.rendition.prev().then(() => {
            updateProgress();
            updateNav();
        });
    };

    const nextPage = () => {
        if (!state.rendition || !state.rendition.next) return;
        state.rendition.next().then(() => {
            updateProgress();
            updateNav();
        });
    };

    const toggleBookmark = () => {
        if (!state.rendition || !state.book) return;
        const location = state.rendition.location ? state.rendition.location() : null;
        if (!location || !location.start) return;

        const cfi = location.start.cfi;
        if (state.bookmark === cfi) {
            state.bookmark = null;
        } else {
            state.bookmark = cfi;
        }
        updateBookmarkUI();
    };

    const goToBookmark = () => {
        if (!state.bookmark || !state.rendition || !state.rendition.display) return;
        state.rendition.display(state.bookmark);
    };

    const isInitialized = () => initialized;

    return {
        init,
        open,
        close,
        prevPage,
        nextPage,
        toggleBookmark,
        goToBookmark,
        isInitialized
    };
})();

window.EpubViewer = EpubViewer;
