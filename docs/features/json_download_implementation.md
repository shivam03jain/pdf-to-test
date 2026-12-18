# Download JSON (#8)

> **VERIFY 2026-12-18: FAIL** (`fromJson` trusted the file). **VERIFY round 2: PASS.** User check passed. **Done 2026-12-18.**
> PLAN 2026-12-18. **Approved by the user 2026-12-18** with no edits; answers under "Decisions by the user".
> Next: #12 (re-upload to retake) reuses `fromJson` from this feature and must make no AI calls.

## Summary
One "Download test (JSON)" button saves the whole paper (pictures, key, types, labels, notes, chapter names, topics) and, after a test, the attempt.
- `toJson` / `fromJson` are pure and round-trip tested, so #12 only wires an upload.

```mermaid
flowchart LR
    E[extractState<br/>questions, chapterNames, name] --> TJ[toJson<br/>pictures to base64,<br/>key check]
    T[testState<br/>responses, times<br/>after Submit only] -.-> TJ
    TJ --> B[Blob + object URL<br/>a download click]
    B --> F[(name-test.json<br/>11 to 24 MB)]
    F -.->|#12| FJ[fromJson<br/>version check,<br/>base64 to Blob]
    FJ -.-> E2[Question objects<br/>topics already set,<br/>no AI calls]
```

## Scope

