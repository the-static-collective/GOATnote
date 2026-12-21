# GOATnote

**The writing stays. The margins grow.**

GOATnote is an offline-first, source-preserving notebook for free writing, notes in the margins, and **Identity Carry**: using writing to maintain, develop, protect, and carry identity without fixing a person into any one account of themselves.

## Run it

Open [index.html](index.html) in a modern browser. No build, account, API key, or AI service is required. This is an early browser prototype, **not yet a secure or production-grade archive**.

**Android / installable app:** To host it, enable GitHub Pages for this repository in **Settings → Pages**, choosing deployment from `main` and the repository root (if that option is available). Once Pages publishes its URL, open that HTTPS URL in your mobile browser and use the browser's **Add to Home screen / Install app** option where supported. The service worker caches only the app shell for offline launches after a successful first visit; note content remains in that browser's local storage. A downloaded `index.html` can also be opened locally, but install/offline-worker features require a supported hosted origin. Do not assume GitHub Pages is already enabled or that local-file and hosted versions share note storage.

- **+ Note** opens a blank page; **Today** reopens or creates one daily page for your device's local date.
- **+ Identity Carry** creates an optional guided page. Ordinary writing does not need to follow its prompts.
- Select text in the editor and choose **+ Margin** to attach witness, question, interpretation, correction, carry, or connection beside an exact saved source version. No selection creates a whole-note margin.
- **+ Open a Return Thread** attaches an optional reflection, open question, or carry entry to a saved source version. **Return to thread** appends later contributions without editing the original source or earlier entries. **View original source** opens the exact frozen text in read-only mode.
- **Save version** records a read-only snapshot. You can add margins to past versions without editing their text.
- A margin's **View source** shows its original snapshot. **Find in current draft** highlights a *possible* unique exact-text match; it does not rebind or claim the two occurrences are the same.
- Search matches titles, current drafts, margin text, quoted anchors, and Return Thread contributions.
- Export a **JSON backup** and test importing a copy before relying on the notebook. Import **replaces** the current notebook after confirmation.
- **Export note · .md** produces a human-readable copy of the selected note, current draft, source versions, version-bound margins, and Return Threads. Markdown export is **not** a restorable notebook backup.

Keyboard: Ctrl/Cmd+S saves a version; Ctrl/Cmd+Alt+M opens a margin; Ctrl/Cmd+Alt+N creates a note; Ctrl/Cmd+Alt+D opens Today.

## Photo notes

Use **+ Photo note** to take or open a single page, review the transcription, and save it as a new note. The local English reader is optional; [build the photo-reading bundle](docs/photo-notes.md) for automatic text recognition. You can still preview and type or paste without the bundle. No photo is uploaded or stored in the notebook.

## Data and safety

The current version stores plain-text content in this browser's `localStorage`. There is no account, cloud sync, server, encryption, or automatic off-device backup. Browser clearing, private browsing, device failure, storage exhaustion, or opening the app under another origin may make notes unavailable. **Keep regular exported backups somewhere you control. Do not treat this build as secure storage for sensitive testimony or private identity records.** Do not put private notes into the public repository.

The app makes no inference about a person's identity and contains no AI reader. Any future AI integration must be opt-in, explicitly scoped by note/passage, and must never silently promote an interpretation into source or authority.

## Source contract

1. A saved source version is immutable through the editor.
2. Every margin points to the version it was made against, with an optional exact passage quote and character offsets.
3. A margin is a later, attributable contribution, **not** an edit to or proof of the source.
4. Possible text matches across versions are suggestions only; absent or ambiguous matches must remain unresolved.
5. Event time, recording time, editorial order, and known-at time must not be silently equated.
6. The writer controls disclosure; preserving a private source does not authorize publication.

See [Return Thread 001](docs/RETURN-THREAD-001.md) for source-bound re-entry, [Identity Carry](docs/IDENTITY-CARRY.md) for the writing practice and [Architecture](docs/ARCHITECTURE.md) for data model and known limitations.

## Direction

Next engineering priority is durable, recoverable local storage (IndexedDB + migration and tested restore), mobile navigation and accessibility, anchored-margin replay with explicit ambiguity, privacy/export controls, and automated browser tests. See issues for executable slices.