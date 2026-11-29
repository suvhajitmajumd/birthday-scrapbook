/* ========================================
   GALLERY.JS — Photo gallery + lightbox
   ======================================== */

const Gallery = (() => {
    'use strict';

    const FALLBACK_IMAGE = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
            <rect width="400" height="500" fill="#FCE4EC"/>
            <text x="200" y="250" text-anchor="middle" dominant-baseline="middle"
                  font-family="Georgia, serif" font-size="42" fill="#D63384">📷</text>
            <text x="200" y="300" text-anchor="middle" dominant-baseline="middle"
                  font-family="Arial, sans-serif" font-size="16" fill="#8C7A8C">Photo coming soon</text>
        </svg>
    `);

    const state = {
        images: [],
        currentIndex: 0,
        lightboxOpen: false
    };

    let elements = {};
    let lastFocused = null;
    let previousBodyOverflow = '';

    const init = () => {
        cacheElements();
        bindEvents();
        loadImages();
    };

    const toggleGallery = () => {
        const isOpen = !elements.gallerySection.hidden;
        if (isOpen) {
            elements.gallerySection.hidden = true;
            elements.galleryTriggerBtn.setAttribute('aria-expanded', 'false');
        } else {
            elements.gallerySection.hidden = false;
            elements.galleryTriggerBtn.setAttribute('aria-expanded', 'true');
        }
    };

    const cacheElements = () => {
        elements = {
            galleryTriggerBtn: document.getElementById('galleryTriggerBtn'),
            gallerySection: document.getElementById('gallerySection'),
            gallery: document.getElementById('gallery'),
            lightbox: document.getElementById('lightbox'),
            lightboxImage: document.getElementById('lightboxImage'),
            lightboxCaption: document.getElementById('lightboxCaption'),
            lightboxClose: document.getElementById('lightboxClose'),
            lightboxPrev: document.getElementById('lightboxPrev'),
            lightboxNext: document.getElementById('lightboxNext')
        };
    };

    const loadImages = async () => {
        let images = [];

        try {
            const response = await fetch('images/manifest.json', { cache: 'no-store' });
            if (response.ok) {
                const data = await response.json();
                const list = Array.isArray(data) ? data : data.images;
                if (Array.isArray(list)) {
                    images = list.filter(image => image && typeof image.src === 'string' && image.src.trim());
                }
            }
        } catch (error) {
            console.warn('📸 Could not read images/manifest.json.', error);
        }

        state.images = images;
        renderGallery();
    };

    const renderGallery = () => {
        if (!elements.gallery) return;

        if (state.images.length === 0) {
            elements.gallery.innerHTML = `
                <div class="gallery-placeholder" role="status">
                    <div class="gallery-placeholder__icon">📸</div>
                    <p>Our photo album is being prepared</p>
                    <p class="gallery-placeholder__hint">
                        Add photos to the <strong>images</strong> folder and list them in
                        <strong>images/manifest.json</strong>.
                    </p>
                </div>
            `;
            return;
        }

        elements.gallery.innerHTML = state.images.map((image, index) => {
            const title = image.title || `Photo ${index + 1}`;
            const caption = image.caption || '';
            const date = image.date ? Utils.formatDate(image.date) : '';
            return `
                <article class="gallery-item" data-index="${index}" role="listitem" tabindex="0"
                         aria-label="${Utils.escapeHtml(title)}">
                    <img class="gallery-item__image"
                         src="${Utils.escapeHtml(image.thumb || image.src)}"
                         alt="${Utils.escapeHtml(title)}"
                         loading="lazy">
                    <div class="gallery-item__caption">
                        ${title ? `<div class="gallery-item__title">${Utils.escapeHtml(title)}</div>` : ''}
                        ${caption ? `<div class="gallery-item__subtitle">${Utils.escapeHtml(caption)}</div>` : ''}
                        ${date ? `<div class="gallery-item__date">${date}</div>` : ''}
                    </div>
                </article>
            `;
        }).join('');

        bindGalleryItems();
    };

    const bindGalleryItems = () => {
        elements.gallery?.querySelectorAll('.gallery-item').forEach(item => {
            const image = item.querySelector('.gallery-item__image');
            const index = Number.parseInt(item.dataset.index, 10);

            image?.addEventListener('error', () => {
                image.src = FALLBACK_IMAGE;
                item.classList.add('gallery-item--missing');
            }, { once: true });

            const openFromItem = () => open(index);
            item.addEventListener('click', openFromItem);
            item.addEventListener('keydown', (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                openFromItem();
            });
        });
    };

    const open = (index) => {
        if (!elements.lightbox || index < 0 || index >= state.images.length) return;

        const wasOpen = state.lightboxOpen;
        if (!wasOpen) {
            lastFocused = document.activeElement;
            previousBodyOverflow = document.body.style.overflow;
        }

        state.currentIndex = index;
        state.lightboxOpen = true;

        const image = state.images[index];
        elements.lightboxImage.src = image.src;
        elements.lightboxImage.alt = image.title || `Photo ${index + 1}`;
        elements.lightboxCaption.innerHTML = buildCaption(image, index);

        elements.lightbox.hidden = false;
        elements.lightbox.offsetHeight; // force reflow so the transition runs
        elements.lightbox.classList.add('open');

        if (!wasOpen) document.body.style.overflow = 'hidden';

        updateNavButtons();
        elements.lightboxClose?.focus();
    };

    const buildCaption = (image, index) => {
        const parts = [];

        if (image.title) parts.push(`<strong>${Utils.escapeHtml(image.title)}</strong>`);
        if (image.caption) parts.push(Utils.escapeHtml(image.caption));
        if (image.date) parts.push(`<small>${Utils.formatDate(image.date)}</small>`);
        parts.push(`<small>${index + 1} of ${state.images.length}</small>`);

        return parts.join('<br>');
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

    const navigate = (direction) => {
        const newIndex = state.currentIndex + direction;
        if (newIndex >= 0 && newIndex < state.images.length) open(newIndex);
    };

    const updateNavButtons = () => {
        if (elements.lightboxPrev) elements.lightboxPrev.disabled = state.currentIndex === 0;
        if (elements.lightboxNext) elements.lightboxNext.disabled = state.currentIndex === state.images.length - 1;
    };

    const bindEvents = () => {
        elements.galleryTriggerBtn?.addEventListener('click', toggleGallery);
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
