/* ========================================
   NOTES.JS — Stacked note deck + letter reader
   Notes are loaded from notes/note1.txt … note4.txt.
   Write your notes there — see notes/HOW-TO-WRITE.txt.
   CONFIG.notes (js/main.js) is only a fallback if a file can't be read.
   ======================================== */

const Notes = (() => {
    'use strict';

    const TYPE_ICONS = { letter: '✉️', memory: '📸', promise: '🤝', wish: '⭐' };
    const EXCERPT_LENGTH = 96;
    const NOTE_FILES = ['notes/note1.txt', 'notes/note2.txt', 'notes/note3.txt', 'notes/note4.txt'];
    const HEADER_KEYS = ['type', 'title', 'date', 'image', 'imagecaption', 'caption', 'author'];
    const VISIBLE_LAYERS = 3;      // cards stacked behind the front one

    const state = {
        notes: [],
        index: 0,      // front card of the deck
        readIndex: 0,  // note currently open in the reader
        open: false    // reader open
    };

    let elements = {};
    let cards = [];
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
        state.index = 0;
        state.readIndex = 0;
        renderDeck();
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

    /* ---------- helpers ---------- */

    const cacheElements = () => {
        elements = {
            deck: document.getElementById('notesDeck'),
            counter: document.getElementById('noteDeckCounter'),
            prev: document.getElementById('noteDeckPrev'),
            next: document.getElementById('noteDeckNext'),
            viewer: document.getElementById('noteViewer'),
            icon: document.getElementById('letterIcon'),
            type: document.getElementById('letterType'),
            title: document.getElementById('letterTitle'),
            date: document.getElementById('letterDate'),
            body: document.getElementById('letterBody'),
            author: document.getElementById('letterAuthor'),
            close: document.getElementById('letterClose'),
            prevNote: document.getElementById('letterPrev'),
            nextNote: document.getElementById('letterNext'),
            noteCounter: document.getElementById('letterCounter')
        };
    };

    const capitalize = (value) => value.charAt(0).toUpperCase() + value.slice(1);

    const typeLabel = (type) => capitalize(String(type || 'letter'));
    const typeIcon = (type) => TYPE_ICONS[String(type || 'letter')] || '💖';

    const excerpt = (text) => {
        const flat = String(text || '').replace(/\s+/g, ' ').trim();
        return flat.length > EXCERPT_LENGTH
            ? `${flat.slice(0, EXCERPT_LENGTH).trimEnd()}…`
            : flat;
    };

    const signName = (note) => {
        const author = note.author || (typeof CONFIG !== 'undefined' && CONFIG.yourName) || 'Me';
        return `— ${author}`;
    };

    /* ---------- the deck ---------- */

    const renderDeck = () => {
        if (!elements.deck) return;

        if (!state.notes.length) {
            elements.deck.innerHTML = `
                <div class="notes-empty" role="status">
                    <div class="notes-empty__icon">💌</div>
                    <h3>No notes yet</h3>
                    <p>Write them in the <code>notes/</code> folder — see <code>HOW-TO-WRITE.txt</code>.</p>
                </div>
            `;
            cards = [];
            updateControls();
            return;
        }

        elements.deck.innerHTML = state.notes.map((note, index) => `
            <article class="note-card note-card--${Utils.escapeHtml(String(note.type || 'letter'))}"
                     data-note-index="${index}" role="button" tabindex="-1"
                     aria-label="Open note: ${Utils.escapeHtml(String(note.title || 'A note for you'))}">
                <div class="note-card__type">
                    <span class="note-card__type-icon">${typeIcon(note.type)}</span>
                    <span>${Utils.escapeHtml(typeLabel(note.type))}</span>
                </div>
                <h3 class="note-card__title">${Utils.escapeHtml(String(note.title || 'A note for you'))}</h3>
                ${note.date ? `<time class="note-card__date" datetime="${Utils.escapeHtml(String(note.date))}">${Utils.formatDate(note.date)}</time>` : ''}
                <p class="note-card__excerpt">${Utils.escapeHtml(excerpt(note.text))}</p>
                <div class="note-card__footer">
                    <span class="note-card__author">${Utils.escapeHtml(signName(note))}</span>
                    <span class="note-card__cta">Read it <span aria-hidden="true">→</span></span>
                </div>
            </article>
        `).join('');

        cards = Array.from(elements.deck.querySelectorAll('.note-card'));
        cards.forEach((card, index) => {
            card.addEventListener('click', () => {
                if (index !== state.index) return;    // only the front card is live
                open(index);
            });
            card.addEventListener('keydown', (event) => {
                if (index !== state.index) return;
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                open(index);
            });
        });

        layoutDeck(false);

        // the deck arrives after the notes are fetched — let the reveal observer see it
        if (window.Reveal) window.Reveal.refresh();
    };

    /* Places every card: front, the ones stacked behind it, and the ones already swiped away */
    const layoutDeck = (animate = true) => {
        if (!cards.length) return;

        cards.forEach((card, index) => {
            const depth = index - state.index;

            card.classList.toggle('is-top', depth === 0);
            card.classList.toggle('is-sent', depth < 0);
            card.setAttribute('aria-hidden', depth === 0 ? 'false' : 'true');
            card.tabIndex = depth === 0 ? 0 : -1;

            if (depth < 0) {
                card.style.zIndex = '10';
                card.style.opacity = '0';
                card.style.transform = 'translateX(135%) rotate(18deg) scale(0.9)';
                card.style.pointerEvents = 'none';
                return;
            }

            const layer = Math.min(depth, VISIBLE_LAYERS);
            const tilt = layer % 2 === 1 ? 2.2 : -2.2;

            card.style.zIndex = String(100 - layer);
            card.style.opacity = layer >= VISIBLE_LAYERS ? '0' : String(1 - layer * 0.14);
            card.style.transform = layer === 0
                ? 'translateY(0) translateX(0) scale(1) rotate(0deg)'
                : `translateY(${layer * 22}px) translateX(${layer * (layer % 2 ? 6 : -6)}px) scale(${1 - layer * 0.05}) rotate(${tilt}deg)`;
            card.style.pointerEvents = layer === 0 ? 'auto' : 'none';

            if (!animate) card.classList.add('no-anim');
        });

        if (!animate) {
            // let one frame paint, then allow transitions again
            requestAnimationFrame(() => {
                cards.forEach((card) => card.classList.remove('no-anim'));
            });
        }

        updateControls();
    };

    const moveDeck = (direction) => {
        const target = state.index + direction;
        if (target < 0 || target >= state.notes.length) return;

        state.index = target;
        layoutDeck(true);
    };

    const updateControls = () => {
        if (elements.counter) {
            elements.counter.textContent = state.notes.length
                ? `${state.index + 1} / ${state.notes.length}`
                : '0 / 0';
        }
        if (elements.prev) elements.prev.disabled = state.index <= 0;
        if (elements.next) elements.next.disabled = state.index >= state.notes.length - 1;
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

        state.readIndex = safeIndex;
        state.open = true;
        renderLetter();

        elements.viewer.hidden = false;
        void elements.viewer.offsetHeight;
        elements.viewer.classList.add('open');

        if (!wasOpen) document.body.style.overflow = 'hidden';
        elements.close?.focus();
    };

    const renderLetter = () => {
        const note = state.notes[state.readIndex];
        if (!note) return;

        const title = String(note.title || 'A note for you');

        elements.icon.textContent = typeIcon(note.type);
        elements.type.textContent = typeLabel(note.type);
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

        elements.author.textContent = signName(note);

        elements.prevNote.disabled = state.readIndex === 0;
        elements.nextNote.disabled = state.readIndex === state.notes.length - 1;
        elements.noteCounter.textContent = `${state.readIndex + 1} / ${state.notes.length}`;
    };

    const navigateReader = (direction) => {
        if (!state.open) return;

        const target = state.readIndex + direction;
        if (target < 0 || target >= state.notes.length) return;

        state.readIndex = target;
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

        // the deck front card becomes whatever they finished reading
        state.index = state.readIndex;
        layoutDeck(true);

        if (lastFocused instanceof HTMLElement) lastFocused.focus();
        lastFocused = null;
    };

    /* ---------- events ---------- */

    const bindEvents = () => {
        elements.close?.addEventListener('click', close);
        elements.prevNote?.addEventListener('click', () => navigateReader(-1));
        elements.nextNote?.addEventListener('click', () => navigateReader(1));

        elements.prev?.addEventListener('click', () => moveDeck(-1));
        elements.next?.addEventListener('click', () => moveDeck(1));

        elements.viewer?.addEventListener('click', (event) => {
            if (event.target.classList.contains('note-viewer__backdrop')) close();
        });

        document.addEventListener('keydown', (event) => {
            if (state.open) {
                if (event.key === 'Escape') close();
                else if (event.key === 'ArrowLeft') navigateReader(-1);
                else if (event.key === 'ArrowRight') navigateReader(1);
                return;
            }

            // deck navigation when the reader is closed
            if (event.key === 'ArrowLeft') moveDeck(-1);
            else if (event.key === 'ArrowRight') moveDeck(1);
        });

        // swipe the deck on touch devices
        let touchStartX = 0;
        let touchStartY = 0;

        elements.deck?.addEventListener('touchstart', (event) => {
            touchStartX = event.touches[0].clientX;
            touchStartY = event.touches[0].clientY;
        }, { passive: true });

        elements.deck?.addEventListener('touchend', (event) => {
            if (state.open) return;
            const touch = event.changedTouches[0];
            const dx = touchStartX - touch.clientX;
            const dy = touchStartY - touch.clientY;
            if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx)) return;   // ignore vertical scrolls
            moveDeck(dx > 0 ? 1 : -1);
        });
    };

    return { init, open, close };
})();

window.Notes = Notes;