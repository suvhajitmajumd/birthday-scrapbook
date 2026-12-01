/* ========================================
   NOTES.JS — Note cards + full-screen letter reader
   Notes are loaded from notes/note1.txt … note4.txt.
   Write your notes there — see notes/HOW-TO-WRITE.txt.
   CONFIG.notes (js/main.js) is only a fallback if a file can't be read.
   ======================================== */

const Notes = (() => {
    'use strict';

    const TYPE_ICONS = { letter: '✉️', memory: '📸', promise: '🤝', wish: '⭐' };
    const EXCERPT_LENGTH = 110;
    const NOTE_FILES = ['notes/note1.txt', 'notes/note2.txt', 'notes/note3.txt', 'notes/note4.txt'];
    const HEADER_KEYS = ['type', 'title', 'date', 'image', 'imagecaption', 'caption', 'author'];

    const state = {
        notes: [],
        index: 0,
        open: false
    };

    let elements = {};
    let lastFocused = null;
    let previousBodyOverflow = '';
    let initialized = false;
    let fallbackNotes = [];

    /* ---------- init ---------- */

    const init = (notes) => {
        if (initialized) return;
        initialized = true;

        fallbackNotes = Array.isArray(notes) ? notes : [];
        cacheElements();
        bindEvents();
        loadNotes();
    };

    /* ---------- loading ---------- */

    const loadNotes = async () => {
        const loaded = await Promise.all(
            NOTE_FILES.map((file, index) => readNote(file, fallbackNotes[index]))
        );

        state.notes = loaded.filter((note) => note && (note.title || note.text));
        renderCards();
    };

    const readNote = async (file, fallback) => {
        try {
            const response = await fetch(file, { cache: 'no-store' });
            if (!response.ok) throw new Error(`${response.status} ${file}`);
            return parseNote(await response.text(), file, fallback);
        } catch (error) {
            if (fallback && (fallback.title || fallback.text)) {
                console.info(`💌 Using the built-in note instead of ${file}.`);
                return fallback;
            }
            console.warn(`💌 Could not read ${file}.`, error.message);
            return null;
        }
    };

    /* Parses: header lines (Key: value) → blank line → the note body */
    const parseNote = (raw, file, fallback) => {
        const text = String(raw || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
        const lines = text.split('\n');

        const note = {
            type: fallback?.type || 'letter',
            title: fallback?.title || '',
            date: fallback?.date || '',
            image: fallback?.image || '',
            imageCaption: fallback?.imageCaption || '',
            author: fallback?.author || ''
        };

        let cursor = 0;
        for (; cursor < lines.length; cursor += 1) {
            const line = lines[cursor];

            if (!line.trim()) {                      // blank line ends the header
                cursor += 1;
                break;
            }

            const header = line.match(/^([A-Za-z]+)\s*:\s*(.*)$/);
            if (!header) break;

            const key = header[1].toLowerCase();
            const value = header[2].trim();
            if (!HEADER_KEYS.includes(key)) break;

            if (key === 'caption') note.imageCaption = value;
            else if (value) note[key] = value;
        }

        note.text = lines.slice(cursor).join('\n').trim();
        if (!note.text) note.text = String(fallback?.text || '');
        if (!note.title) note.title = titleFromFile(file);

        return note;
    };

    const titleFromFile = (file) => {
        const name = String(file).split('/').pop().replace(/\.txt$/i, '');
        return `Note ${name.replace(/\D/g, '') || '1'}`;
    };

    const cacheElements = () => {
        elements = {
            grid: document.getElementById('notesGrid'),
            viewer: document.getElementById('noteViewer'),
            icon: document.getElementById('letterIcon'),
            type: document.getElementById('letterType'),
            title: document.getElementById('letterTitle'),
            date: document.getElementById('letterDate'),
            body: document.getElementById('letterBody'),
            author: document.getElementById('letterAuthor'),
            close: document.getElementById('letterClose'),
            prev: document.getElementById('letterPrev'),
            next: document.getElementById('letterNext'),
            counter: document.getElementById('letterCounter')
        };
    };

    /* ---------- helpers ---------- */

    const capitalize = (value) => value.charAt(0).toUpperCase() + value.slice(1);

    const typeLabel = (type) => capitalize(String(type || 'letter'));
    const typeIcon = (type) => TYPE_ICONS[String(type || 'letter')] || '💖';

    const excerpt = (text) => {
        const flat = String(text || '').replace(/\s+/g, ' ').trim();
        return flat.length > EXCERPT_LENGTH
            ? `${flat.slice(0, EXCERPT_LENGTH).trimEnd()}…`
            : flat;
    };

    const initials = (name) => {
        const clean = String(name || '').trim();
        return clean ? clean : 'Me';
    };

    /* ---------- cards ---------- */

    const renderCards = () => {
        if (!elements.grid) return;

        if (!state.notes.length) {
            elements.grid.innerHTML = `
                <div class="notes-empty" role="status">
                    <div class="notes-empty__icon">💌</div>
                    <h3>No notes yet</h3>
                    <p>Edit <strong>js/main.js</strong> → <code>CONFIG.notes</code> to add your wishes.</p>
                </div>
            `;
            return;
        }

        elements.grid.innerHTML = state.notes.map((note, index) => {
            const type = typeLabel(note.type);
            const title = String(note.title || 'A note for you');

            return `
                <article class="note-card note-card--${Utils.escapeHtml(String(note.type || 'letter'))}"
                         data-note-index="${index}" role="button" tabindex="0"
                         aria-label="Open note: ${Utils.escapeHtml(title)}">
                    <div class="note-card__type">
                        <span class="note-card__type-icon">${typeIcon(note.type)}</span>
                        <span>${Utils.escapeHtml(type)}</span>
                    </div>
                    <h3 class="note-card__title">${Utils.escapeHtml(title)}</h3>
                    ${note.date ? `<time class="note-card__date" datetime="${Utils.escapeHtml(String(note.date))}">${Utils.formatDate(note.date)}</time>` : ''}
                    <p class="note-card__excerpt">${Utils.escapeHtml(excerpt(note.text))}</p>
                    <div class="note-card__footer">
                        <span class="note-card__author">— ${Utils.escapeHtml(initials(note.author || (typeof CONFIG !== 'undefined' && CONFIG.yourName)))}</span>
                        <span class="note-card__cta">Read the whole thing <span aria-hidden="true">→</span></span>
                    </div>
                </article>
            `;
        }).join('');

        elements.grid.querySelectorAll('.note-card').forEach((card) => {
            const index = Number.parseInt(card.dataset.noteIndex, 10);
            card.addEventListener('click', () => open(index));
            card.addEventListener('keydown', (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                open(index);
            });
        });
    };

    /* ---------- letter reader ---------- */

    const open = (index) => {
        if (!state.notes.length) return;

        const safeIndex = Math.min(Math.max(index, 0), state.notes.length - 1);
        const wasOpen = state.open;

        if (!wasOpen) {
            lastFocused = document.activeElement;
            previousBodyOverflow = document.body.style.overflow;
        }

        state.index = safeIndex;
        state.open = true;
        renderLetter();

        elements.viewer.hidden = false;
        void elements.viewer.offsetHeight;
        elements.viewer.classList.add('open');

        if (!wasOpen) document.body.style.overflow = 'hidden';
        elements.close?.focus();
    };

    const renderLetter = () => {
        const note = state.notes[state.index];
        if (!note) return;

        const type = typeLabel(note.type);
        const title = String(note.title || 'A note for you');

        elements.icon.textContent = typeIcon(note.type);
        elements.type.textContent = type;
        elements.title.textContent = title;

        if (note.date) {
            elements.date.hidden = false;
            elements.date.dateTime = String(note.date);
            elements.date.textContent = Utils.formatDate(note.date);
        } else {
            elements.date.hidden = true;
        }

        const image = note.image
            ? `<figure class="letter__figure">
                    <img src="${Utils.escapeHtml(note.image)}" alt="${Utils.escapeHtml(title)}" loading="lazy">
                    ${note.imageCaption ? `<figcaption>${Utils.escapeHtml(note.imageCaption)}</figcaption>` : ''}
                </figure>`
            : '';

        elements.body.innerHTML = `
            <div class="letter__text">${Utils.escapeHtml(String(note.text || ''))}</div>
            ${image}
        `;

        elements.author.textContent = `— ${initials(note.author || (typeof CONFIG !== 'undefined' && CONFIG.yourName))}`;

        elements.prev.disabled = state.index === 0;
        elements.next.disabled = state.index === state.notes.length - 1;
        elements.counter.textContent = `${state.index + 1} / ${state.notes.length}`;
    };

    const navigate = (direction) => {
        if (!state.open) return;

        const target = state.index + direction;
        if (target < 0 || target >= state.notes.length) return;

        state.index = target;
        renderLetter();
        elements.viewer.scrollTop = 0;
    };

    const close = () => {
        if (!elements.viewer || !state.open) return;

        state.open = false;
        elements.viewer.classList.remove('open');
        document.body.style.overflow = previousBodyOverflow;

        window.setTimeout(() => {
            if (state.open) return;
            elements.viewer.hidden = true;
            elements.body.innerHTML = '';
        }, 300);

        if (lastFocused instanceof HTMLElement) lastFocused.focus();
        lastFocused = null;
    };

    /* ---------- events ---------- */

    const bindEvents = () => {
        elements.close?.addEventListener('click', close);
        elements.prev?.addEventListener('click', () => navigate(-1));
        elements.next?.addEventListener('click', () => navigate(1));

        elements.viewer?.addEventListener('click', (event) => {
            if (event.target.classList.contains('note-viewer__backdrop')) close();
        });

        document.addEventListener('keydown', (event) => {
            if (!state.open) return;

            if (event.key === 'Escape') close();
            else if (event.key === 'ArrowLeft') navigate(-1);
            else if (event.key === 'ArrowRight') navigate(1);
        });

        let touchStartX = 0;
        elements.viewer?.addEventListener('touchstart', (event) => {
            touchStartX = event.touches[0].clientX;
        }, { passive: true });

        elements.viewer?.addEventListener('touchend', (event) => {
            if (!state.open) return;
            const diff = touchStartX - event.changedTouches[0].clientX;
            if (Math.abs(diff) > 60) navigate(diff > 0 ? 1 : -1);
        });
    };

    return { init, open, close };
})();

window.Notes = Notes;