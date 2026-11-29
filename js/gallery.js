/* ========================================
   GALLERY.JS — Albums, collage cover, photo viewer
   Layout inspired by Birthday-2.0, restyled for this scrapbook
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

    const COLLAGE_SRC = 'images/collage.jpg';

    const state = {
        albums: {},        // { albumName: [photo, ...] }
        keys: [],
        photos: [],        // photos currently shown in the viewer
        albumLabel: '',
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
            cover: document.getElementById('galleryCover'),
            categoryButtons: document.getElementById('categoryButtons'),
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

        state.albums = normalizeAlbums(raw);
        state.keys = Object.keys(state.albums);

        renderCover(allPhotos());
        renderCategoryButtons();
        renderGrid();
    };

    const normalizeAlbums = (data) => {
        const albums = {};

        const add = (name, list) => {
            if (!Array.isArray(list)) return;
            const photos = list.filter((photo) => photo && typeof photo.src === 'string' && photo.src.trim());
            if (photos.length) albums[name] = photos;
        };

        if (Array.isArray(data)) {
            add('Photos', data);
        } else if (data && typeof data === 'object') {
            const source = data.galleries || data.albums;
            if (source && typeof source === 'object') {
                Object.entries(source).forEach(([name, list]) => add(name, list));
            } else if (Array.isArray(data.images)) {
                add('Photos', data.images);
            }
        }

        return albums;
    };

    const allPhotos = () => state.keys.flatMap((key) => state.albums[key]);

    /* ---------- cover ---------- */

    const renderCover = (photos) => {
        if (!elements.cover) return;

        const probe = new Image();
        probe.onload = () => {
            elements.cover.innerHTML =
                `<img class="gallery-cover__image" src="${COLLAGE_SRC}" alt="Our photo collage">`;
            elements.cover.classList.add('gallery-cover--image');
        };
        probe.onerror = () => buildMosaic(photos);
        probe.src = COLLAGE_SRC;
    };

    const buildMosaic = (photos) => {
        if (!elements.cover) return;

        const picks = photos.slice(0, 8);
        if (!picks.length) {
            elements.cover.innerHTML = '<div class="collage-empty">Add photos to images/manifest.json 📸</div>';
            return;
        }

        elements.cover.classList.add('gallery-cover--mosaic');
        elements.cover.innerHTML = `
            <div class="collage">
                ${picks.map((photo, index) => `
                    <figure class="collage__tile" style="--tilt: ${(index % 2 === 0 ? -1 : 1) * (1.2 + (index % 3) * 0.6)}deg">
                        <img src="${Utils.escapeHtml(photo.thumb || photo.src)}"
                             alt="${Utils.escapeHtml(photo.title || 'A memory of us')}"
                             loading="lazy">
                    </figure>
                `).join('')}
            </div>
        `;

        elements.cover.querySelectorAll('.collage__tile img').forEach((img) => {
            img.addEventListener('error', () => { img.src = FALLBACK_IMAGE; }, { once: true });
        });
    };

    /* ---------- album buttons ---------- */

    const renderCategoryButtons = () => {
        const container = elements.categoryButtons;
        if (!container) return;

        if (!state.keys.length) {
            container.innerHTML = '';
            return;
        }

        const icons = ['💗', '💜', '🌟', '✨', '💖'];

        container.innerHTML = state.keys.map((key, index) => `
            <button type="button" class="category-btn" data-album="${Utils.escapeHtml(key)}"
                    aria-label="Open ${Utils.escapeHtml(key)} album (${state.albums[key].length} photos)">
                <span class="category-btn__icon">${icons[index % icons.length]}</span>
                <span class="category-btn__title">${Utils.escapeHtml(key)}</span>
                <span class="category-btn__count">${state.albums[key].length}</span>
            </button>
        `).join('');

        container.querySelectorAll('.category-btn').forEach((button) => {
            button.addEventListener('click', () => {
                const key = button.dataset.album;
                if (!state.albums[key]) return;
                openViewer(state.albums[key], 0, key);
            });
        });
    };

    /* ---------- grid ---------- */

    const renderGrid = () => {
        if (!elements.gallery) return;

        const photos = allPhotos();

        if (!photos.length) {
            elements.gallery.innerHTML = `
                <div class="gallery-placeholder" role="status">
                    <div class="gallery-placeholder__icon">📸</div>
                    <p>No photos yet</p>
                    <p class="gallery-placeholder__hint">Add photos to images/manifest.json</p>
                </div>
            `;
            return;
        }

        elements.gallery.innerHTML = photos.map((photo, index) => {
            const title = photo.title || `Photo ${index + 1}`;
            const caption = photo.caption || '';
            const date = photo.date ? Utils.formatDate(photo.date) : '';

            return `
                <article class="gallery-item" data-index="${index}" role="listitem" tabindex="0"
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

            item.addEventListener('click', () => openViewer(allPhotos(), index, 'Our memories'));
            item.addEventListener('keydown', (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                openViewer(allPhotos(), index, 'Our memories');
            });
        });
    };

    /* ---------- photo viewer ---------- */

    const openViewer = (photos, index, label) => {
        if (!Array.isArray(photos) || !photos.length) return;

        const safeIndex = Math.min(Math.max(index, 0), photos.length - 1);
        const wasOpen = state.lightboxOpen;

        if (!wasOpen) {
            lastFocused = document.activeElement;
            previousBodyOverflow = document.body.style.overflow;
        }

        state.photos = photos;
        state.albumLabel = label || '';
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

        const counter = state.albumLabel
            ? `${state.albumLabel} · ${state.index + 1} / ${state.photos.length}`
            : `${state.index + 1} / ${state.photos.length}`;
        parts.push(`<small class="lightbox__counter">${Utils.escapeHtml(counter)}</small>`);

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

    return { init, open: openViewer, close };
})();

window.Gallery = Gallery;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => Gallery.init());
} else {
    Gallery.init();
}
