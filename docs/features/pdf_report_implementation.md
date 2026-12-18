# Report as a PDF (#13)

> PLAN 2026-12-19. **Approved by the user 2026-12-19** with no edits; answers under "Decisions by the user".
> **VERIFY 2026-12-19: PASS** for steps 1 to 6. User check passed. **Done 2026-12-19.**
> Builds on #7 (report), #8 (download pattern), #11 (time lines), #12 ("See last report"). No browser print (PLAN.md).

## Summary
A "Download report (PDF)" button on the report builds a PDF in the browser with jsPDF: page 1 is the summary, then each question's picture with the answers and topic.
- jsPDF loads only on the click (`import('jspdf')`), so the main bundle doesn't grow. No AI, no server.

```mermaid
flowchart LR
    R[Report.svelte<br/>results, onlyMissed] --> B[DownloadPdf.svelte<br/>button, disabled while topics run]
    T[(testState, extractState<br/>question.topic)] --> B
    B -->|text lines +<br/>JPEG bytes| P[reportPdf.ts<br/>buildReportPdf, pure]
    P -->|"await import('jspdf')"<br/>first click only| J[jsPDF chunk<br/>130 kB gzip]
    P -->|Blob| D[(name-report.pdf)]
```

## Findings

**jsPDF (npm registry, GitHub releases, checked 2026-12-19)**

| Item | Finding |
|---|---|
| Version | 4.2.1 (latest, 2026-03-17). 4.0.0 only restricted file access in the Node build; 4.1 to 4.2.1 are security fixes, no breaking changes |
| License | MIT |
| Dependencies | `fflate`, `fast-png`, `@babel/runtime`. Optional: `html2canvas`, `dompurify`, `canvg`, `core-js` (npm installs them by default) |
| Client size (Vite 8 test build, scratch folder) | jsPDF chunk 400 kB / **130 kB gzip**, loaded on click. Optional ones become separate lazy chunks (html2canvas 46 kB gzip, purify 12 kB) that never load: we don't call `html()` or SVG |
| Main bundle today | 536 kB (chunk warning already there); unchanged with a dynamic import |

**Pictures: embedded as they are (measured in Node, jsPDF 4.2.1)**
- `addImage(Uint8Array, 'JPEG', ...)` writes the JPEG bytes verbatim with `/DCTDecode`: no re-encoding, no quality loss (bytes found unchanged in the output).
- So PDF size ≈ sum of the picture bytes + a few KB.
- `getImageProperties(bytes)` gives the pixel width and height for layout.

