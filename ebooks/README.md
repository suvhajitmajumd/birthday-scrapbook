# Ebooks folder

Place your gift `.epub` file here, then update `js/main.js`:

```js
const CONFIG = {
    ebookPath: 'ebooks/your-gift.epub',
    ebookTitle: 'Your Gift Title',
    // ...
};
```

The built-in EPUB reader (powered by [epub.js](https://github.com/futurepress/epub.js)) opens when your partner clicks **"Read your gift 📖"** — no Google Drive link needed.

## How to get an EPUB file

- **Export from Word/Pages/Google Docs**: File → Download → EPUB publication (.epub)
- **Calibre**: Convert any book/PDF to EPUB format (free, cross-platform)
- **Write your own**: Use tools like Sigil, Calibre's editor, or Pandoc

Keep the file under ~20 MB for smooth loading on mobile.
