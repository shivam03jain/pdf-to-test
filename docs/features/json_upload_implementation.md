# Open a saved test (JSON) (#12)

> PLAN 2026-12-18. **Approved by the user 2026-12-18** with no edits; answers under "Decisions by the user".
> **VERIFY 2026-12-18 round 1: FAIL** (2 small fixes). **Round 2: PASS.** User check passed. **Done 2026-12-18.**
> Reuses `fromJson` from #8 (`src/export/json.ts`). Makes **no AI call by itself**.

## Summary
A second file input, "Open saved test (.json)", fills `extractState` from a #8 file and lands on the same "Found N questions / Start test" screen.
- No key needed. Chapter picker, timer, test and report work unchanged.

```mermaid
flowchart LR
    F[(name-test.json)] --> I[Open saved test<br/>input, no key needed]
    I --> C[clearQuestions + clearPages<br/>old URLs released]
    C --> FJ[fromJson<br/>checks, base64 to Blob]
    FJ -->|bad file| E[isn't a PDF to Test file]
    FJ --> X[extractState<br/>name, chapterNames, questions]
    X --> RQ[Found N questions<br/>Start test, Download]
    RQ --> T[Test, timer] --> R[Report<br/>topics: button, not automatic]
    RQ -.->|file has an attempt, Q2| SR[See last report]
    SR -.-> R
```

## Scope

