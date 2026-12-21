# Photo notes

**+ Photo note** opens a separate draft. Take a picture on a phone or choose one
JPEG or PNG (up to 15 MiB). Press **Read text** for an English transcription,
compare the result with the picture, fix it, then **Save as new note**. For a two-page spread, use **Read from → Left page** or **Right page** to read one half at a time. Leave
uncertain words as `[unclear]`. If reading is unavailable or inaccurate, type
or paste text without leaving the photo. Clear print and separated block
letters are the initial target, not reliable cursive or complex page layouts.
PDF imports and bulk processing are outside this release.

Until that final save, nothing is added to the notebook. The approved text
becomes the first saved source version, suitable for Margins and Return
Threads. GOATnote saves only the transcription, the image filename and, when
available, a SHA-256 fingerprint of the original bytes. It does not store
the photo, unreviewed machine text, or EXIF fields. Keep the original image
separately. Notes and backups are not encrypted by this app.

## Run the reader

```sh
npm ci --ignore-scripts
npm run build:photo
python -m http.server --bind 127.0.0.1 --directory dist 8000
```

Open http://127.0.0.1:8000. You can also serve `dist/` on a trusted HTTPS
origin for phones. The built directory includes the English model, worker and
WebAssembly files. Only shell/model files are fetched from that origin; the
selected photo is processed in the browser and never sent to the server. When
served locally, the built bundle works without an internet connection. The
current app-shell cache **does not** guarantee that the reader is available
when an HTTPS host is unreachable. Opening bare `index.html` still allows
photo preview and manual transcription. Export a backup before switching origins.

The capture design and original-byte fingerprint reuse the approach in
[GrO's Field Scout](https://github.com/the-static-collective/GrO/blob/b56b1abd3e2e29b90ad26c72fde6554083e600f6/apps/field-scout/scout-core.mjs).
Field Scout does not do handwriting OCR. This build uses the pinned
[Tesseract.js](https://github.com/naptha/tesseract.js/tree/v6.0.1) worker and
local English model; no Drive credentials, AI service or API key are involved.

## Test

`npm test` runs the notebook smoke tests. `npm run test:photo` runs a synthetic
printed page through the real OCR and Save flow in mobile-sized Chrome, with
off-origin network requests blocked and checked. Set `CHROME_BIN` if Chrome is
not installed at `/usr/bin/google-chrome`. Build `dist/` first.
