# Polish the UI and other small fixes (#14)

> PLAN 2026-12-19. **Approved by the user 2026-12-19** with no edits; answers under "Decisions by the user". 
> **Part A built and verified 2026-12-19 (VERIFY: PASS)**; user check A passed.
> **Part B built and verified 2026-12-19 (VERIFY round 2: PASS)**; user check B passed.
> **Part C built and verified 2026-12-19 (VERIFY: PASS)**; user check C passed.
> **Part D built and verified 2026-12-19 (VERIFY round 2: PASS)**; user check D passed.
> **Part E built and verified 2026-12-19 (VERIFY: PASS). #14 built and verified**; user check E passed. **#14 done 2026-12-19.**
> Requirements A1 to D10 come from the user (2026-12-19) and are decided. Built in 5 parts; the user checks after each.

## Summary
No questions or pictures before the test: a "preparing" screen does render, cut, key check and the type run by itself, then the student picks chapters and time, reads the instructions and takes the test on a fixed-bottom layout.
- The PDF report gets real tables; the whole app gets one warm design (CSS variables in `src/app.css`).

**New screen flow**

```mermaid
flowchart TD
    H[Home<br/>key card, Choose a PDF,<br/>Open saved test] -->|PDF| P[Preparing<br/>animation only]
    H -->|JSON, no AI| S
    P -->|can't cut| H
    P --> K{Answers<br/>missing?}
    K -->|yes| KP[Key popup<br/>answer key PDF]
    KP -->|key read| T
    KP -->|Choose another PDF| H
    K -->|no| T[Type run, automatic<br/>Decision 2, #3 pacing]
    T -->|done or failed| S[Choose test<br/>chapters + time]
    S -->|See last report<br/>opened JSON only| R
    S --> I[Instructions<br/>rules + legend]
    I -->|Back, ticks kept| S
    I --> X[Test<br/>clock centred,<br/>fixed bottom]
    X -->|Submit / time up| R[Report<br/>Download JSON, PDF]
    R -->|New test from this paper| S
```

`testState.screen`: `'off' | 'preparing' | 'setup' | 'instructions' | 'test' | 'submitted'` (adds `preparing`, `setup`).

## Scope

| Area | In | Out |
|---|---|---|
| UI | Home, Preparing (animation + key popup), Choose test, Instructions, Test, Report restyled; favicon as an inline data URI | Dark mode, mockups, new fonts unless Q4 picks one |
| UX | Auto type run; no questions/answers before the test; key required (Q3); chapter+time then instructions; clock centred and bigger; answer area and buttons fixed at the bottom, picture scrolls; palette as an overlay on narrow screens | Keyboard shortcuts, animations beyond the preparing screen |
| Frontend logic | New screens in `testState.screen`; `begin()` reads the choice from `testState`; report → "New test from this paper"; PDF report tables; leftovers (Part E) | Changes to cutting rules except the dash fix (E4); scoring; AI pacing |
| Server | none | none |
| Database | none | none |

## Choices

