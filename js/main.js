/* ========================================
   MAIN.JS — Configuration & initialization
   ======================================== */

const CONFIG = {
    partnerName: 'Ritu',
    yourName: 'Your Golu',
    unlockDate: '2026-12-05',
    ebookLink: 'https://drive.google.com/file/d/1z2VYh76lMFUTvb8d9oAUR45z7DnwVCmB/view?usp=sharing',

    /* ===== Notes — shown as cards, opened as full-screen letters =====
       fields: type (letter | memory | promise | wish), title, date, text,
               image + imageCaption (optional), author (optional)          */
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
            title: 'Our favourite moment',
            date: '2025-08-03',
            text: `সত্যি বলছি জীবনেও ভুলব না এই দিনটার কথা,
Maybe তুই যদি আমার birthday treat এর প্ল্যান না করতিস then, you and I would be stranger....
And thank youuuuuuuu আমার সাথে যেতে না করিস নি বলাে।
বাড়িতে এসে cobfusion e ছিলাম বরং বলা ভালো যে একটু ভয়ও পাচ্ছিলাম যদি আবারও সব এক রকম হয়ে যায়।
যদি আবারও হার্ট করে ফেলি।।

যাই হোক এত দিনে তুই আমার confusion clear করে ফেলেছিস, you are the perfect person for me. But এটা জানি না যে আমি perfect কিনা বা আমি তকে ঠিক কতটা সুখে রাখতে পারি।


Date: unknown

Date টা আমার ঠিক মনে নেই but তোকে যে নূপুর টা দিয়েছিলাম ওই দিনটাও আমি কখনও ভুলব না। আমার কাউকে দেওয়া প্রথম এত সুন্দর gift. আর তোর reaction আমার সব থেকে প্রিয় reaction......

Love you মিঠাই ❤️‍🩹❤️‍🩹`,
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

    const EBOOK_PLACEHOLDER = 'https://drive.google.com/your-ebook-link-here';
    let initialized = false;

    const init = () => {
        if (initialized) return;
        initialized = true;

        document.title = `For ${CONFIG.partnerName} 💖 — Birthday scrapbook`;

        // Notes (cards + full-screen letter reader) live in js/notes.js
        if (window.Notes) window.Notes.init(CONFIG.notes);

        setupEbookLink();

        document.addEventListener('scrapbook:unlocked', () => {
            console.log('🔓 Scrapbook unlocked!');
        });

        if (CONFIG.ebookLink === EBOOK_PLACEHOLDER) {
            console.warn('📚 Gift link not set yet — update CONFIG.ebookLink in js/main.js.');
        }

        console.log('💖 Birthday Scrapbook initialized!');
        console.log('📝 Edit js/main.js CONFIG to customize your scrapbook');
    };

    const setupEbookLink = () => {
        const link = document.getElementById('ebookLink');
        if (!link) return;

        if (!CONFIG.ebookLink || CONFIG.ebookLink === EBOOK_PLACEHOLDER) {
            link.href = '#';
            link.setAttribute('aria-disabled', 'true');
            link.classList.add('gift-card__btn--pending');
            link.textContent = 'Gift link coming soon 🎁';
            link.addEventListener('click', (event) => {
                event.preventDefault();
                const status = document.getElementById('giftStatus');
                if (!status) return;
                status.hidden = false;
                status.textContent = 'Add your Google Drive link to CONFIG.ebookLink in js/main.js.';
            });
            return;
        }

        link.href = CONFIG.ebookLink;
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