| Area | In | Out |
|---|---|---|
| UI | "Open saved test (.json)" input under the PDF input, always visible. "Opening saved test..." while busy. Optional "See last report" button (Q2). "Find topics" button on the report for opened files (Q1) | Drag and drop, styling (#14) |
| UX | No key screen needed for a JSON. Bad file: #8's message where PDF errors show | History, recent files list, accounts |
| Frontend logic | `clearPages`, `openJson`, `openState`, `showReport`, two small `fromJson` fixes, AI buttons hidden without a key | Merging two files, editing a file, file versions other than 1 |
| Server | none | |
| Database | none; the file on the user's disk is the only copy | |

## What happens with AI (CLAUDE.md: re-upload makes no AI calls)

| Situation | Before #12 | With #12 |
|---|---|---|
| Types saved (`typeIsSure` or `typeProbability` set) | n/a | Nothing asked; `findTypes` skips them |
| Types not saved (file from before the type run) | n/a | "Find question types (N AI requests)" button, as for a PDF, **only if a key is set**; never automatic |
| Report, test questions all have saved topics | auto run, 0 requests | No run, no request |
| Report, some test questions without a topic (file saved before any test, or other chapters retaken) | auto Flash-Lite run | **Decided (Q1):** no auto run. Button "Find topics for N questions (k AI requests)" if a key is set; without a key: "Topics weren't saved for N questions. Add a Gemini key to find them." Missed questions without a topic show under "No topic found" |

- `k` = ceil(N / 40), as in #7.
- A paper read from a PDF keeps #7's automatic run.

## Choices

| What | Chose | Pros | Cons |
|---|---|---|---|
| Entry point | Separate "Open saved test (.json)" input, shown even without a key | Works with no key; clear label; PDF path untouched | Two inputs on the page |
| (alternative) | One input, `accept=".pdf,.json"` | One control | Must then show without a key, and a PDF would fail there; branching by extension |
| Where the logic lives | `src/export/open.svelte.ts`: `openState` + `openJson(file)` | Export module owns the file format, as in architecture.md | One new file |
| Screen after opening | Same "Found N questions" screen (`ReadQuestions`) | Picker, timer, test, download reused as is | Lists all pictures below, as for a PDF |
| Warnings | `findWarnings(questions)` run again | Same numbering warnings as the PDF; no AI, pure | none |
| Topics for opened files | Button, not automatic (Q1) | No AI call without the user knowing | One click for files saved before a test |
| Old pictures | `clearQuestions` (exists) + new `clearPages()` before reading | Old PDF's page images and URLs released; old pages stop showing | none |
| #8 leak fix | `toPicture` makes no URL; `read` adds URLs only after every check passed | 2-line change; a bad file leaves nothing behind | none |
| Attempt check | `fromJson` rejects an attempt whose ids aren't in `questions` or lack a response | "See last report" can't crash | 1 extra check |

## Size and speed

| File | Expected open time | Where it goes |
|---|---|---|
| 2019, 26.2 MB, 406 questions | about 2 s (Node measured 1.6 s for `JSON.parse` + `atob`) | `file.text()`, `JSON.parse`, `atob` per picture: main thread |
| 2024, 11.8 MB, 200 questions | under 1 s | same |

- Peak memory about 3× the file (text, parsed object, Blobs), about 80 MB for 2019; text and object freed after.
- Gotcha: `atob` blocks the page. Set the message, then `await file.text()` before parsing so it paints first. Step 4 checks it shows.

## Components

| Component | One-line job |
|---|---|
| `clearPages()` in `src/pdf/pdf.svelte.ts` | Revokes page URLs and empties `pdfState`; `renderPages` calls it instead of its own 3 lines |
| `fromJson` fixes in `src/export/json.ts` | URLs made only after all checks; attempt ids must exist and have responses |
| `src/export/open.svelte.ts` | `openState = { fromFile, attempt }`; `openJson(file)` clears old state, calls `fromJson`, fills `extractState` (`name`, `chapterNames`, `questions`, `total`, `warnings`) |
| `src/pdf/PdfUpload.svelte` | Adds the JSON input (always shown), shared `busy` / `message`, "Opening saved test..."; `ReadQuestions` moved out of the key block; PDF choose resets `openState` |
| `src/extract/ReadQuestions.svelte` | Type-run buttons only if a key is set; "N tokens" only when known; "See last report" if `openState.attempt` (Q2) |
| `showReport(attempt)` in `src/test/test.svelte.ts` (Q2) | Maps `questionIds` to question objects, sets responses and times, `screen = 'submitted'` |
| `Report.svelte`, `TopicsToRevise.svelte` | Auto topic run only when `!openState.fromFile`; otherwise the button / no-key line (Q1) |

## Steps

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| 1 | Add `clearPages()` (revoke URLs, `pages = []`, `total = 0`); `renderPages` uses it | `src/pdf/pdf.svelte.ts` | `npm run check` passes; a PDF still renders | done |
| 2 | `fromJson`: `toPicture` returns `{ blob, url: '' }`, `read` sets URLs after all checks; reject attempts with unknown ids or missing responses. Add 2 tests | `src/export/json.ts`, `src/export/json.test.ts` | `npm test` passes, incl.: a file whose 2nd question is bad calls `URL.createObjectURL` 0 times (spy); an attempt with an unknown id throws the "isn't a PDF to Test file" message | done |
| 3 | `open.svelte.ts`: `openState`, `openJson(file)`: `clearQuestions()`, `clearPages()`, `fromJson(await file.text())`, fill `extractState`, set `openState` | `src/export/open.svelte.ts` | `npm run check` passes | done (round 2: `fromJson` runs before clearing) |
| 4 | `PdfUpload`: JSON input (`accept=".json"`) always shown, PDF input only with a key, shared `busy`/`message`, "Opening saved test...", `ReadQuestions` outside the key block; PDF choose resets `openState` | `src/pdf/PdfUpload.svelte` | Browser, own port, no key: 2019 file shows "Opening saved test...", then "Found 406 questions", 24 chapter names in the picker; time logged once, then removed; a `.txt` renamed to `.json` shows the bad-file message; opening 2024 after 2019 leaves no 2019 pictures | done |
| 5 | `ReadQuestions`: type buttons need a key; tokens shown only when known | `src/extract/ReadQuestions.svelte` | No key + file saved before the type run: no type button, no "undefined tokens"; with a key the button appears; no network request to Gemini on opening (DevTools Network) | done |
| 6 | Topics on the report: auto run only for PDFs; for opened files the button or no-key line (Q1) | `src/report/Report.svelte`, `src/report/TopicsToRevise.svelte` | Opened 2024 report file, retake same chapters: 0 Gemini requests. Retake from a before-test file: button shows "Find topics for N questions (k AI requests)"; no request until clicked. PDF path still auto-runs | done (round 2: "No topic yet" until a run) |
| 7 | (Q2) `showReport(attempt)` + "See last report" button when the file has an attempt | `src/test/test.svelte.ts`, `src/extract/ReadQuestions.svelte` | 2024 report file: "See last report" shows the same score, time taken and topics as before; 0 Gemini requests | done |
| 8 | `npm run check`, `npm run build`, `npm test` | none | all pass | done |

**User check (about 3 min):**
- Forget the key, open your 2024 report file: Found 200 questions, no key asked.
- See last report: same score as when you saved it.
- Reload, open it again, Start test on another chapter, submit: the report offers "Find topics", nothing sent until you click.

## How it works

| File | Role |
|---|---|
| `src/export/open.svelte.ts` | `openState { fromFile, attempt }`; `openJson` runs `fromJson` first (a bad file keeps the open paper), then clears questions and pages, fills `extractState`, reruns `findWarnings` |
| `src/export/json.ts` | `toPicture` makes no URL; `read` checks attempt ids and responses, then makes URLs |
| `src/pdf/pdf.svelte.ts` | `clearPages()`, used by `renderPages` and `openJson` |
| `src/pdf/PdfUpload.svelte` | JSON input always shown, PDF input only with a key, "Opening saved test..."; PDF choose resets `openState` |
| `src/extract/ReadQuestions.svelte` | Type buttons need a key; tokens only if known; "See last report" |
| `src/test/test.svelte.ts` | `showReport(attempt)`: ids to questions, times, `screen = 'submitted'` |
| `src/report/Report.svelte`, `TopicsToRevise.svelte` | Auto topic run only if `!openState.fromFile`; else button or no-key note |

Gotchas:
- `showReport` uses `!` on lookups; safe because `fromJson` rejects unknown ids and `openState.attempt` is reset whenever a PDF or JSON is chosen.
- The report has no way back, so a retake after "See last report" needs a reload; `start()` then gives clean responses.
- The upload screen only shows when `testState.screen === 'off'`, so opening during a test isn't reachable. During a type run, `clearQuestions` bumps `run`, so the old run stops.
- With the key forgotten, a PDF's page pictures and questions stay on screen (no longer inside the key block). Harmless: no AI call without a key.

## Verification

| Check | Result |
|---|---|
| `npm run check` | pass, 0 errors |
| `npm run build` | pass (existing chunk-size warning) |
| `npm test` | 18 of 18 pass, incl. no URL on a bad file and unknown attempt id rejected |
| "0 min of 2 h" on See last report | real value: saved attempt took 1.4 s (scripted test) of a 120 min limit |
| Saved files (implementer, `impl12/dl`) | 2019 and 2024 before a test: `attempt: null`; 2024 report: 50 ids, 5 answers, no topics as saved by the app |
| `showReport` with ids not in the paper | not reachable: `fromJson` check + `openState` reset |
| Opening during a test or type run | not reachable during a test; type run stops safely |
| Bad file while a paper is open (round 2) | pass: `fromJson` runs first; implementer: 2024 then bad.json keeps 200 questions |
| Topic label before Find topics (round 2) | pass: "No topic yet (48)" until a run, "No topic found" after |
| Round 2 `npm run check` / `build` / `test` | pass / pass / 18 of 18 |
| Browser: open times (2019 2.0 s, 2024 1.0 s), 0 Gemini requests on open | implementer-reported, not re-run by the verifier |
| Real Gemini key, Firefox/Safari, user click-through | not tested |

## What's left

- User check (see Steps).
- For #14: a back button on the report, so a retake needs no reload.

## Open questions

| # | Question | Recommendation |
|---|---|---|
| Q1 | Report for an opened file, test questions without a saved topic: what happens? | **A button "Find topics for N questions (k AI requests)"**, no auto run; without a key a one-line note. Other options: auto run as for PDFs (breaks "no AI calls"), or never offer topics (report loses topics for files saved before a test) |
| Q2 | Add "See last report" for files with an attempt, now? | **Yes.** About 10 lines (`showReport` + a button), and the attempt is already saved; otherwise it is unused. Leaving the report still needs a reload, as today |
| Q3 | Entry point: separate "Open saved test (.json)" input, or one input for both? | **Separate**, shown without a key. One shared input would have to appear before the key and then fail for PDFs |

## Decisions by the user (2026-12-18)

| # | Answer |
|---|---|
| Q1 | "Find topics for N questions (k AI requests)" button, never automatic; one-line note without a key |
| Q2 | Add "See last report" now |
| Q3 | Separate "Open saved test (.json)" input, shown without a key |
