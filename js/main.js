/* ========================================
   MAIN.JS — Configuration & initialization
   ======================================== */

const CONFIG = {
    partnerName: 'My Love',
    yourName: 'Me',
    unlockDate: '2026-12-05',
    ebookPath: 'ebooks/my-gift.epub',
    ebookTitle: 'Your Gift',

    notes: [
        {
            type: 'letter',
            title: 'A letter for you',
            date: '2026-12-05',
            text: `My dearest love,

Happy Birthday! 🎂

As I write this, my heart is so full. Today marks another year of you gracing this world with your presence, and I couldn't be more grateful that our paths crossed.

You're not just my partner — you're my best friend, my confidant, my safe place, and my greatest adventure. Every day with you feels like a gift I never knew I needed.

Thank you for:
• The way you laugh at my terrible jokes
• How you understand me even when I don't say a word
• Being my rock when things get tough
• Making ordinary moments feel magical

I love you more than words can express. Here's to another year of us — making memories, growing together, and loving each other fiercely.

Forever yours,
Your partner & best friend 💖`,
            image: null
        },
        {
            type: 'memory',
            title: 'Our favorite memory',
            date: '2024-02-14',
            text: `Remember our first date? 💕

I was so nervous, but you made everything feel so natural. We talked for hours, lost track of time, and I knew right then — this was different. This was special.

That night changed everything.`,
            image: null
        },
        {
            type: 'promise',
            title: 'My promise to you',
            date: '2026-12-05',
            text: `I promise to:
✨ Love you fiercely, every single day
✨ Listen with my whole heart
✨ Support your dreams like they're my own
✨ Make you laugh when you're sad
✨ Hold your hand through every storm
✨ Choose you, always and forever

You are my person. My always.`,
            image: null
        },
        {
            type: 'wish',
            title: 'Birthday wish',
            date: '2026-12-05',
            text: `On your special day, I wish for:
🌟 Endless reasons to smile
🌟 Dreams that come true
🌟 Moments of pure joy
🌟 Health and happiness
🌟 Our love growing deeper

You deserve the world, and I'll spend every day trying to give it to you.

Happy Birthday, my love! 🎂💖`,
            image: null
        }
    ]
};

(() => {
    'use strict';

    const EBOOK_PLACEHOLDER = 'ebooks/my-gift.epub';
    let initialized = false;

    const init = () => {
        if (initialized) return;
        initialized = true;

        document.title = `For ${CONFIG.partnerName} 💖 — Birthday scrapbook`;

        setupNotes();
        setupEbookViewer();

        document.addEventListener('scrapbook:unlocked', () => {
            console.log('🔓 Scrapbook unlocked!');
        });

        if (!CONFIG.ebookPath || CONFIG.ebookPath === EBOOK_PLACEHOLDER) {
            console.warn('📚 Ebook not set yet — place your .epub file in /ebooks and update CONFIG.ebookPath in js/main.js.');
        }

        console.log('💖 Birthday Scrapbook initialized!');
        console.log('📝 Edit js/main.js CONFIG to customize your scrapbook');
    };

    const setupNotes = () => {
        const notesGrid = document.getElementById('notesGrid');
        if (!notesGrid) return;

        notesGrid.innerHTML = CONFIG.notes.length > 0
            ? CONFIG.notes.map(createNoteCard).join('')
            : createEmptyNotesState();
    };

    const createNoteCard = (note, index) => {
        const type = String(note.type || 'letter');
        const title = String(note.title || '');
        const text = String(note.text || '');
        const date = note.date ? Utils.formatDate(note.date) : '';
        const imageHtml = note.image
            ? `<div class="note-card__image"><img src="${Utils.escapeHtml(note.image)}" alt="${Utils.escapeHtml(title)}" loading="lazy"></div>`
            : '';

        return `
            <article class="note-card note-card--${Utils.escapeHtml(type)}" data-note-index="${index}">
                <div class="note-card__type">
                    <span class="note-card__type-icon">${getTypeIcon(type)}</span>
                    <span>${capitalize(type)}</span>
                </div>
                ${title ? `<h3 class="note-card__title">${Utils.escapeHtml(title)}</h3>` : ''}
                ${date ? `<time class="note-card__date" datetime="${Utils.escapeHtml(note.date)}">${date}</time>` : ''}
                <div class="note-card__text">${Utils.escapeHtml(text)}</div>
                ${imageHtml}
                <div class="note-card__author">— ${Utils.escapeHtml(CONFIG.yourName)}</div>
            </article>
        `;
    };

    const getTypeIcon = (type) => {
        const icons = { letter: '✉️', memory: '📸', promise: '🤝', wish: '⭐' };
        return icons[type] || '💖';
    };

    const capitalize = (value) => value.charAt(0).toUpperCase() + value.slice(1);

    const createEmptyNotesState = () => `
        <div class="notes-empty" role="status">
            <div class="notes-empty__icon">💌</div>
            <h3>No notes yet</h3>
            <p>Edit <strong>js/main.js</strong> → <code>CONFIG.notes</code> to add your birthday wishes.</p>
        </div>
    `;

    const setupEbookViewer = () => {
        const link = document.getElementById('ebookLink');
        if (!link) return;

        // Initialize the epub viewer with the configured ebook path
        EpubViewer.init(CONFIG.ebookPath, CONFIG.ebookTitle || 'Your Gift');

        if (!CONFIG.ebookPath || CONFIG.ebookPath === EBOOK_PLACEHOLDER) {
            link.href = '#';
            link.setAttribute('aria-disabled', 'true');
            link.classList.add('gift-card__btn--pending');
            link.textContent = 'Ebook coming soon 📚';
            link.addEventListener('click', (event) => {
                event.preventDefault();
                const status = document.getElementById('giftStatus');
                if (!status) return;
                status.hidden = false;
                status.textContent = 'Add your .epub file to /ebooks and set CONFIG.ebookPath in js/main.js.';
            });
            return;
        }

        link.href = '#';
        link.addEventListener('click', (event) => {
            event.preventDefault();
            EpubViewer.open();
        });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.forceUnlock = () => {
        if (window.LockScreen) window.LockScreen.unlock();
    };
})();
