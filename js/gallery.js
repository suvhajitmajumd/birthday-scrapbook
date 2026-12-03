/* ========================================
   GALLERY.JS — Collage grid + photo slideshow
   Tap a photo in the grid to open it full size, then use ‹ › to browse.
   ======================================== */

const Gallery = (() => {
    'use strict';

    const FALLBACK_IMAGE = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
            <rect width="400" height="400" fill="#FCE4EC"/>
            <text x="200" y="200" text-anchor="middle" dominant-baseline="middle"
                  font-family="Georgia, serif" font-size="42" fill="#D63384">📷</text>
            <text x="200" y="250" text-anchor="middle" dominant-baseline="middle"
                  font-family="Arial, sans-serif" font-size="16" fill="#8C7A8C">Photo coming soon</text>
        </svg>
    `);

    const state = {
        photos: [],
        index: 0,
        lightboxOpen: false
    };

    let elements = {};
    let lastFocused = null;
    let previousBodyOverflow = '';

    /* ---------- init ---------- */

    const init = () => {
        cacheElements();
        bindEvents();
        loadManifest();
    };

    const cacheElements = () => {
        elements = {
            gallery: document.getElementById('gallery'),
            lightbox: document.getElementById('lightbox'),
            lightboxImage: document.getElementById('lightboxImage'),
            lightboxCaption: document.getElementById('lightboxCaption'),
            lightboxClose: document.getElementById('lightboxClose'),
            lightboxPrev: document.getElementById('lightboxPrev'),
            lightboxNext: document.getElementById('lightboxNext')
        };
    };

    /* ---------- manifest ---------- */

    const loadManifest = async () => {
        let raw = null;

        try {
            const response = await fetch('images/manifest.json', { cache: 'no-store' });
            if (response.ok) raw = await response.json();
        } catch (error) {
            console.warn('📸 Could not read images/manifest.json.', error);
        }

        state.photos = normalizePhotos(raw);
        renderGrid();
    };

    const normalizePhotos = (data) => {
        const isPhoto = (photo) => photo && typeof photo.src === 'string' && photo.src.trim();

        if (Array.isArray(data)) return data.filter(isPhoto);

        if (data && typeof data === 'object') {
            if (Array.isArray(data.images)) return data.images.filter(isPhoto);

            const grouped = data.galleries || data.albums;
            if (grouped && typeof grouped === 'object') {
                return Object.values(grouped).flat().filter(isPhoto);
            }
        }

        return [];
    };

    /* ---------- grid ---------- */

    const renderGrid = () => {
        if (!elements.gallery) return;

        if (!state.photos.length) {
            elements.gallery.innerHTML = `
                <div class="gallery-placeholder" role="status">
                    <div class="gallery-placeholder__icon">📸</div>
                    <p>No photos yet</p>
                    <p class="gallery-placeholder__hint">Add photos to images/manifest.json</p>
                </div>
            `;
            return;
        }

        elements.gallery.innerHTML = state.photos.map((photo, index) => {
            const title = photo.title || `Photo ${index + 1}`;
            const caption = photo.caption || '';
            const date = photo.date ? Utils.formatDate(photo.date) : '';
            const stagger = index * 55;   // polaroids settle one after another

            return `
                <article class="gallery-item" data-index="${index}" role="listitem" tabindex="0"
                         data-reveal data-reveal-delay="${stagger}"
                         aria-label="${Utils.escapeHtml(title)} — open photo">
                    <img class="gallery-item__image"
                         src="${Utils.escapeHtml(photo.thumb || photo.src)}"
                         alt="${Utils.escapeHtml(title)}"
                         loading="lazy">
                    <div class="gallery-item__caption">
                        <div class="gallery-item__title">${Utils.escapeHtml(title)}</div>
                        ${caption ? `<div class="gallery-item__subtitle">${Utils.escapeHtml(caption)}</div>` : ''}
                        ${date ? `<div class="gallery-item__date">${date}</div>` : ''}
                    </div>
                </article>
            `;
        }).join('');

        bindGridItems();
    };

    const bindGridItems = () => {
        elements.gallery?.querySelectorAll('.gallery-item').forEach((item) => {
            const image = item.querySelector('.gallery-item__image');
            const index = Number.parseInt(item.dataset.index, 10);

            image?.addEventListener('error', () => {
                image.src = FALLBACK_IMAGE;
                item.classList.add('gallery-item--missing');
            }, { once: true });

            item.addEventListener('click', () => open(index));
            item.addEventListener('keydown', (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                open(index);
            });
        });

        // the grid arrives after the manifest fetch — let the reveal observer see it
        if (window.Reveal) window.Reveal.refresh();
    };

    /* ---------- photo viewer ---------- */

    const open = (index) => {
        if (!state.photos.length) return;

        const safeIndex = Math.min(Math.max(index, 0), state.photos.length - 1);
        const wasOpen = state.lightboxOpen;

        if (!wasOpen) {
            lastFocused = document.activeElement;
            previousBodyOverflow = document.body.style.overflow;
        }

        state.index = safeIndex;
        state.lightboxOpen = true;

        updateViewer();

        elements.lightbox.hidden = false;
        void elements.lightbox.offsetHeight;
        elements.lightbox.classList.add('open');

        if (!wasOpen) document.body.style.overflow = 'hidden';
        elements.lightboxClose?.focus();
    };

    const updateViewer = () => {
        const photo = state.photos[state.index];
        if (!photo) return;

        elements.lightboxImage.src = photo.src;
        elements.lightboxImage.alt = photo.title || `Photo ${state.index + 1}`;
        elements.lightboxCaption.innerHTML = buildCaption(photo);

        elements.lightboxPrev.disabled = state.index === 0;
        elements.lightboxNext.disabled = state.index === state.photos.length - 1;
    };

    const buildCaption = (photo) => {
        const parts = [];

        if (photo.title) parts.push(`<strong>${Utils.escapeHtml(photo.title)}</strong>`);
        if (photo.caption) parts.push(`<span class="lightbox__caption-text">${Utils.escapeHtml(photo.caption)}</span>`);
        if (photo.date) parts.push(`<small>${Utils.formatDate(photo.date)}</small>`);
        parts.push(`<small class="lightbox__counter">${state.index + 1} / ${state.photos.length}</small>`);

        return parts.join('<br>');
    };

    const navigate = (direction) => {
        if (!state.lightboxOpen) return;

        const next = state.index + direction;
        if (next < 0 || next >= state.photos.length) return;

        state.index = next;
        updateViewer();
    };

    const close = () => {
        if (!elements.lightbox || !state.lightboxOpen) return;

        state.lightboxOpen = false;
        elements.lightbox.classList.remove('open');
        document.body.style.overflow = previousBodyOverflow;

        window.setTimeout(() => {
            if (state.lightboxOpen) return;
            elements.lightbox.hidden = true;
            elements.lightboxImage.removeAttribute('src');
            elements.lightboxImage.alt = '';
        }, 300);

        if (lastFocused instanceof HTMLElement) lastFocused.focus();
        lastFocused = null;
    };

    /* ---------- events ---------- */

    const bindEvents = () => {
        elements.lightboxClose?.addEventListener('click', close);
        elements.lightboxPrev?.addEventListener('click', () => navigate(-1));
        elements.lightboxNext?.addEventListener('click', () => navigate(1));

        elements.lightbox?.addEventListener('click', (event) => {
            if (event.target === elements.lightbox) close();
        });

        elements.lightboxImage?.addEventListener('error', () => {
            if (!state.lightboxOpen) return;
            elements.lightboxImage.src = FALLBACK_IMAGE;
        });

        document.addEventListener('keydown', (event) => {
            if (!state.lightboxOpen) return;

            if (event.key === 'Escape') close();
            else if (event.key === 'ArrowLeft') navigate(-1);
            else if (event.key === 'ArrowRight') navigate(1);
        });

        let touchStartX = 0;
        elements.lightbox?.addEventListener('touchstart', (event) => {
            touchStartX = event.touches[0].clientX;
        }, { passive: true });

        elements.lightbox?.addEventListener('touchend', (event) => {
            if (!state.lightboxOpen) return;
            const diff = touchStartX - event.changedTouches[0].clientX;
            if (Math.abs(diff) > 50) navigate(diff > 0 ? 1 : -1);
        });
    };

    return { init, open, close };
})();

window.Gallery = Gallery;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => Gallery.init());
} else {
    Gallery.init();
}
