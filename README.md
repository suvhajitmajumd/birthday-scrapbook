# 💖 Birthday Scrapbook for My Partner & Best Friend

A beautiful, aesthetic birthday website that unlocks on **December 5th, 2026** with a vinyl music player, photo gallery, heartfelt notes, and a special ebook gift.

## 🌟 Features

- **🔒 Lock Screen** - Countdown timer until Dec 5, 2026 with floating hearts & particles
- **🎵 Vinyl Music Player** - Animated vinyl record with playlist (add your own songs!)
- **📸 Photo Gallery** - Masonry grid with lightbox preview (up to 8+ photos)
- **💌 Birthday Notes** - Write each note in a plain `.txt` file — the page loads them, no code needed
- **📚 Ebook Gift** - Link to your Google Drive ebook
- **🎨 Aesthetic Design** - Magenta, Baby Pink & Royal Blue color palette
- **📱 Fully Responsive** - Works beautifully on mobile & desktop
- **♿ Accessible** - Semantic HTML, keyboard navigation, screen reader support

## 📁 Project Structure

```
birthday-scrapbook/
├── index.html              # Main HTML file
├── README.md               # This file
├── css/
│   ├── design.css          # Tokens, base, typography
│   ├── components.css      # Gallery, notes, gift, lightbox, music, EPUB viewer
│   └── lock.css            # Lock screen, dev access, animations
├── js/
│   ├── utils.js            # Utility functions
│   ├── music-player.js     # Music player logic
│   ├── gallery.js          # Gallery & lightbox logic
│   ├── notes.js            # Note cards + letter reader
│   ├── lock-screen.js      # Countdown & unlock logic
│   └── main.js             # Main config & initialization
├── notes/
│   ├── note1.txt … note4.txt   # ← write your notes here (see HOW-TO-WRITE.txt)
│   └── HOW-TO-WRITE.txt        # The txt note format
├── images/
│   ├── manifest.json       # Photo gallery configuration
│   └── (add your photos here)
└── music/
    ├── manifest.json       # Music playlist configuration
    └── (add your .mp3 files here)
```

## 🚀 Quick Start

### 1. Open in Browser
Simply open `index.html` in any modern browser. No server required for basic viewing!

### 2. For Full Functionality (Music + Auto-image scanning)
Use a local server:
```bash
# Python 3
python -m http.server 8000

# Node.js
npx serve

# PHP
php -S localhost:8000
```
Then open `http://localhost:8000`

## ✏️ Customization Guide

### 🎵 Add Music to Lock Screen Player
1. Place `.mp3` files in the `/music` folder
2. Edit `music/manifest.json`:
```json
{
  "tracks": [
    {
      "title": "Our Song",
      "artist": "Artist Name",
      "src": "music/our-song.mp3",
      "duration": 240
    }
  ]
}
```
3. Refresh the page

### 📸 Add Photos to Gallery
1. Place images in `/images` folder (JPG, PNG, WebP)
2. **Recommended**: Create thumbnails (400x500px) for faster loading
3. Edit `images/manifest.json`:
```json
{
  "images": [
    {
      "src": "images/photo1.jpg",
      "thumb": "images/photo1-thumb.jpg",
      "title": "Our First Date",
      "date": "2024-02-14",
      "caption": "Where it all began 💕"
    }
  ]
}
```
4. Refresh the page

### 💌 Write Birthday Notes

Each note is a plain text file — **`notes/note1.txt` … `notes/note4.txt`**.
Open one, replace the words with your own, save, refresh the page. No code needed.

```
Type: letter
Title: A letter for you
Date: 2026-12-05

My dearest love,

Happy Birthday! 🎂

Write as many paragraphs as you like —
a blank line makes a new one.
```

**Header options** (all optional):

| Header | What it does |
|--------|--------------|
| `Type: letter` | `letter` 💌 \| `memory` 📸 \| `promise` 🤝 \| `wish` ⭐ — icon + card colour |
| `Title: A letter for you` | The note's name |
| `Date: 2026-12-05` | Shown as "December 5, 2026" |
| `Image: images/photo.jpg` | Adds a photo inside the letter |
| `Caption: us, last December` | Caption under that photo |
| `Author: Your Golu` | Signs the letter (defaults to `CONFIG.yourName`) |

