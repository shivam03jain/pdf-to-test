# Upload PDF and render pages (#2)

> Status: built and verified 2026-12-17. The user tested it and reported that it works. Scope and decisions approved by the user.

## Summary
Pick a PDF and turn each page into a JPEG in the browser. The pages are shown on screen and kept in memory for #3. No AI calls.

```mermaid
flowchart LR
    K[keyState.value set] --> P[Choose PDF]
    P --> R[renderPages<br/>pdf.js, page by page]
    R -->|not a PDF, damaged,<br/>password| E[Message] --> P
    R -->|one JPEG at a time| S[(pdfState.pages<br/>in memory)]
    S --> V[Pages on screen]
    S -.-> A[#3 AI extraction]
```

## Scope

| Area | In | Out |
|---|---|---|
| UI | File picker, progress text, page images with page numbers, messages | Drag and drop, zoom, choosing pages |
| UX | Pages appear one by one; a new PDF replaces the old one; warning above 50 pages; picker disabled while rendering | Cancel button, password box |
| Frontend logic | `renderPages(file)`, shared `pdfState` | Reading questions (#3), separate answer-key PDF (#4) |
| Server | none. `npm install` copies pdf.js's extra files, served as static files | |
| Database | none. Pages are lost on reload | |

**What this exposes for later features** (from `src/pdf/pdf.svelte.ts`)

| Export | Meaning |
|---|---|
| `type PageImage = { blob: Blob; url: string }` | `blob`: the JPEG, for #3 to send. `url`: address for `<img src>` |
| `pdfState.pages: PageImage[]` | In PDF order: `pages[0]` is page 1 |
| `pdfState.total: number` | Page count of the PDF; 0 when none is open |
| `renderPages(file: File): Promise<void>` | Clears the old pages, then fills `pdfState`. Throws an `Error` whose message is shown as is |

**Rule for #3:** all pages are ready when `pdfState.total > 0 && pdfState.pages.length === pdfState.total`.

## What pdf.js 6.5.438 needs (checked 2026-12-17)
"Tried" means run in a scratch copy of this app, in headless Chrome 159. Both the dev server and the production build were served under `/repo/`.

| Topic | Finding | Source |
|---|---|---|
| Worker | `import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'`, then `GlobalWorkerOptions.workerSrc = workerUrl`. Works in dev and build | [Vite `?url`](https://vite.dev/guide/assets), tried |
| Render call | `page.render({ canvas, viewport, intent }).promise`. `canvas` is recommended; `canvasContext` is kept for older code | type file |
| **Hidden tab** | The default intent waits for animation frames, so rendering **stops while the tab is hidden**. `intent: 'print'` doesn't | source, tried |
| Not a PDF, damaged, empty | All throw `InvalidPDFException`; pdf.js doesn't tell them apart | tried |
| Password needed | Throws `PasswordException`. A PDF with only an owner password opens normally | tried |
| **Scans: `wasmUrl`** | Needed for JPEG2000, JBIG2 **and CCITT fax** images. Without it the page is **blank, with no error** | tried |
| Standard fonts | `standardFontDataUrl`: for PDFs that don't embed fonts. Two of the five sample PDFs don't embed Arial. Symbol (Greek letters) loaded from here | tried |
| cMaps | Not needed. The bundled ones are for Chinese, Japanese and Korean fonts. Hindi with embedded fonts displayed correctly without them | source, tried |
| Hindi without embedded fonts | Depends on the fonts on the device | not tested |
| Paths | Both URLs must end in `/`. Start them with `import.meta.env.BASE_URL`, so they work under `/<repo>/` | source, [Vite](https://vite.dev/guide/env-and-mode), tried |
| Memory | `page.cleanup()` after each page, `loadingTask.destroy()` at the end (also stops the worker), `URL.revokeObjectURL()` for replaced pages | type file, source |
| Browsers | The standard build targets the latest Chrome and Firefox; a `legacy` build exists for older ones | [pdf.js FAQ](https://github.com/mozilla/pdf.js/wiki/Frequently-Asked-Questions) |

**Measured on the samples in `dummy_data/`:** 72 pages took about 5 s and 33 MB of JPEGs; 42 pages about 2.5 s and 17 MB.

## Choices

| What | Chose | Pros | Cons |
|---|---|---|---|
| Image size (user) | 1600 px wide JPEG, browser's default quality | Small text was readable on a sample page | Larger uploads in #3; can be tuned there |
| Page limit (user) | None, but warn above 50 pages | Doesn't block long papers | A long PDF can use much of the ~500 free requests a day |
| Password-protected PDFs (user) | Message only | Simple | User must remove the password first |
| Shared pages | `$state` object in a `.svelte.ts` file, like `keyState` | Pattern already in the app; #3 just imports it | File is `pdf.svelte.ts`, not `pdf.ts` as in the approved plan: Svelte requires that ending for `$state` |
| Extra pdf.js files | `postinstall` script copies `wasm` and `standard_fonts` to `public/pdfjs/`, ignored by git | No plugin; always matches the installed version; also runs in GitHub Actions with `npm ci` | About 2.2 MB more in the build, fetched only when a PDF needs them; needs a Unix-like shell |
| Not a PDF vs damaged | One message covers both | pdf.js reports them the same way | Slightly less specific |
| Render intent | `'print'` | Keeps going when the user switches tabs | Shows the print version of annotations |
| Second PDF while rendering | Picker disabled until done | No mixed pages, no cancel logic | User waits, or reloads the page |
| pdf.js build | Standard, not `legacy` | The default | Old browsers may fail; switching means changing two import paths |

## Steps

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| 1 | **File picker.** `<input type="file" accept=".pdf">` with a label, inside `{#if keyState.value}` **in `PdfUpload`**. `App` always shows `<PdfUpload />` below `<KeySetup />` | `src/pdf/PdfUpload.svelte`, `src/App.svelte` | With a key, choosing a PDF shows its name (the browser does this). "Forget key" hides the picker; the title and key form stay | done |
| 2 | **Pages to images.** `npm install pdfjs-dist@6.5.438`. Write `pdfState` and `renderPages(file)` as outlined below; call it when a file is chosen | `package.json`, `package-lock.json`, `src/pdf/pdf.svelte.ts`, `src/pdf/PdfUpload.svelte` | `pages3.pdf` gives 3 JPEGs, 1600 px wide, in order (a temporary `console.log` is fine; remove it after) | done |
| 3 | **Show the pages.** List `pdfState.pages` with "Page 1", "Page 2"…, plus the progress text and the 50-page warning. Disable the picker while rendering | `src/pdf/PdfUpload.svelte`, `src/app.css` (image width only) | Pages appear one by one; a second PDF replaces the first; `pages60.pdf` shows the warning, `pages3.pdf` doesn't; rendering finishes in a hidden tab | done |
| 4 | **Errors.** `renderPages` turns pdf.js errors into the messages below; `PdfUpload` shows them in `role="alert"` and clears them on the next pick | `src/pdf/pdf.svelte.ts`, `src/pdf/PdfUpload.svelte` | `notpdf.pdf`, `damaged.pdf` and `locked.pdf` each show their message, and `pages3.pdf` works right after each | done |
| 5 | **Scanned PDFs.** Add the `postinstall` script below, ignore `public/pdfjs` in git, run `npm install`, and pass `wasmUrl` and `standardFontDataUrl` to `getDocument` | `package.json`, `.gitignore`, `src/pdf/pdf.svelte.ts` | The three `perf_codecs_*.pdf` files display (not blank) in dev and in a build served under `/repo/`; `npm run check` and `npm run build` pass | done |

**Outline of `renderPages(file)`** (steps 2, 4 and 5)
1. Release the old pages' `url`s, then empty `pages` and set `total` to 0.
2. Inside `try`: `task = getDocument({ data: await file.arrayBuffer() })` (`task` is declared before the `try`), then `const pdf = await task.promise`. Set `total` to `pdf.numPages`.
3. Create one canvas and reuse it. For each page from 1 to `total`, one after another:
   - scale = 1600 / the page's width at scale 1; size the canvas to that viewport
   - `await page.render({ canvas, viewport, intent: 'print' }).promise`
   - `canvas.toBlob(…, 'image/jpeg')`, wrapped in a Promise; push `{ blob, url: URL.createObjectURL(blob) }`; `page.cleanup()`
4. In `finally`: `await task?.destroy()` (`task` is undefined if the file couldn't be read).

**Texts**

| Case | Text |
|---|---|
| Progress, while `pages.length < total` | "Rendering page 2 of 10" |
| More than 50 pages | "This PDF has 72 pages. Reading it will use one free AI request per page, out of roughly 500 a day." |
| `InvalidPDFException` | "This file isn't a PDF, or it's damaged. Choose another file." |
| `PasswordException` | "This PDF is password-protected. Remove the password and try again." |
| Anything else | "Couldn't read this PDF. Choose another file." |

**Script for step 5** (in `package.json`)
```json
"postinstall": "mkdir -p public/pdfjs && cp -r node_modules/pdfjs-dist/wasm node_modules/pdfjs-dist/standard_fonts public/pdfjs"
```
URLs: `` `${import.meta.env.BASE_URL}pdfjs/wasm/` `` and `` `${import.meta.env.BASE_URL}pdfjs/standard_fonts/` ``.

## Test PDFs
All commands below were run on this machine. Run them in a scratch folder, not in the project.

```bash
# 3 and 60 numbered pages
for n in 3 60; do gs -q -o pages$n.pdf -sDEVICE=pdfwrite -c "1 1 $n { /Helvetica findfont 60 scalefont setfont 72 400 moveto (Page ) show 10 string cvs show showpage } for"; done
# password needed
gs -q -o locked.pdf -sDEVICE=pdfwrite -sUserPassword=test -sOwnerPassword=owner -dEncryptionR=3 -dKeyLength=128 pages3.pdf
# not a PDF, and damaged
echo "not a pdf" > notpdf.pdf
(echo "%PDF-1.7"; head -c 2000 /dev/urandom) > damaged.pdf
# scans: downloaded from pdf.js's own test files
for t in ccitt jbig2 jpx; do curl -sfLO "https://github.com/mozilla/pdf.js/raw/master/test/pdfs/perf_codecs_$t.pdf"; done
```

- **Not made locally:** JPEG2000 and JBIG2 files, as no encoder for them was found here. Use the downloads.
- Expected: `ccitt` and `jbig2` show rows of black blocks; `jpx` shows coloured blobs.
- Real exam PDFs: `dummy_data/` (ignored by git).
- No key needed: set the `localStorage` entry `pdf-to-test-gemini-key` to any text and reload.
- Build under a subpath: `npx vite build --base=/repo/`, then `npx vite preview --base=/repo/`. Run `npm run build` afterwards to restore `dist/`.

## Gotchas
- **A missing decoder file doesn't show an error.** In dev, Vite answers a wrong path with a 200 and an HTML page. Check that the page isn't blank.
- Keep the `{#if keyState.value}` inside `PdfUpload`. If `App` removed the component, "Forget key" during rendering would lose the "rendering" flag, and a second PDF could mix with the first.
- After "Forget key" and a new key, the pages come back, but the picker says no file is chosen.
- Choosing the same file twice in a row does nothing: the browser sends no change event.
- For GitHub Pages, set `base` to `/<repo>/`, not `./`. Relative paths weren't tested.

## Open questions
None.

## How it works

| File | Role |
|---|---|
| `src/pdf/pdf.svelte.ts` | `pdfState` and `renderPages(file)`: opens the PDF, draws one page at a time, turns pdf.js errors into messages |
| `src/pdf/PdfUpload.svelte` | Picker, warning, progress, messages and page list; shown only with a key |
| `package.json` `postinstall` | Copies pdf.js's decoders and fonts to `public/pdfjs/` |

## Verification (2026-12-17)
Headless Chrome 159 with a fake key. Checked in the dev server and in a production build under `/repo/`, unless noted.

| Check | Result |
|---|---|
| `npm run check`, `npm run build` | pass, 0 errors, 0 warnings |
| `npm ci` in a scratch copy | pass: `public/pdfjs` recreated, identical to the package's files |
| Picker hidden without a key; "Forget key" hides it, also while rendering; title and key form stay | pass |
| 3 pages: in order, 1600 px wide, one by one, "Rendering page 2 of 3", picker disabled | pass |
| 60 pages: warning shown, old pages replaced and released | pass |
| Not a PDF, damaged, password, unreadable file (simulated) | pass: each shows its message. `pages3.pdf` works after the first three (not tried after the unreadable file) |
| CCITT, JBIG2 and JPEG2000 scans | pass, not blank |
| Rendering in a hidden tab | pass |
| All five `dummy_data` PDFs, 35 to 72 pages (production build only) | pass: every page became an image, 2 to 5 s per PDF, at most about 840 KB per page |
| Network | only local requests, no AI calls |
| Scope and code review | nothing extra; `pdfjs-dist` is the only new dependency |
| Real scanned exam paper, real Hindi PDF, Firefox, Safari, phones, very large PDFs, GitHub Pages itself | not tested |

## What the sample papers look like (for #3 and #4)
From 12 full-size pages: question pages of the 2019, 2022, 2023 and 2025 papers, and answer pages of the 2019, 2023, 2024 and 2025 ones.

| Topic | Finding |
|---|---|
| Readability at 1600 px | Text, subscripts, powers, fractions, vectors and circuit labels are readable. Weakest: photographed diagrams in the 2019 paper (grey, blurry), such as page 49, Q41 |
| Text layer | Holds question numbers, headings and answer tables, but not the questions themselves, which are pictures. The AI must read images |
| Layout | Two columns. A chapter can start mid-page, and then both columns restart below its heading (2025 paper, page 15) |
| Questions that continue | Often into the next column. **Also onto the next page:** 2025 paper, Q67 starts on page 14; its figures C and D and its options are on page 15. One AI call per page sees only half |
| Question types | Options are (a)-(d), (A)-(D) or (1)-(4). Many questions have **no options** and need a number. Statements labelled (A)-(E) can look like options |
| Pictures as options | Some options are graphs or circuits, so cropping (#3a) must cover options too |
| Answer key, 2019 paper | After each chapter (24 keys). **Numbers restart at 1 in every chapter**, so match by chapter and number |
| Answer key, 2022 to 2025 papers | Tables on the last two pages, questions 1 to 200 |
| Look-alike pages | The two pages before that key are an empty "FILL YOUR ANSWER" table |
| Unusual answers | "Bonus (3100 is correct answer)", "NTA gave 5 (It should be 15)", "Correct Answer is G/20" |
| Mistakes in the paper | 2019, page 64, Q17 has two options marked (d) |
| Noise | Watermarks across the text, QR codes, solution links, app ads, cover and index pages |

## What's left
- The user's own test, below. Then mark #2 as done in `PLAN.md` and `docs/architecture.md`.
- #3 must decide how to handle questions that continue on the next page.
- #3, #6 and #7 must decide how to handle questions answered with a number.
- Optional: the browser asks for a `favicon.ico` that doesn't exist (harmless 404, not from this feature).

## Your test at the end
Try a normal exam PDF, one with diagrams and a scanned one, and check that the small text is readable.
