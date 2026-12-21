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

## Check an individual line

After **Read text**, tap a recognized line to see a padded crop from the original
photo. The review shows low reader scores as suggestions, not proof. Fix the
line and choose **Apply line correction**, or choose **Mark line [unclear]**.
These update only the unsaved transcription. Nothing enters the notebook
until **Save as new note**.

The browser uses [Tesseract.js's structured line boxes](https://github.com/naptha/tesseract.js/blob/v6.0.1/docs/api.md)
from the existing read and converts them back into original photo coordinates,
including when reading the right half or resizing a large image. It borrows the
source-crop idea from [MOTIF FIELD-008](https://github.com/the-static-collective/MOTIF/blob/52a6f6ee920413713a1b6f8d7e92b06e2aa8d3de/experiments/field008/reinspect.py).
It does not use a second model or claim to recognize more words. The OCR can
miss a line entirely, so compare with the full photo as well. If the reader's
line order disagrees with its transcript, or you edit the full transcript
directly, the source crops remain viewable but can no longer replace text.

## Rotate, retry, and keep what you checked

If a photo opens sideways, use **Rotate left** or **Rotate right** before
reviewing lines. GOATnote keeps the original photo fingerprint; the rotation
only changes the preview and reading coordinates. Once you confirm a line,
page rereads and rotation are disabled for this draft so they cannot erase a
reviewed correction.

Open **Try reading just this line again** under an unchecked line. The
witness refuses a crop that overlaps another detected line, a stale text
anchor, or a retry that returns no usable single line. It passes the
original-pixel crop (not the padded human preview) to Tesseract in single-line
mode. You can choose original ink or gentle contrast. The result is a
proposal; you can take it, edit manually, or leave `[unclear]`. Agreement
does not prove what the ink says, and overlap checks cannot account for lines
the first reader missed. The flow borrows the protected human anchors and
bounded retries from [Haunted Toaster's Listener](https://github.com/the-static-collective/the-haunted-toaster/blob/3652c2a96b6b287cda316d1c92daadf7c7417eaf/src/full-measure/src/align/anchor-guided.cjs).

**Suggested first** starts with original ink. If you explicitly use a second
reading and then save the note, GOATnote adds at most one tally per method for
that note. At least two contrast tallies and a lead over original are required
before contrast is tried first. Cancelled drafts, unchecked guesses, manual
edits and `[unclear]` do not teach it. The tally stores no text, image, or
model training data, stays in this browser notebook, and can be cleared with
**Forget reader preference**. It is not included in backups and is cleared when you successfully replace the notebook from a backup. Manual method selection always overrides it.
This is a workflow preference, not evidence of improved handwriting accuracy.
TrOCR is not bundled.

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