| Area | In | Out |
|---|---|---|
| UI | One button, in two places: below "Found N questions" (once the type run isn't running) and on the report (disabled while topics run). "Preparing..." while building | Upload (#12), PDF report (#13), styling (#14) |
| UX | File named after the PDF: `Challenge 3_Top 200 ... Physics-test.json` | Choosing what to include, shrinking pictures (Q3) |
| Frontend logic | `src/export/json.ts`: type, `toJson`, `fromJson`, Vitest round trip. `extractState.name` | Rebuilding state from the file (#12), showing a saved report again |
| Server | none | |
| Database | none; the file on the user's disk is the only copy | |

## File format (version 1)

```ts
// src/export/json.ts
export type SavedQuestion = Omit<Question, 'picture'> & {
  picture: string | null // "data:image/jpeg;base64,..." ; null if none was found
}
export type Attempt = {
  questionIds: string[] // testState.questions, paper order
  responses: Record<string, Response> // { answer, marked, visited } by id
  startedAt: number // ms since 1970, as in testState
  endsAt: number | null // null = no time limit
  endedAt: number
  timeUp: boolean
}
export type TestFile = {
  app: 'pdf-to-test' // fromJson rejects anything else
  version: 1 // fromJson rejects other versions
  savedAt: string // new Date().toISOString()
  name: string // PDF file name without ".pdf"
  chapterNames: string[] // index = chapter - 1; [] = "Chapter n"
  questions: SavedQuestion[] // ALL questions of the paper (Q4), not only the test's
  attempt: Attempt | null // null when downloaded before a test
}

export async function toJson(paper: { name: string; chapterNames: string[]; questions: Question[] },
                             attempt: Attempt | null, key: string): Promise<string>
// Throws if the result contains `key` (when key isn't '').
export async function fromJson(text: string): Promise<{ name: string; chapterNames: string[];
                             questions: Question[]; attempt: Attempt | null }>
// Throws "This isn't a PDF to Test file, or it's from a newer version." on bad JSON, app or version.
// Rebuilds picture as { blob, url } via fetch(dataUrl).blob() + URL.createObjectURL.
```

| Field rule | Why |
|---|---|
| Each question is built field by field, never `...question` | A field added later can't slip into the file unseen |
| `topic` saved as is | `findAllTopics` skips questions with a topic, so #12 sends no Flash-Lite request for them |
| `type`, `labels` saved after the "switch" link | The student's fix is kept |
| `typeIsSure`, `typeProbability` saved | Decision 2 isn't asked again (`findTypes` skips non-null) |
| Pretty print: no (`JSON.stringify(file)`) | Smaller; the pictures dominate anyway |

## Size and speed (estimates)

| Paper | Questions | Pictures (measured in #3, JPEG 0.85) | JSON with base64 (×4/3) |
|---|---|---|---|
| 2022, 2023, 2024, 2025 | 200 each | 8 to 11 MB | about 11 to 15 MB each |
| 2019 | 406 | about 16 to 20 MB (estimate, 2×) | about 21 to 27 MB |

- Attempt, ids, notes and topics add under 100 KB.
- Measured in Node on 15 MB of bytes: base64 645 ms, `JSON.stringify` 27 ms. Expect about 1 s per paper; step 4 measures the real numbers.
- Peak memory while building: pictures (already held) + base64 strings + JSON string + Blob, about 3× the file, so about 75 MB for 2019. Released after the click.

## Making the file in the browser

| Step | How |
|---|---|
| Blob to base64 | `new Uint8Array(await blob.arrayBuffer())`, `String.fromCharCode` on 32 KB chunks, then `btoa`. Works in browsers and in Vitest (Node 26) |
| Base64 to Blob | `await (await fetch(dataUrl)).blob()`; works for `data:` URLs in browsers and Node |
| Save | `new Blob([text], { type: 'application/json' })`, `URL.createObjectURL`, a temporary `<a download="...">`, `click()`, then `URL.revokeObjectURL` |
| Key check | `toJson` throws if the text contains the key; the button shows "Not saved: the file would contain your API key" |

## Choices

| What | Chose | Pros | Cons |
|---|---|---|---|
| Files | One format; `attempt` is null before a test (Q1) | One type, one parser for #12 | File after a test carries a little unused data until a "see report again" feature |
| Button places | Before the test and on the report, same component (Q2) | Saves the type run even if the test isn't taken; report file has topics | Two places to place it |
| Pictures | Kept as they are, base64 JPEG in a data URL (Q3) | No quality loss, no extra code | 11 to 27 MB per file |
| Questions saved | All of the paper (Q4) | #12 can retake other chapters | Bigger than saving only the test's |
| Base64 | Chunked `btoa` | No tsconfig change, works in Node tests | `Uint8Array.toBase64` is shorter, but needs `lib: esnext` and Chrome 140+ / Safari 18.2+ |
| Picture in JSON | Data URL string | Self-describing; `fetch` decodes it in one line | 23 extra characters per picture |
| Version | `app` + `version: 1`, exact match | #12 rejects unknown files simply | No migration; a v2 needs its own reader |
| File name | `<PDF name>-test.json`, via new `extractState.name` | Easy to tell papers apart | One new field, set in `PdfUpload` |
| Privacy | Field-by-field build + text check for the key + test | Key can't leak even if a note held it | The check scans 24 MB once (a few ms) |

## Steps

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| 1 | Add `name: ''` to `extractState`, reset in `clearQuestions`; set it in `PdfUpload.choose` after `clearQuestions` (file name without `.pdf`) | `src/extract/extract.svelte.ts`, `src/pdf/PdfUpload.svelte` | `npm run check` passes | done |
| 2 | Write the types, `toJson` and `fromJson` per "File format", with Vitest tests | `src/export/json.ts`, `src/export/json.test.ts` | `npm test` passes: 2 questions (one with picture bytes, one `null`) and an attempt round-trip to equal fields and identical picture bytes and type; `attempt: null` round-trips; bad JSON, `app` other than `pdf-to-test` and `version: 2` throw the message; a note containing the key makes `toJson` throw; a question object with an extra field doesn't add it to the file. `npm run check` passes | done (round 2: `fromJson` checks every field) |
| 3 | `DownloadJson.svelte`: button, "Preparing...", Blob download, key-check message. Place it in `ReadQuestions.svelte` (next to `StartTest`, when `!aiState.running`) with `attempt = null`, and in `Report.svelte` (disabled while `topicState.running`) with the attempt from `testState` | `src/export/DownloadJson.svelte`, `src/extract/ReadQuestions.svelte`, `src/report/Report.svelte` | `npm run check` and `npm run build` pass. In the browser (own port): 2024 before a test downloads `...2024 Physics-test.json` with `attempt: null`; after a test the file has `attempt` and topics for the test's questions; `grep -c` of the key on both files gives 0 | done (report file checked for 2024 only) |
| 4 | Measure: file size and build time for the 5 sample papers, logged once in the console during the check, then the log removed. Record them in "How it works" | none (temporary log) | Table of 5 sizes and times recorded here | done (verified: sizes match the files) |

**User check:** upload 2024, download before the test, take a short test, download on the report.
- Both files appear with the PDF's name; size about 11.8 MB for 2024.
- Searching each file for the start of your key finds nothing.
- The report's button stays greyed out until topics finish; the second file has your answers and topics.

## How it works

| File | Role |
|---|---|
| `src/export/json.ts` | `TestFile` types; `toJson` copies fields one by one, pictures as data URLs (32 KB chunks + `btoa`), throws if the text contains the key; `fromJson` checks `app`/`version` and copies every field with a type check; pictures must match `^data:image/(jpeg\|png);base64,` and are decoded with `atob` (no `fetch`); any failure gives the "isn't a PDF to Test file" message |
| `src/export/json.test.ts` | 7 tests: round trip with picture bytes, attempt null, bad files, key check, extra fields dropped, unsafe or malformed files rejected, extra fields in a file dropped |
| `src/export/DownloadJson.svelte` | Button (disabled while building or `disabled`), Blob + object URL, `<a download>`, revoke right after `click()` |
| `src/extract/extract.svelte.ts`, `src/pdf/PdfUpload.svelte` | `extractState.name` = PDF name without `.pdf`, reset by `clearQuestions` |
| `src/extract/ReadQuestions.svelte`, `src/report/Report.svelte` | Button after Start test (`attempt={null}`); on the report with the attempt from `testState`, disabled while topics run |

Gotchas:
- The key check uses `keyState.value`, so it also covers a key kept only in memory (unticked "remember").
- Short strings like `AIza` can appear by chance inside base64 pictures (2025 file has one); only the full key is checked.
- Odd characters in the PDF name: the browser cleans the `download` name itself (`/`, `:` etc. replaced).

Measured (implementer, Chrome, before a test):

| Paper | Questions | File | Build time |
|---|---|---|---|
| 2019 | 406 | 26.2 MB | 2.6 s |
| 2022 | 200 | 14.0 MB | 1.4 s |
| 2023 | 200 | 12.7 MB | 1.5 s |
| 2024 | 200 | 11.8 MB (report file: same, + attempt and topics) | 1.3 s |
| 2025 | 200 | 16.7 MB | 1.8 s |

Lowest free memory during the runs: 1.9 GB.

## Verification

| Check | Result |
|---|---|
| `npm run check` | pass, 0 errors |
| `npm run build` | pass (existing chunk-size warning) |
| `npm test` | 14 of 14 pass |
| Downloaded files (5 before a test, 2024 after) | `app`, `version: 1`, all questions with pictures, the 12 planned fields only; 2019 has 24 chapter names |
| 2024 report file | attempt of 50 questions, topics for those 50 (topics came from a stand-in, not real Flash-Lite) |
| Key in files | test key not found in any file |
| Double click | button disabled while building (`busy`) |
| Object URL | revoked after `click()`; downloads worked in Chrome |
| Edited or untrusted file in `fromJson` (round 2) | pass: field-by-field copy, `http:` picture and wrong `labels` rejected by tests |
| `npm test` (round 2) | 16 of 16 pass; `npm run check` 0 errors |
| Fresh 2019 download (round 2, headless Chrome, own port) | 26.2 MB, built in about 1.1 s, no error, test key not in the file |
| 2019 file back through `fromJson` (Node) | 406 questions, 406 pictures, 24 chapter names; 1.6 s including `JSON.parse` and `atob`; re-encoding gives identical questions |
| Real Gemini key, Firefox / Safari download, user's click-through | not tested |

## What's left

- User check (see Steps).
- Small (for #14): if `fromJson` fails halfway, the object URLs already made aren't released (bad files only).
- #12 wires the upload to `fromJson`.

## Open questions

| # | Question | Recommendation |
|---|---|---|
| Q1 | Save the student's attempt (answers, marks, times) in the file too, or only the paper? | **Yes, include it.** A few KB; otherwise it's lost on reload. #12 ignores it; a later feature can show the report again |
| Q2 | Button before the test, on the report, or both? | **Both**, same component. Before: no repeat of the type run. Report: adds topics (no Flash-Lite in #12) and the attempt |
| Q3 | Shrink pictures when saving (for example 1200 px, JPEG 0.8: about 7 to 14 MB instead of 11 to 27)? | **No.** Pros of shrinking: half the size. Cons: small subscripts get harder to read, extra canvas code, slower save. Revisit if files prove too big |
| Q4 | Save all questions of the paper, or only those in the test? | **All.** #12 can then retake other chapters. Only the test's would be smaller, but the rest would need the PDF and AI again |

## Decisions by the user (2026-12-18)

| # | Answer |
|---|---|
| Q1 | Include the attempt (`attempt` null before a test) |
| Q2 | Button in both places, same component |
| Q3 | No shrinking; pictures saved as they are |
| Q4 | All questions of the paper |
