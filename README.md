# Unline

**Unline** is a free, minimalist, open-source **RSVP (Rapid Serial Visual Presentation) speed reader** built as an offline-first Progressive Web App. Use it directly in your browser or install it like a native app on iPhone, Android, macOS, Windows, and Linux.

**[Open Unline](https://ivanwithsuccess.github.io/Unline/)** · **[Project Overview](https://ivanwithsuccess.github.io/Unline/about.html)**

---

## Privacy & Security

- **Zero data collection** — no analytics, no telemetry, no ads, no third-party trackers, and no accounts required.
- **100% local processing** — all books, pasted articles, covers, bookmarks, notes, settings, and reading progress stay strictly on your device (`IndexedDB` and `localStorage`). Files are never uploaded to any server.
- **Offline-first PWA** — after the first visit, Unline works completely offline, including on flights or commutes.
- **Open source (MIT)** — transparent client-side codebase built and deployed directly via GitHub Actions.

---

## Features

- **Focal ORP Reticle & Blank Reading Canvas** — each word's Optimal Recognition Point (ORP) stays locked to the exact center axis so your eyes stop jumping across lines. Controls fade out during playback, and tapping anywhere on the screen pauses immediately.
- **Full-Screen Speed Calibration & Personal Presets** — a smooth, gentle ramp-up speed test with automatic reaction-overshoot compensation calculates your sustainable comfort pace and builds 4 tailored presets (*Deep*, *Comfort*, *Fast*, *Sprint*).
- **Adaptive Reading Rhythm** — 80 to 1200 WPM, 1 / 2 / 3 words per flash, automatic micro-pauses on punctuation, paragraph breaks, and long words, plus a gentle warm-up after every pause.
- **Word-Locked Focus Beat (Optional Audio)** — built-in offline Web Audio synthesizer with 4 subtle modes (*Soft pulse*, *Lo-Fi beat*, *Cadence tap*, *Focus drone*) synchronized 1:1 with each word transition and your live WPM. Disabled by default.
- **Client-Side Book & Document Formats** — `PDF` (lazy-loaded offline PDF.js engine with paragraph reconstruction, de-hyphenation, and outline chapters), `DOCX` (Microsoft Word with heading detection and metadata), `EPUB` (including Calibre layouts, covers, and tables of contents), `FB2`, `FB2.ZIP` / `ZIP` (including `Windows-1251` encodings), `TXT`, `Markdown`, `HTML`, `RTF`, and direct text paste.
- **Pause Bookmarks & Navigation** — drop a bookmark at any pause (`B` or the dock button) with automatic surrounding text context, scrubber markers, and editable notes; jump between chapters, rewind 10 words, or step sentence by sentence.
- **Themes, Typography & 8 Languages** — *Dark*, pure *AMOLED*, *Light*, and *Sepia* themes; *Sans*, *Serif*, and *Mono* typefaces; customizable word size and reticle accent with instant per-parameter and per-section resets; full UI, calibration, and landing page support in **English, Русский, Українська, Español, Deutsch, Français, Português, and Polski**.
- **Seamless Automatic Updates** — fresh releases install automatically on idle or pause while preserving your entire library, bookmarks, settings, and reading position.

---

## Installing as an App (PWA)

- **iPhone / iPad (Safari):** open [Unline](https://ivanwithsuccess.github.io/Unline/) → tap **Share** → **Add to Home Screen**.
- **Android / Desktop (Chrome, Edge):** open [Unline](https://ivanwithsuccess.github.io/Unline/) and click the **Install** button in the top bar (or use the browser install icon).

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `Space` | Play / Pause |
| `↑` / `↓` | Adjust pace ±25 WPM |
| `←` / `→` | Skip ±10 words (`Shift` for ±50 words) |
| `[` / `]` or `R` | Previous / next sentence |
| `B` | Toggle bookmark at current pause |
| `M` | Toggle focus beat audio |
| `L` | Open library & file import |
| `T` | Open contents & bookmarks |
| `S` | Open settings |
| `F` | Toggle fullscreen |

---

## Local Development

```bash
npm install
npm run dev
```

Run tests and build the production PWA:

```bash
npm test
npm run build
npm run preview
```

## Deploying to GitHub Pages

Automated deployment is configured in [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). In your repository go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.

## License

[MIT](LICENSE)
