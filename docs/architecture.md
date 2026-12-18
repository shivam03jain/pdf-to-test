# Architecture

> Built so far: the app shell (`src/main.ts` mounts `src/App.svelte`, which routes the screens; design tokens and base styles, look "Warm paper", in `src/app.css`, #14), `key` and `pdf`.
> `extract` Part A (pictures, answers) is built; the AI part (type, Decision 2) is built too. `report` (#7) is built: score and topics (Flash-Lite). `export` JSON download (#8), open (#12) and PDF report (#13) are built. Separate answer key PDF (#4) is built in `extract` and `pdf`.
> Replace "planned" with real paths as modules get built.

**Screens** (#14): Home → Preparing (key popup if answers are missing) → Choose test → Instructions → Test → Report → "New test from this paper" → Choose test. An opened JSON goes straight to Choose test.

```mermaid
flowchart LR
    key[key] --> ai
    pdf[pdf] -->|page images,<br/>positions| extract[extract]
    extract <-->|pictures,<br/>type| ai[ai]
    report <-->|pictures,<br/>topics| ai
    extract -->|questions| test[test]
    test --> report[report]
    report --> exportM[export]
    exportM -.->|JSON re-upload| test
```

## What lives where

| Module | Responsibility | Path | Status |
|---|---|---|---|
| key | BYOK input, setup guide, key in memory and remembered on the device by default (can be unticked) | `src/key/` | done |
| pdf | Pick a PDF, render its pages to JPEGs (pdf.js), keep them in memory. Decoder and font files: `public/pdfjs/`, copied by `npm install`, not in git | `src/pdf/` | done, incl. positions (#3, A1) and `readPositionsOnly` for a key PDF (#4) |
| ai | **Only** place that calls the AI provider | `src/ai.ts` | key check, `findType` (Decision 2), `findTopics` (Flash-Lite, #7), shared `readBody` for errors: built |
| extract | Questions, pictures, answers. **All** cutting and key rules: `cut.ts`, incl. `isKeyPage`, `readKeyFile` (#4). `addKeyFile` fills missing answers from a separate key PDF. `Preparing.svelte` (#14, replaces `ReadQuestions.svelte`): render, cut, key popup, automatic type run; no questions shown | `src/extract/` | done (#3); separate key PDF done (#4); Preparing done (#14) |
| test | CBT-style test screen (#6): Choose test (`ChooseTest.svelte`, #14), instructions, question, keypad, palette, submit summary. Timer: #11 | `src/test/` | done (#6). Timer (#11, `Timer.svelte`, `time.ts`): done. #14: Choose test, split Instructions, fixed-bottom layout, phone palette overlay; `StartTest.svelte` deleted |
| report | `score.ts` (pure, Vitest), summary per chapter/part, question review, topic run (`report.svelte.ts`), topics to revise | `src/report/` | done (#7) |
| export | `json.ts`: `toJson` / `fromJson` (pure, Vitest); `DownloadJson.svelte` (#8); `open.svelte.ts`: `openState`, `openJson` (#12, no AI calls). `reportPdf.ts`: `ascii`, `buildReportPdf` (pure, jsPDF loaded on click, Vitest); `DownloadPdf.svelte` (#13) | `src/export/` | JSON download (#8) and open (#12) done; PDF report (#13) done |

## Shared data shape

**Page images** (built, `src/pdf/pdf.svelte.ts`), in memory only:
- `pdfState.pages`: `{ blob, url }[]`, where `pages[0]` is page 1. `blob` is the JPEG, `url` is for `<img src>`.
- `pages[i].positions`: `{ height, words, images }`, words and embedded pictures, page width = 1000 (`readPositions`).
- All pages are ready when `pdfState.total > 0 && pdfState.pages.length === pdfState.total`.

**Questions** (built, `src/extract/question.ts`), in memory only, in `extractState`:

| `Question` field | Meaning |
|---|---|
| `id`, `chapter`, `number` | "3-12", 3, 12. `chapter` goes up after an answer key (and when the numbering restarts at 1) |
| `picture`, `pieces` | `{ blob, url }` or null; how many pieces it was joined from |
| `type`, `typeIsSure` | `'options'` or `'number'`; true if the answer key settles it |
| `labels` | Button labels: a-d, A-D or 1-4; empty for number answers |
| `answer`, `note` | `answer` is `''` if the key has no usable one (not scored); `note` is the key's remark |
| `topic` | `''` after #3; filled by #7's topic run (Flash-Lite), only for questions in the test |
| `typeProbability` | Decision 2's probability for `type` (#3, B1); null if the key settled it or not asked yet |

**Key summary** (built, #4, wording #14): `extractState.keySummary`: "filled x of y missing answers; n are notes, not scored: …", or the read error; cleared with the paper.
- Missing answer (key popup, #14) = no answer **and** no note.

**Chapter names** (built): `extractState.chapterNames`, index = chapter − 1, `[]` if the page headers don't give them; `chapterName(n)` falls back to "Chapter n". #8 must save it.

**Test answers** (built, `src/test/test.svelte.ts`), in memory only, in `testState`:
- `screen`: `'off' | 'preparing' | 'setup' | 'instructions' | 'test' | 'submitted'` (#14); #7 reads answers once it is `'submitted'`.
- `minutes` (#14): the chosen time, null = no limit; `questions` + `minutes` are set by `choose()` on Choose test and kept for Back and "New test from this paper". `home()` drops the paper.
- `startedAt`, `endsAt` (null = no limit), `endedAt`, `timeUp` (#11): set by `begin(chosen, minutes)` and `submit(timeUp)`; the report shows the time taken.
- `questions`: the questions in the test (chosen chapters or parts of 50), same objects as in `extractState`, paper order. `responses` holds only these.
- `responses[question.id]`: `{ answer, marked, visited }`. `answer` is a label or the number as typed, `''` if none; it counts even if `marked` (NTA). Unsaved drafts are never stored.
- The switch link changes `question.type` and `labels` in `extractState`.

**Report** (built, `src/report/`), in memory only:
- Results: `judge(question.answer, responses[id].answer)` → `'right' | 'wrong' | 'unattempted' | 'notScored'`; marks +4 / −1 / 0.
- `topicState`: `{ running, progress, message, skipped, summary }`; topics themselves live in `question.topic`.
- `topicGroups(missed, running)`, `names(questions)` in `report.svelte.ts`: shared by the screen and the PDF (#13).

**PDF report** (built, `src/export/reportPdf.ts`, #13): `PdfData = { title, lines, topics, questions: { heading, picture: Uint8Array | null, lines }[] }` → Blob; all text through `ascii()`.

**Test JSON** (built, `src/export/json.ts`, #8): `TestFile` = `{ app: 'pdf-to-test', version: 1, savedAt, name, chapterNames, questions, attempt }`.
- `questions`: every question of the paper, the `Question` fields with `picture` as a `data:image/jpeg;base64,...` string or null.
- `attempt`: `{ questionIds, responses, startedAt, endsAt, endedAt, timeUp }`, null before a test.
- `fromJson` checks every field and rejects anything else; `extractState.name` = PDF name without `.pdf`.

**Opened file** (built, `src/export/open.svelte.ts`, #12): `openState = { fromFile, attempt }`.
- `fromFile`: the report runs no topics by itself, only on "Find topics". `attempt`: used by `showReport` ("See last report").
- `clearPages()` (`src/pdf/pdf.svelte.ts`) releases page URLs when a new PDF or JSON is opened.