| Questions | Pages (A4, about 3 per page) | PDF size (real pictures ≈ 40 to 55 KB, from #8's sizes) | Build time |
|---|---|---|---|
| 50 | about 17 | about 2 to 3 MB | well under 1 s |
| 75 | about 25 | about 3 to 4 MB | under 1 s |
| 200 | about 67 | about 8 to 11 MB | under 1 s |

- Measured with heavier synthetic JPEGs (224 KB each): 200 questions = 43.8 MB in 368 ms; 50 = 11 MB in 120 ms. Real pictures are about 4× smaller.
- First click also downloads the 130 kB jsPDF chunk.

**Text: built-in Helvetica covers Latin-1 only**
- Tested: `₹ − ✓` come out as garbage; `é` works.

| Text in the report | Source | Safe? |
|---|---|---|
| Labels ("Your answer", "Marks", "Time taken: 1 h 12 min of 3 h", dates as 19/12/2026) | app | ASCII |
| Answers (a-d, A-D, 1-4, numbers) | key, student | ASCII |
| "Questions 1–50" part names, "–" for no answer, "·" between chapters | app | **no**: en dash, middle dot |
| Chapter names, notes from the key | PDF text | usually ASCII, not guaranteed |
| Topics | Flash-Lite | usually ASCII; may hold Greek letters or dashes |

- Fix: one `ascii(text)` helper: `– — −` → `-`, `‘ ’` → `'`, `“ ”` → `"`, `·` → `|`, `×` → `x`, anything else outside printable ASCII → `?`.
- Hindi or other scripts would need an embedded Unicode TTF (Q4).

## Scope

| Area | In | Out |
|---|---|---|
| UI | "Download report (PDF)" button next to "Download test (JSON)"; "Preparing PDF..." while building; error line | Preview, page setup choices, styling (#14) |
| UX | Disabled while topics run (same as #8). Follows the "Only wrong and unattempted" checkbox (Q2). File `<name>-report.pdf` | Sharing, emailing, print dialog |
| Frontend logic | `src/export/reportPdf.ts` (pure builder + `ascii`), `src/export/DownloadPdf.svelte`; topic grouping shared from `report.svelte.ts` | Per-section table if Q3 = no; Unicode font (Q4) |
| Server | none | |
| Database | none; the downloaded file only | |

## PDF contents

| Part | Content |
|---|---|
| Page 1 | Paper name (title); "Test taken 19/12/2026" (from `endedAt`, so "See last report" keeps the real date); time taken, plus "Time's up" line if `timeUp`; "Marks: 11 / 20"; "Right 3 / Wrong 1 / Unattempted 1 / Not scored 1"; per-section lines (Q3); "Topics to revise": one wrapped line per topic, same groups as on screen |
| Then, new page | One block per question: heading "Question 12 (Kinematics): Wrong" (bold), picture, "Your answer: b   Correct answer: c", "Topic: ...", key note if any. No picture: "No picture found for this question. See the PDF." |
| Layout | A4 portrait, mm, 15 mm margins, Helvetica 11 pt. Picture width = min(180 mm, px × 210 / 1600) so it prints at the paper's own size; height capped at 250 mm. A block that doesn't fit starts a new page. Long lines wrapped with `splitTextToSize` |

## Choices

| What | Chose | Pros | Cons |
|---|---|---|---|
| Library | jsPDF 4.2.1 (decided 2026-12-17) | Text + JPEG in a few calls; JPEG passthrough | 130 kB gzip chunk; optional deps in `node_modules` |
| Loading | `await import('jspdf')` inside `buildReportPdf` | Main bundle unchanged; one place | First click waits for the chunk |
| Pictures | JPEG bytes as cut (`blob.arrayBuffer()`) | No quality loss, no canvas code, fast | Size ≈ pictures (2 to 11 MB) |
| Builder input | Plain data: title, summary lines, topic lines, question blocks with bytes | Pure, testable in Vitest without Svelte state | Button component does the string building |
| Topic groups | Move `groups` / `names` from `TopicsToRevise.svelte` to `report.svelte.ts`, used by both | Screen and PDF can't disagree | Small refactor of a done component |
| Text | `ascii()` on every string | No garbage glyphs | Rare `?` in AI topics (Q4) |
| Tables | Plain text lines, no `jspdf-autotable` | No second dependency | Plainer look |
| Tests | One small Vitest file: `ascii` + one build (`%PDF`, JPEG bytes verbatim, page count) | Guards the two facts the design rests on | Beyond "scoring only", like `json.test.ts` |

## Components

| Component | One-line job |
|---|---|
| `ascii(text)` in `src/export/reportPdf.ts` | Maps dashes, quotes, `·`, `×` to ASCII; other non-ASCII to `?` |
| `buildReportPdf(data)` in `src/export/reportPdf.ts` | Loads jsPDF, writes page 1 and the question blocks, returns a `Blob` |
| `topicGroups(missed, running)`, `names(questions)` in `src/report/report.svelte.ts` | Missed questions by topic, and "Kinematics: 7, 13 \| ..." lists; moved out of `TopicsToRevise` |
| `src/export/DownloadPdf.svelte` | Collects lines and picture bytes from `testState` / `results`, calls the builder, downloads `<name>-report.pdf` |
| `src/report/Report.svelte` | Shows the button next to `DownloadJson`, passes `results` and `onlyMissed` |

## Steps

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| 1 | Add jsPDF (after Q1 approval): `npm i jspdf@^4.2.1` (built: exact pin `4.2.1`) | `package.json`, `package-lock.json` | `npm run build` passes; main `index-*.js` still about 536 kB; `npm run check` passes | done, verified |
| 2 | `reportPdf.ts`: `ascii` and `buildReportPdf` (dynamic import, layout above) + `reportPdf.test.ts` | `src/export/reportPdf.ts`, `src/export/reportPdf.test.ts` | `npm test` passes, incl.: `ascii('Questions 1–50 · α')` = `'Questions 1-50 \| ?'`; a build with 3 tiny JPEGs (base64 in the test) returns a Blob starting `%PDF`, each JPEG's bytes appear verbatim, a 250 mm-tall picture forces a second question page | done, verified |
| 3 | Move topic grouping and `names` to `report.svelte.ts`; `TopicsToRevise` uses them | `src/report/report.svelte.ts`, `src/report/TopicsToRevise.svelte` | `npm run check` passes; browser: topics list on the report looks the same as before | done, verified |
| 4 | `DownloadPdf.svelte` + button in `Report.svelte` (disabled while topics run or building) | `src/export/DownloadPdf.svelte`, `src/report/Report.svelte` | Browser, own port (not 5173), fake key, network blocked except localhost, local 2024 PDF: after a short test, click gives `2024...-report.pdf`; opens in Chrome's viewer with page 1 lines and one block per question; ticking "Only wrong and unattempted" gives only those; jsPDF chunk requested only on click (DevTools Network); build time logged once then removed | done, verified |
| 5 | Same from an opened report JSON ("See last report") | none (check only) | Date and time lines match the saved attempt; 0 Gemini requests | done, verified |
| 6 | `npm run check`, `npm run build`, `npm test` | none | all pass; no new chunk warning | done, verified (warning is the old main-chunk one, 541 kB) |

**User check (about 3 min):**
- Take a short test from a PDF, wait for topics, click "Download report (PDF)".
- Open the file: page 1 has score, time and topics; pictures are sharp when zoomed.
- Tick "Only wrong and unattempted", download again: fewer pages.
- Open a saved report JSON, "See last report", download: same date as the test.

## Open questions

| # | Question | Recommendation |
|---|---|---|
| Q1 | Add jsPDF 4.2.1 (MIT, 130 kB gzip chunk loaded only on click; optional deps installed but never loaded)? | **Yes.** Already the planned library (decisions 2026-12-17). Alternative: pdf-lib (lower-level, more code) |
| Q2 | Which questions go into the PDF? | **Follow the existing "Only wrong and unattempted" checkbox** (default: all). No new UI; all = full record (200 q ≈ 10 MB), missed only = smaller revision sheet. Other options: always all; always missed only |
| Q3 | Add the per-chapter / per-part lines (the on-screen table) to page 1? | **Yes**, as plain text lines: rows already come from `tally`, about 10 lines. No: page 1 shows only the total |
| Q4 | Non-ASCII in topics, chapter names or notes: replace with `?` / ASCII look-alikes, or embed a Unicode font? | **ASCII look-alikes + `?`.** Topics are English and mostly ASCII. A Unicode font (e.g. Noto Sans TTF) adds about 300 to 500 kB per click and font-registration code |

## Decisions by the user (2026-12-19)

| # | Answer |
|---|---|
| Q1 | Add jsPDF 4.2.1 |
| Q2 | Follow the "Only wrong and unattempted" checkbox (default: all) |
| Q3 | Per-chapter / per-part lines on page 1, as plain text |
| Q4 | ASCII look-alikes or `?`; no font embedded |

## How it works (as built)

| File | Role |
|---|---|
| `src/export/reportPdf.ts` | `ascii()` (whitespace → space, look-alikes, else `?`); `buildReportPdf(data)`: `await import('jspdf')`, page 1 (title, lines, topics), each question block on a new page if it doesn't fit; returns a Blob |
| `src/export/reportPdf.test.ts` | `ascii` case; 3 tiny JPEGs: `%PDF`, bytes verbatim, 3 pages |
| `src/export/DownloadPdf.svelte` | Builds the lines (date `en-GB`, time, marks, counts, per-section rows, topic groups or "Nothing to revise."), reads picture bytes, downloads `<name>-report.pdf`, revokes the URL |
| `src/report/report.svelte.ts` | `topicGroups(missed, running)`, `names(questions)`: shared by `TopicsToRevise` and the PDF |
| `src/report/Report.svelte` | Button next to `DownloadJson`, gets `results` and `onlyMissed`, disabled while topics run |

Gotchas
- Each picture gets its own alias `q<i>`: jsPDF's default alias hashes only the first half of a `Uint8Array` into 32 bits (`sHashCode`, checked in `jspdf.es.js`), so two pictures could merge into one.
- Pictures print at the paper's size (1600 px = 210 mm), about 194 ppi; capped at 180 mm wide, 250 mm tall.
- A heading of 4 or more lines (a chapter name of about 300 characters) plus a 250 mm picture would run past the bottom margin. Not reachable with real chapter names; left as is.
- `ascii()` also turns tabs and newlines into spaces, so a multi-line key note becomes one wrapped paragraph instead of `?`.

## Verification (VERIFY 2026-12-19)

| Check | Result |
|---|---|
| `npm run check` | pass, 0 errors |
| `npm run build` | pass; main chunk 541.27 kB (was 536 kB, +5 kB); jsPDF lazy chunk 398.6 kB / 129 kB gzip; html2canvas and purify lazy chunks, never loaded |
| `npm test` | 20 of 20 pass |
| `npm audit` (jsPDF 4.2.1 + html2canvas, dompurify, canvg) | 0 vulnerabilities |
| Exact pin `4.2.1` | fine: no surprise upgrades; update by hand |
| Unique image alias | needed and correct (see Gotchas) |
| Implementer PDFs (impl13, 2024 paper), `pdfinfo` / `pdftotext` / `pdfimages` | A4, 18 pages for 50 questions; page 1 lines as planned; "Questions 1–50" printed as "Questions 1-50"; no `?` in any of the 4 PDFs |
| Checkbox | pass: 50 blocks (all) vs 46 (wrong + unattempted); 200 vs 194 for the whole paper |
| JPEGs unchanged | pass: `pdfimages` shows `jpeg` encoding, 194 ppi |
| "See last report" PDF | pass: text identical to the fresh one |
| Long text | pass: `splitTextToSize` breaks a 400-character word (6 lines, ≤ 180 mm) and a 2,000-word note (106 lines, pages added per line) |
| Double build | pass: button disabled while `busy` |
| Object URL | pass: revoked right after the click, as in `DownloadJson` |
| Size and time (implementer) | 50 q 2.37 MB in 0.6 s; 200 q 8.98 MB in 1.1 s; jsPDF chunk 0 requests before the click. Not re-run by the verifier |
| Non-ASCII from real AI topics | not tested (fake key, no topics); covered by the `ascii` unit test |
| Real Gemini key, Firefox/Safari, user click-through | not tested |

## What's left
- User check (see Steps).
- Optional later (#14): "Nothing to revise." also shows when no question can be scored; the screen says that case differently.