Everything below the blank line is the note. Line breaks are kept exactly as you
type them, so a blank line = new paragraph and a normal break = new line.
Emoji are welcome; HTML tags would show up as literal text, so don't use them.

The `notes/HOW-TO-WRITE.txt` file contains the same guide, next to the notes.

> If a txt file is missing or unreadable, that note is skipped — nothing else breaks.
> The old `CONFIG.notes` array in `js/main.js` is kept only as a fallback.

### 📖 Add Your Ebook Gift

Place your `.epub` file in the `/ebooks` folder and set its path in `js/main.js`:

```javascript
const CONFIG = {
    ebookPath: 'ebooks/your-gift.epub',
    ebookTitle: 'Your Gift Title',
    // ...
};
```

When your partner clicks **"Read your gift 📖"** on the gift card, a built-in EPUB reader (powered by [epub.js](https://github.com/futurepress/epub.js)) opens right in the scrapbook — no Google Drive link needed.

**How to create an EPUB file:**
- **Word / Pages / Google Docs**: File → Download → EPUB Publication (.epub)
- **Calibre** (free): Convert any book or PDF to EPUB format
- **Sigil** (free): Dedicated EPUB editor for writing your own

Keep the file under ~20 MB for smooth loading on mobile phones.

### 🎨 Change Colors
Edit CSS variables in `css/design.css`:
```css
:root {
  --color-accent: #D63384;   /* Magenta — primary actions only */
  --color-secondary: #2E3B8C; /* Royal blue — emphasis, secondary */
  --color-base: #FAF0F5;     /* Baby pink — background */
  --color-base-inverse: #2D1B2E; /* Deep plum — text on light */
  --color-muted: #8C7A8C;    /* Dusty mauve — secondary text */
  --color-border: #E8D4DD;   /* Soft pink border */
  /* ... more variables */
}
```

### 👤 Personalize Names & Dates
Edit `CONFIG` in `js/main.js`:
```javascript
const CONFIG = {
  partnerName: 'Your Partner\'s Name',
  yourName: 'Your Name',
  anniversaryDate: '2024-02-14',
  unlockDate: '2026-12-05',
  // ...
}
```

## 🔓 Testing Before December 5th

### Force Unlock (for testing)
Open browser console (F12) and run:
```javascript
forceUnlock()
```

### Or Temporarily Change Date
In `js/lock-screen.js`, change:
```javascript
const UNLOCK_DATE = new Date('2020-01-01T00:00:00').getTime(); // Past date = unlocked
```

## 🌐 Deployment

### GitHub Pages (Free)
1. Create GitHub repo
2. Push this folder
3. Settings → Pages → Deploy from main branch
4. Your site: `https://username.github.io/repo-name`

### Netlify (Free)
1. Drag folder to netlify.com/drop
2. Instant deploy!

### Vercel (Free)
1. Install Vercel CLI: `npm i -g vercel`
2. Run `vercel` in project folder

## 🎯 Browser Support

- Chrome 80+
- Firefox 75+
- Safari 14+
- Edge 80+
- Mobile browsers (iOS Safari, Chrome Android)

## 📝 Notes

- **Music autoplay**: Browsers block autoplay. User must interact first (click play button).
- **Local files**: Some features need a local server (CORS policy).
- **Images**: Optimize photos (WebP, <500KB) for best performance.
- **Manifest files**: Must be valid JSON (no trailing commas!).

## 💡 Pro Tips

1. **Create thumbnails** for gallery images - much faster loading!
2. **Compress music** to 128kbps MP3 - good quality, small size.
3. **Test on mobile** - the design is mobile-first.
4. **Use browser dev tools** (F12) to debug any issues.
5. **Check console** for helpful logs and the `generateManifests()` helper.

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Music won't play | Check file paths in manifest.json; use local server |
| Images not showing | Check paths; ensure manifest.json is valid JSON |
| Lock screen won't unlock | Check date in lock-screen.js; try forceUnlock() |
| Styles look wrong | Clear browser cache (Ctrl+Shift+R) |
| Console errors | Check file paths & JSON syntax |

## 💖 Made with Love

This scrapbook is for someone special. Every line of code, every animation, every color choice — made thinking of you.

---

**Need help?** Check the browser console (F12) for logs, or modify the code — it's organized and commented for easy customization!

Happy Birthday to your partner! 🎂💖