| What | Chose | Pros | Cons |
|---|---|---|---|
| Where the prepare pipeline runs | `src/extract/Preparing.svelte` (replaces `ReadQuestions.svelte`); App passes the chosen `File` as a prop | Pipeline lives with the screen that shows it; no circular import (`test` imports `extract`) | One component does render → cut → key → types |
| Key popup | Overlay inside `Preparing.svelte`, same pattern as `SubmitSummary` | No new component, no `<dialog>` quirks | Preparing grows by ~30 lines |
| When the popup shows | Same rule as #4: any question with no answer and no note, before the type run | Reuses `canAddKey`; key settles types before AI | Popup also for papers missing a few answers (Continue allowed, Q3) |
| Chapters + time screen | New `src/test/ChooseTest.svelte`; `Instructions.svelte` keeps rules + legend only | Matches "select, then instructions" | One new file |
| Keeping ticks on Back | Choice stored in `testState` (`questions`, new `minutes`); ChooseTest starts from it when set | Back from Instructions and "New test" keep the last choice | Two new fields |
| Start test button | Dropped (`StartTest.svelte` deleted); its "types not checked" line moves to ChooseTest | User: "when test is formed, show chapter selection" | none |
| Download JSON before the test | Removed; report only (reverses #8 Q2) | User's requirement | Type run is lost if the student closes before the report |
| Fixed bottom | Test screen is `100dvh` grid; question column = flex: picture area `flex:1; overflow:auto; min-height:0`, answer + nav in a footer | Buttons never move with picture height; plain CSS | Answer area height still differs between options and keypad (nav stays put) |
| Narrow screens (< 700 px) | Palette hidden behind a "Questions" button in the header, opens as an overlay | Keeps the fixed bottom on phones | ~10 more lines; phones untested so far |
| PDF tables | Own ~25-line grid in `reportPdf.ts`: `rect` borders, filled header row, wrapped first column, header repeated after a page break | No new dependency; exact look | Hand layout |
| jsPDF built-in `doc.table()` | Rejected | Built in | Thin docs ([module-cell](https://artskydj.github.io/jsPDF/docs/module-cell.html): no header colour or padding documented) |
| `jspdf-autotable` | Rejected | Rich tables | New dependency (rejected in #13) |
| Design tokens | All in `src/app.css` as CSS variables + base styles (buttons, inputs, cards, tables, focus ring); components use `var()` only | One place to change the look | Big diff in every component's `<style>` |
| NTA palette shape colours | Keep NTA shapes, darken red and green to pass AA with white numbers | Readable; still NTA-like | Slightly darker than NTA (today: 3.68:1 and 3.43:1, fail AA) |
| Preparing animation | CSS only (moving sheet/shimmer + "Preparing your test"), off under `prefers-reduced-motion` | No dependency, no counts | No sense of progress on a long type run |

## Visual direction (Q4)

| Token | A "Warm paper" (recommended) | B "Saffron and espresso" |
|---|---|---|
| Feel | Calm, cream paper, terracotta accents | Brighter, saffron accents, dark brown header |
| `--bg` page | `#FBF7F2` | `#FFF8EC` |
| `--surface` cards | `#FFFFFF` | `#FFFFFF` |
| `--text` | `#2B2420` (14.3:1 on bg) | `#3A2A1E` (13.0:1) |
| `--muted` | `#6B5E55` (5.9:1 on bg, 6.3:1 on white) | `#7A6450` (5.3:1) |
| `--primary` buttons, links | `#B4532A` (white text 5.0:1; as text on bg 4.7:1) | `#C2410C` (white 5.2:1; on bg 4.9:1) |
| `--primary-dark` hover | `#96421F` (white 6.8:1) | `#9A3412` (white 7.3:1) |
| `--soft` chips, header row | `#F3E7D8` (text 12.5:1) | `#FDE7C8` (text 11.4:1) |
| Header bar | `--surface` with a border | `#5B3A29` (white 10.1:1) |
| `--border` (decorative only) | `#E8DED3` | `#EAD9C2` |
| Font | System stack, 0 requests | "Nunito" from Google Fonts: ₹0 but one outside request per visit (user's IP to Google); or self-hosted `woff2` in `public/` (~40 KB, new file, no request) |
| Radius | 6 / 10 / 16 px | 8 / 14 / 20 px |

Shared by both:
- Status: `--right #2F7D4F` (white 5.0:1), `--wrong #B42318` (6.6:1). Shapes: notAnswered `#C2462A` (5.0:1), answered `#2F7D4F` (5.0:1), marked `#6B3FA0` (7.4:1), notVisited `#E6E6E6` + black (16.8:1).
- Spacing: `--space-1..8` = 0.25 / 0.5 / 0.75 / 1 / 1.5 / 2 rem. Shadow: `0 1px 2px rgb(60 40 20 / .06), 0 4px 12px rgb(60 40 20 / .08)`.
- System stack: `system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif`; numbers `font-variant-numeric: tabular-nums`.
- Contrast computed with the WCAG 2 formula (scratch script); AA = 4.5:1 for text.

## Earlier #14 items

| Item (source) | Verdict |
|---|---|
| Back button on the report (#12) | **In**: "New test from this paper" → Choose test (A8) |
| `findWarnings` says "chapter n" (#6) | Moot if warnings are dropped (Q1) |
| Key summary says "chapter n, question m" (`extract.svelte.ts:111`) | **In** (E3): use `chapterName`; it shows in the key popup |
| Dash inside a chapter name cuts it ("X-Rays", #6) | **In** (E4): split only on a spaced hyphen, en or em dash |
| "0 requests, about 0 tokens" when blocked (#7) | **In** (E1): replace the debug line with "Topics found for x of y questions" |
| No Try again after a blocked-only run (#7) | Dropped: cosmetic, blocked questions won't pass on retry |
| PDF "Nothing to revise." when nothing is scored (#13) | **In** (E2): same wording as the screen |
| Key read error is a plain line (#4) | **In**: shown as an error inside the key popup (A4) |
| Drop the "AI below 90%" summary line (#3) | **In** (E5): all type-run debug lines go with the upload screen |
| `fromJson` leaks URLs on bad files (#8) | Moot: `json.ts:141` already makes URLs only after every check |
| `favicon.ico` 404 (#2) | **In** (D2): inline SVG data URI in `index.html`, no new file |
| Non-JSON error page shows a technical message (#1) | Dropped: not UI polish |

## Steps

### Part A: flow

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| A1 | Home shows only the key card, "Choose a PDF" and "Open saved test"; no page images, render counts, question list or Download JSON. Choosing a PDF sets screen `preparing` and hands the file to App | `src/pdf/PdfUpload.svelte`, `src/App.svelte`, `src/test/test.svelte.ts` | Upload 2024: `document.images.length === 0` throughout; no "Rendering page" / "Cutting question" text | done |
| A2 | `Preparing.svelte` replaces `ReadQuestions.svelte`: runs `renderPages` → `extractQuestions`, shows the animation and "Preparing your test"; on a read error or "Can't cut this PDF yet" shows the message and "Choose another PDF" (clears, back home) | `src/extract/Preparing.svelte` (new), delete `src/extract/ReadQuestions.svelte` | A non-PDF file shows the read error and the button works; 2024 shows only the animation | done |
| A3 | After cutting (and the key, A4), call `findTypes(keyState.value)` automatically, then go to `setup` whether it succeeded or failed (Q2) | `src/extract/Preparing.svelte` | 2024 reaches Choose test with no click. With a fake key in `localStorage` it still reaches Choose test, with the "types not checked" note | done |
| A4 | Key popup: when answers are missing, an overlay asks for the answer key PDF (`addKeyFile`), shows its summary and errors (`role="alert"`), "Choose another PDF", and Continue per Q3 | `src/extract/Preparing.svelte` | A question PDF without its key (#4's split samples): popup, Continue disabled; after the key PDF, Continue → type run → Choose test | done |
| A5 | `ChooseTest.svelte`: chapter/part checkboxes, All/None, minutes and No time limit (from `Instructions`), "types not checked" line, "See last report" (opened JSON with attempt), "Choose another PDF". Next stores `questions` + `minutes` in `testState`, screen `instructions` | `src/test/ChooseTest.svelte` (new), `src/test/test.svelte.ts`, delete `src/test/StartTest.svelte` | 2019: 24 named chapters; untick to 2, type 30, Next → Instructions | done |
| A6 | `Instructions.svelte` keeps only rules + legend + Back + "I am ready to begin"; `begin()` uses `testState.questions` and `testState.minutes`. Back returns to Choose test with ticks and minutes kept | `src/test/Instructions.svelte`, `src/test/test.svelte.ts` | Back shows the 2 ticks and 30; begin opens a 2-tab test with the 30-min clock; `npm test` passes | done |
| A7 | Opened JSON goes straight to Choose test: no Preparing, no AI | `src/pdf/PdfUpload.svelte` | Open a report JSON: Choose test, 0 requests to `googleapis.com`; "See last report" opens the report | done |
| A8 | Report: "New test from this paper" button → Choose test (disabled while topics run); Download JSON stays only here | `src/report/Report.svelte` | Report → button → Choose test with last choice → begin works with fresh answers | done |

**User check A:** upload 2024 → only the animation → Choose test; pick a part and time → Instructions → Back keeps them → begin. Then a PDF without a key: popup blocks until the key PDF. Then open a saved JSON: no preparing screen.

### Part B: test layout

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| B1 | Header: name left, clock centred and bigger (about 1.75 rem, tabular), right slot for the palette button. Instructions text "The clock is at the top right" becomes "at the top" | `src/test/TestScreen.svelte`, `src/test/Timer.svelte`, `src/test/Instructions.svelte` | Clock's centre within 2 px of the window centre at 1280 and 1600 px wide | done |
| B2 | Fixed bottom: test fills `100dvh`; picture area scrolls by itself; `AnswerInput` + `NavBar` in a footer; palette column scrolls with Submit always visible | `src/test/TestScreen.svelte`, `QuestionView.svelte`, `AnswerInput.svelte`, `NavBar.svelte`, `Palette.svelte` | At 1366×768 the NavBar's bottom is the same on the tallest and the shortest 2019 question; page has no scrollbar; the tall picture scrolls | done |
| B3 | Below 700 px: palette behind a "Questions" header button, opened as an overlay; footer stays at the bottom | `src/test/TestScreen.svelte` | At 390×844 the NavBar is visible at the bottom; the palette opens, a jump closes it | done |
| B4 | Q1 hint: under the switch link, "AI guessed this type, please check" when `typeProbability < THRESHOLD` (missed in the part A plan) | `src/test/QuestionView.svelte` | A question forced to `typeProbability = 0.5` shows the line; one at 0.99 or settled by the key doesn't | done |
| B5 | Phone: section tabs in one horizontally scrolling row (wrapped to ~10 lines for 24 chapters, picture ~130 px) | `src/test/TestScreen.svelte` | At 390×844 on a 24-chapter test, nav is one row; picture area ≥ 300 px | done |
| B6 | Header columns `minmax(0, 1fr) auto minmax(0, 1fr)`, name truncates | `src/test/TestScreen.svelte` | Clock centre within 2 px of the window centre at 360 and 390 px | done |

**User check B:** take a 2019 test; flip between a long and a short question: buttons and options never move; the clock sits in the middle.

### Part C: PDF tables

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| C1 | `PdfData` gets `table: { head: string[]; rows: string[][] }`; `buildReportPdf` draws it on page 1 as a grid: filled bold header row, borders on every cell, first column wraps, last row (Total) bold, header repeated after a page break | `src/export/reportPdf.ts`, `src/export/reportPdf.test.ts` | New Vitest: a 40-row table builds, has 2 pages before the questions, and contains the header text twice; `npm test` passes | done |
| C2 | `DownloadPdf` fills the table: Section / Right / Wrong / Unattempted / Not scored / Marks, one row per chosen chapter or part, then Total (same rows as `ReportSummary`); the old count lines go | `src/export/DownloadPdf.svelte` | A 2019 two-chapter attempt: page 1 shows a 3-row gridded table (2 chapters + Total) with the same numbers as the screen | done |

**User check C:** download the PDF report of a 2019 attempt with 3 chapters; page 1 shows a clear table.

### Part D: look (Look A)

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| D1 | Tokens and base styles in `app.css`: colours, font, spacing, radius, shadow; buttons (primary, secondary, link), inputs, checkboxes (`accent-color`), cards, tables, focus ring; AA shape colours | `src/app.css` | `grep -rnE '#[0-9a-fA-F]{3,6}' src --include=*.svelte` finds nothing after D5; check + build pass | done |
| D2 | Home: title and one-line tagline, key card (step 1), upload card (step 2), "Open saved test" as a secondary action; key guide styled; favicon data URI | `src/App.svelte`, `src/key/KeySetup.svelte`, `src/key/KeyGuide.svelte`, `src/pdf/PdfUpload.svelte`, `index.html` | Screenshot at 1280 and 390 px; no outside requests; no favicon 404 | done |
| D3 | Preparing, key popup, Choose test (chapter cards grid, time panel, bottom action bar) and Instructions styled | `Preparing.svelte`, `ChooseTest.svelte`, `Instructions.svelte`, `Legend.svelte` | Screenshots of each; animation stops under reduced motion | done |
| D4 | Test screen styled: header, section tabs, big option buttons, keypad, Save & Next as primary, palette card, submit summary modal | `src/test/*.svelte` | Screenshot at 1366×768; B2's check still passes | done |
| D5 | Report styled: score card (marks large), summary table, topics list, question cards with right/wrong borders, actions row | `src/report/*.svelte`, `src/export/Download*.svelte` | Screenshot; D1's grep finds nothing | done |
| D6 | Selected option and current tab get their own colour `--selected: #5B3A29` (white text 10.1:1), not terracotta, which also marks "Not Answered" (`#C2462A`) and Save & Next | `src/app.css`, `src/test/AnswerInput.svelte`, `src/test/TestScreen.svelte` | A chosen option and a "Not Answered" shape side by side look clearly different | done |
| D7 | Phones (< 700 px): keypad keys, section tabs and palette shapes at least 44 px tall (today about 34, 32 and 35) | `src/test/AnswerInput.svelte`, `src/test/TestScreen.svelte`, `src/app.css` | At 390×844, measured heights ≥ 44 px; B2's check still passes | done |
| D8 | Keyboard focus on palette shapes: `clip-path` cuts the outline, so show it on the wrapper (`span:has(button:focus-visible)`) | `src/test/Palette.svelte` | Tab onto a shape: a visible ring | done |

**User check D:** click through every screen on a laptop and a phone; say what still looks off.

### Part E: leftovers (Q5)

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| E1 | Topic line on the report: "Topics found for x of y questions" instead of requests and tokens | `src/report/report.svelte.ts` | No "requests" or "tokens" text on the report | done |
| E2 | PDF says "No question in this test can be scored" when nothing is scored, like the screen | `src/export/DownloadPdf.svelte` | PDF of an unscored attempt shows that line | done |
| E3 | Key popup wording (user report 2026-12-19). Rule stays: "missing" = no answer **and** no note (a note means the key has the entry; it is just not scored). (a) Popup line counts with that rule: "N questions have no answer key yet"; when it reaches 0: "Answer key complete." (today it counts `!answer`, so after the key it reads "3 of 406 have no answer yet"). (b) `addKeyFile` summary splits answers from notes: "Answer key: filled 403 of 406 missing answers; 3 are notes, not scored: <names>" (today "found 406 of 406" counts notes as found). (c) Continue: "Continue (N questions won't be scored)" unchanged. (d) Names via `chapterName(n)` | `src/extract/Preparing.svelte`, `src/extract/extract.svelte.ts` | 2019-questions + 2019-key: popup reads "406 questions have no answer key yet", then "Answer key complete." and "filled 403 of 406 missing answers; 3 are notes, not scored: Units Dimensions & Errors, question 11; …". Full 2019 and 2024: no popup (as today) | done |
| E4 | `chapterNames` splits only on " - ", "–" or "—", so "X-Rays" stays whole | `src/extract/cut.ts` | Node check on the 5 local PDFs: same names as before (2019: 24, others `[]`) | done |
| E5 | Remove what nothing shows any more: `findWarnings` + `extractState.warnings`, `aiState.summary`, `aiState.tokens` | `src/extract/cut.ts`, `extract.svelte.ts`, `src/export/open.svelte.ts` | check + build + `npm test` pass; `grep -rn "findWarnings\|aiState.summary\|aiState.tokens" src` empty | done |

## How it works (part A)

| File | Role |
|---|---|
| `src/App.svelte` | Routes the 6 screens; holds the chosen PDF `File` and passes it to Preparing |
| `src/pdf/PdfUpload.svelte` | Two inputs only; PDF → `onpdf(file)`; JSON → `openJson` → screen `setup` (no AI) |
| `src/extract/Preparing.svelte` | `prepare()`: render → cut → key popup if any question has no answer and no note → `findTypes` → `setup`, also when the run fails. Popup: key PDF input, summary, error (`role="alert"`), Choose another PDF, Continue (disabled while nothing is scorable) |
| `src/test/ChooseTest.svelte` | Ticks, minutes, no limit, "N types couldn't be checked (reason)", See last report, Next → `choose()` |
| `src/test/test.svelte.ts` | `minutes` field; `home()` (clears questions + pages, revoking URLs, resets `openState`), `choose()`, `begin()` reads the choice and resets the attempt; `showReport` restores `minutes` |
| `src/test/Instructions.svelte` | Rules + legend, Back keeps the choice, begin |
| `src/report/Report.svelte` | "New test from this paper" → `setup`, disabled while topics run |

Gotchas
- Continue's "won't be scored" counts questions with no usable answer, including key entries that are only a note (Bonus, "No Option Match"). Correct, but reads oddly next to "found 406 of 406" (E3).
- `findWarnings`, `extractState.warnings`, `aiState.summary/tokens` are still computed and shown nowhere: removed in E5.
- The 541 kB chunk warning is old: main chunk 541.27 kB at `b98353e`, 540.22 kB now.

## Verification (part A, 2026-12-19)

| Check | Result |
|---|---|
| `npm run check`, `npm run build`, `npm test` | pass: 0 errors 0 warnings; build OK (old chunk warning); 20 of 20 |
| Leftovers of `ReadQuestions` / `StartTest` / `start()` | none (grep) |
| Code read: no picture, answer or note on Home, Preparing, popup, Choose test, Instructions | pass; popup shows counts and key summary only (question numbers, no answers) |
| `home()` releases picture and page URLs | pass (`clearQuestions`, `clearPages`) |
| `beforeunload` on new screens | pass: warns whenever `screen !== 'off'` |
| Implementer's browser checks A1 to A8 (screenshots in its scratch folder) | seen: popup after key shows "Continue (3 questions won't be scored)"; 0 Google requests when opening a JSON |
| 2019 "3 won't be scored" | right: 1-11, 12-8, 22-15 have a key note, no answer |
| Real type run with a real key | not tested (user check A) |
| Clicking through as a student | not tested (user check A) |


- `findTypes` must still run only after the key popup is settled: the key settles types first (#4 decision).
- Opened JSONs never call `findTypes` or the topic run by themselves (CLAUDE.md, #12). A JSON with no answers opens anyway with a "won't be scored" note: no key-PDF path for JSONs (#4 decision).
- `beforeunload` warns whenever `screen !== 'off'`, so also on Preparing and Choose test: fine, the paper would be lost.
- `begin()` must still reset `responses` and `current`, so "New test from this paper" starts clean.
- Never print answers, notes or pictures before `screen === 'test'`.

## Verification (part B round 1, 2026-12-19)

| Check | Result |
|---|---|
| `npm run check`, `npm run build`, `npm test` | pass; main chunk 540.75 kB (old warning) |
| Code read: `100dvh` grid, picture `flex:1; overflow:auto`, footer with answer + nav, palette scrolls with Submit | pass |
| Screenshots 1366×768 (tall, short, keypad) | buttons at the bottom, picture scrolls |
| Phone 390×844, 24 chapters (`9-phone-tall-keypad.png`) | **fail**: tabs wrap to ~10 rows, picture ~130 px (B5) |
| Clock centre | centred at 1280, 1600 and 390 px; columns are `1fr` with an `auto` minimum, so a narrower phone can push it right (B6) |
| Options higher on keypad questions | accepted: picture height no longer moves anything; a fixed-height answer area would waste ~280 px on options questions |
| B4 hint | pass (screenshot 4) |
| Google requests | all fulfilled locally (implementer's log) |
| Round 2: B5 tabs at 390×844, 24 chapters (`12-`, `13-phone-tabs-*.png`) | pass: one scrolling row; picture area 612 px (options), 420 px (keypad) |
| Round 2: B6 clock at 360 and 390 px | pass: 0.01 px from centre (implementer), screenshot agrees; columns now `minmax(0, 1fr) auto minmax(0, 1fr)` |
| Round 2: check, build, `npm test` | pass, 20 of 20 |
| Real phone, real key | not tested |

## Verification (part C, 2026-12-19)

| Check | Result |
|---|---|
| `npm run check`, `npm run build`, `npm test` | pass, 21 of 21 (new: 40-row table → 2 table pages, header twice) |
| Code read: `reportPdf.ts` row drawing | bordered cells, header filled `#F3E7D8` and bold, first column 60 mm wraps, others 24 mm centred; 15 + 180 mm fits A4 with 15 mm margins |
| Row taller than the space left | moved whole: height checked before each row, then a new page with the header |
| Text above the table | title, date, time, marks only; the old count lines are gone |
| `2019-all-page1-001.png` (24 chapters + Total) | one clear grid, numbers centred, Total bold, same numbers as the screen |
| `long-page-2.png` (3-line names, page break) | header repeated, wrapped names stay in their cells |
| Real student download | not tested (user check C) |

## Verification (part D round 1, 2026-12-19)

| Check | Result |
|---|---|
| `npm run check`, `npm run build`, `npm test` | pass, 21 of 21; CSS 14.6 kB |
| No hex in `.svelte` files | pass (grep empty); tokens in `src/app.css`, base styles in `:where()` |
| Screenshots after (home, popup, Choose test, Instructions, test 1366 and 390, report) | warm, consistent cards, buttons and headings; Choose test's sticky bar sits right at the bottom (08b) |
| Selected option vs "Not Answered" | **fail**: both terracotta (D6) |
| Tap targets on phones | **fail**: keypad ~34 px, tabs ~32 px, palette shapes ~35 px (D7) |
| Focus visible | buttons, inputs, links, file labels: pass; palette shapes: ring clipped (D8) |
| Report topic line "0 requests, about 0 tokens" | still there; fixed by E1 |
| Round 2: D6 selected colour (`22-`) | pass: chosen option and current tab dark brown `#5B3A29`, clearly apart from "Not Answered" and Save & Next |
| Round 2: D7 phone sizes (`23-`, `24-`) | pass: keys, tabs, shapes ≥ 44 px; Save & Next at y 685 on every question, no page scrollbar, smallest picture area 240 px |
| Round 2: D8 palette focus (`24-`, `25-`) | pass: ring on the wrapper, visible |
| Round 2: check, build, `npm test` | pass, 21 of 21 |
| Real phone, screen reader | not tested |

## Verification (part E, 2026-12-19)

| Check | Result |
|---|---|
| `npm run check`, `npm run build`, `npm test` | pass, 21 of 21 |
| E1 | report line "Topics found for x of y questions"; request and token counters gone from `report.svelte.ts` |
| E2 | PDF uses the screen's two wordings (nothing scored / nothing to revise) |
| E3 (`e3-b-2019-after.png`) | 2019-questions + key: "Answer key complete.", "filled 403 of 406 missing answers; 3 are notes, not scored: Units Dimensions & Errors, question 11; KTG & Thermodynamics, question 8; Ray Optics, question 15."; Continue "(3 questions won't be scored)". Wrong-key warning still shown |
| E4, unit-level (Node) | "X-Rays – JEE Main 2019": old "X", new "X-Rays"; "Semi-conductors - JEE MAIN": old "Semi", new "Semi-conductors"; "Kinematics – JEE Main 2019": both "Kinematics". The bug was real but not in the samples |
| E5 | grep for `warnings`, `findWarnings`, `aiState.summary`, `aiState.tokens` in `src/`: empty. `json.ts` never wrote or read `warnings`, so the JSON format and old saved files are unaffected |
| Google requests | 20 sent, all answered locally (implementer's log) |
| Real key, real student | not tested (user check E) |

## What's left
- Done after #14 (button copy): report has a "Save your work" card ("Save test file", "Download report (PDF)", each with a visible hint); home button is "Open saved test" with a hint. `.hint` in `app.css` (muted, 6.25:1 on white). No behaviour change.
- User check E, then one commit for all of #14.
- Done (after #14): "See last report" hides the "Save your work" card and shows "Retake the test" (goes to Choose test, saved choices pre-filled). Reports of new attempts, retakes included, keep the card. Flag `openState.savedReport`.
- Trivial, optional: popup title "Answer key needed" still shows after "Answer key complete."; could read "Answer key".
- Known limit (E4): a header with an unspaced hyphen as separator ("Kinematics-JEE Main") now falls back to "Chapter n".
- Key popup (user report): with the full 2019 PDF the current rule shows no popup (part A t3 run; #3: every sample question has an answer or a note, the 7 without an answer all have notes). The text the user saw is the split case after adding the key: the popup's first line counts questions without an answer, notes included, and updates live. Fixed by E3.
- Minor: on phones the tab row doesn't scroll to the current tab by itself (e.g. after Save & Next into a later chapter).
- Process: the implementer's checks sent 3 requests with question pictures from the sample PDFs to Google (fake key, so rejected; t1 and t3 didn't intercept). Later checks must block or fake every `generativelanguage` request.

## Open questions

| # | Question | Recommendation |
|---|---|---|
| Q1 | Questions are hidden now. Where do "Type guessed by the AI, please check" and the cut warnings (numbering, no picture, joined pieces, notes) go? | **AI-guess hint in the test**, one small line by the switch link for questions under 90% (0 of 297 so far). **Drop the cut warnings**: "no picture" already shows in the test, notes show on the report. Alternative: list both on the report |
| Q2 | The automatic type run fails or hits the daily limit: start anyway or block? | **Start anyway**: key types plus "options" by default, and Choose test shows "N question types couldn't be checked (reason); use the switch link". CLAUDE.md: if the AI fails, the test must still work. Alternative: add a "Try again" button there |
| Q3 | No answer key at all and the student has no key PDF: any escape? And a key that leaves a few answers missing? | **No escape**, as you said: only "Choose another PDF". Continue unlocks once the paper has at least one answer; if some are still missing it reads "Continue (N questions won't be scored)". Alternative: a small "Practice without scoring" link |
| Q4 | Visual direction | **A "Warm paper"** with system fonts: calm, readable, no outside request. B is bolder; its font needs Google Fonts (outside request) or a self-hosted file |
| Q5 | Include Part E (5 small leftovers from earlier features)? | **Yes, all five**: each is a few lines; E5 removes code the new flow leaves unused |

## Decisions by the user (2026-12-19)

| # | Answer |
|---|---|
| Q1 | "AI guessed this type" hint in the test, under 90% only; cut warnings dropped |
| Q2 | Start anyway; unchecked questions show as options; Choose test says how many and why |
| Q3 | No way past a missing key, only "Choose another PDF"; "Continue (N questions won't be scored)" when the key is partial |
| Q4 | Look A "Warm paper": system fonts, nothing loaded from outside |
| Q5 | All five E items |
