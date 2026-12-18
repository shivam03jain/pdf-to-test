# Questions from the PDF (#3)

> Design changed and approved by the user on 2026-12-18: questions are **cut out of the PDF as pictures**, not retyped by AI.
> **Done 2026-12-18.** Parts A and B built and verified; both user checks passed.
> **Part B changed 2026-12-18 (user):** topics move to #7; the type comes from **Gemini Decision 2**, tried first in B1 (user test). Flash-Lite is no longer used in #3.

## Summary
Code finds each question, cuts out its picture and reads the answer key. Gemini Decision 2 only decides the type (options or number) where the key can't tell. Topics: #7.

```mermaid
flowchart LR
    P[pdf.js] -->|page images +<br/>positions| C[cut.ts<br/>find questions, read key]
    C --> J[Cut and join pictures]
    J --> Q[(Questions)]
    Q -->|unsure only,<br/>1 picture per request| A[Decision 2]
    A -->|type + probability| Q
    Q --> L[List + warnings]
```

| Part | Steps | AI |
|---|---|---|
| A. Pictures and answers | A1 to A3, then **STOP: user check 1** | none |
| B. Type | B1, then **STOP: user test**, B2, then **STOP: user check 2** | Gemini Decision 2 |

## Scope

| Area | In | Out |
|---|---|---|
| UI | List of pictures with answer and type; warnings; one button for the AI part | Styling, test UI (#6), topics (#7) |
| UX | Part A runs by itself after rendering; AI only on a button press; clear message if a PDF doesn't fit | Editing (#9), keeping results after a reload (#8) |
| Frontend logic | Positions, cutting, key in the same PDF, labels, type | Separate answer PDF (#4), other cutting methods, scans, topics (#7) |
| Server | none | |
| Database | none, memory only | |

## Why the design changed: checkpoint with Flash-Lite (2026-12-18, user's key)

| Check | Result |
|---|---|
| Questions found | 43 of 43 |
| Answer key, 200 answers | 200 right |
| Question text | **3 of 21 wrong** (checked in two sets) |
| Diagram boxes | **6 of 24 unusable**, several others clipped |
| Hydrogen | Only "high demand" errors, so it's dropped (user) |

## Cutting test (2026-12-18)
The five sample PDFs, 1,206 questions.

| Check | Result |
|---|---|
| Question has its own complete picture | 1,206 of 1,206: all seen as thumbnails, 63 close up |
| Dark ink left outside the cuts | None, apart from masked text, month labels, links and QR codes |
| Answers | 1,206 found; 1,194 match a second tool, the rest weren't cross-checked |
| Cosmetic flaws | 2022 Q31 and 2024 Q193 show part of the next line; about 5 include a bit of a link, QR code, heading or line |
| Cutting by question numbers only | 94%, so not chosen |

- ⚠️ **The rules were tuned on these same five PDFs, all from one publisher.** Other papers are untested.
- ⚠️ **The AI's accuracy on type is unmeasured** until user check 2.
- Repeated in the browser by the app itself in VERIFY (see "Verification"): same results, and the 12 unmatched answers are now checked too.

## Choices

| What | Chose | Pros | Cons |
|---|---|---|---|
| Showing a question (user) | Picture cut from the PDF, real buttons below (#6) | Wording, formulas and diagrams can't be misread | Text can't be edited or searched; bigger files |
| Finding questions | Number positions + embedded pictures | 1,206 of 1,206 in the samples | Only for PDFs built this way |
| PDFs that don't fit (user) | "Can't cut this PDF yet" | Simple, honest | Scans and typed papers can't be used yet |
| Answers, labels | Read from the key by code | Exact, no quota | Key must be real text in the same PDF |
| Type | Key decides where it can, AI elsewhere | 784 of 1,206 need no AI | The other 422 depend on the AI |
| Topic (user, 2026-12-18) | Not in #3; found by Flash-Lite when the report is made (#7) | #3 stays about the test; topics only matter for the report | One more AI step later |
| Sent to the AI | One cut picture per request, unsure questions only | Split questions arrive whole; 129 requests for 2024, far under 10,000 a day | Many small requests |
| Type model (user) | Gemini Decision 2, `choice` question, after a user test | Built for classifying; gives a probability per answer; free tier | Not tried on these pictures yet; free-tier data used to improve Google's products |
| Pacing (user) | Per minute, send as many as fit both limits, 10 at a time; the rest in the next minute | Shortest wait without hitting limits | Tokens per picture unknown until the test |

## Shared type
`src/extract/question.ts` (replaces `Question`, `Diagram` and `PrintedAnswer`).

```ts
import type { PageImage } from '../pdf/pdf.svelte'

export type Question = {
  id: string // chapter and number, such as "3-12"
  chapter: number // 1, 2, 3...: goes up when the numbering restarts
  number: number // as printed
  picture: PageImage | null // null if none was found
  pieces: number // 2 or more: joined from several places, worth checking
  type: 'options' | 'number'
  typeIsSure: boolean // true if the answer key settles the type
  labels: string[] // button labels, such as a to d; [] for number answers
  answer: string // '' if the key has no usable answer: not scored
  note: string // remark printed in the key, '' if none
  topic: string // '' in #3; filled in #7
  typeProbability: number | null // Decision 2's probability for `type`; null if the key settled it or the AI hasn't answered
}
```

## Cutting rules (`src/extract/cut.ts`)
All of them stay in this one file, as plain functions. No settings or plug-ins for other layouts yet.
Units: page width = 1000, from the top left. Full code is under "Tested code".

| # | Rule | Why, with a case to test |
|---|---|---|
| 1 | Join words that touch (gap under 3, same line within 6) | "8." is stored as "8" and "." on 2019 p10 |
| 2 | Ignore everything above 60 and below 96.5% of the page height | Header, footer, page numbers |
| 3 | Skip pages with "FILL YOUR". Pages with "ANSWER KEY" are keys, unless they mention an index, chapters or questions | Empty tables on 2025 p37 and 38; covers |
| 4 | A question number is 1 to 3 digits and a dot, alone in its word | |
| 5 | Ignore square pictures narrower than 130 | QR codes |
| 6 | Column: left if the middle is below 490, else right | |
| 7 | Order: section, column, then height. Pictures sort by a point up to 50 below their top | A picture can start above its number |
| 8 | A centred heading (crosses 498 to 502) starts a new section, **unless a picture runs past it** | See below |
| 9 | A picture belongs to the last number before it, also across columns and pages | 2025 Q67 continues on p15 |
| 10 | Pictures of one question in the same column and section become one piece; otherwise a new piece | 43 questions have 2 pieces |
| 11 | After a key, the next number starts a new chapter. **A4 adds:** a number 1 also starts one | 2019 has 24 chapters, each from 1 |

**Rule 8 broke the first version.** It split only when the numbers would otherwise be out of order. The numbers looked fine, but the second piece went to the wrong question:

| Case | The piece at the top right belongs to | It went to |
|---|---|---|
| 2024 p7 | Q25 | Q27 |
| 2024 p27 | Q172 | Q173 |
| 2022 p32 | Q154 | Q157 |
| 2023 p17 (opposite case) | Q97: a picture runs past "CAPACITORS", so **no** split | |

Number checks can't catch this kind of mistake. That's why questions in 2 pieces are listed for the student.

## Answer key rules (`src/extract/cut.ts`)

| # | Rule | Case to test |
|---|---|---|
| 1 | A row starts with a number and a dot; text stuck to it is the answer | "11.d" is one word in 2019 p66 |
| 2 | A number **without** a dot counts if it's directly below the number before it (same x within 8, under 60 lower) | "31" in the other four PDFs |
| 3 | Other words go to the closest row (under 30 away) whose number is 8 to 190 to the left | 2025 Q186: a three-line cell, "1 (Although ¼ is answer NTA gave option 1)" |
| 4 | In a line, drop a word 20 or more to the right of the one before | Adverts: "EDUNITI APP" after 2024 Q188, "CLICK FOR SOLUTION" after 2019 p50, Q13 |
| 5 | The key belongs to the chapter before it | |
| 6 | Answer = a leading a-d or number; the rest is the note | "3 (Exact answer should be 2469.3)" gives 3 and a note |
| 7 | No leading value: `answer` is '', the whole text is the note | 7 questions: 2019 1-11, 12-8, 22-15; 2024 Q20, 23, 102, 198 |

## Labels and type

| Key of this PDF | Answer | Type | Labels |
|---|---|---|---|
| Has letters (2019, 2022) | letter | options, sure | a-d or A-D, same case as the key |
| Has letters | number, also 1 to 4 | number, sure | none |
| Only numbers (2023, 2024, 2025) | 1, 2, 3 or 4 | **AI decides** | 1-4 if options |
| Only numbers | anything else, such as 0, 5 or 0.20 | number, sure | none |
| Any | '' | **AI decides** | letters or 1-4, as the key |

- Before the AI answers, or if it fails: options.
- Keep `labels` and `type` in step: changing the type changes the labels.

| PDF | 2019 | 2023 | 2024 | 2022 | 2025 |
|---|---|---|---|---|---|
| Key settles the type | 403 | 78 | 71 | 200 | 32 |
| AI decides | 3 | 122 | 129 | 0 | 168 |

## Steps

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| A1 | **Positions.** After rendering a page, also keep its words and picture rectangles as `positions` in `pdfState.pages` | `src/pdf/pdf.svelte.ts` | In the browser, 2025 p14 has the words "63." to "67." and 2025 p15 a picture near (44, 83), 436 × 645. Page images look as before. `npm run check` passes | built, verified |
| A2 | **Rules.** Cutting, key, labels and type | `src/extract/cut.ts`, `src/extract/question.ts` | In the browser: 406 / 200 / 200 / 200 / 200 questions (2019, 2023, 2024, 2022, 2025), none without a picture or printed answer. 2, 12, 2, 14, 13 questions in 2 pieces. Every case named in the rule tables is right. Type counts match the table above | built, verified |
| A3 | **Show it.** Cut and join the pictures, show the list and warnings. Remove the old Part A | `src/extract/extract.svelte.ts`, `src/extract/ReadQuestions.svelte`, `src/pdf/PdfUpload.svelte`, `src/ai.ts` | All "Part A checks" pass | built, verified |
| A4 | **Numbering restart.** Start a new chapter also when the number is 1: `if (chapterEnded \|\| number === 1) chapter++` | `src/extract/cut.ts` line 117 | The generated restart PDF (1, 2, 1, 2, then one key) gives ids 1-1, 1-2, 2-1, 2-2, and the first two have no answer instead of a wrong one. The five sample PDFs give identical output. `npm run check` passes | done |
| | **STOP. USER CHECK 1** | | The user agrees with the pictures and answers | done (user, 2026-12-18) |
| B1 | **Decision 2, paced run.** `findType` in `ai.ts`; a button that asks it about every unsure question in per-minute batches; 429 resends only what failed, **stopping on a daily limit or after 3 consecutive 429s**; other errors stop with Google's message. Shows probability and tokens per question, summary lines, and a test-only picture-detail choice (low / medium) | `src/ai.ts`, `src/extract/question.ts`, `src/extract/cut.ts` (new field = null), `src/extract/extract.svelte.ts`, `src/extract/ReadQuestions.svelte` | "B1 checks" pass | built, verified (round 2) |
| | **STOP. USER TEST: Decision 2 on 2024** (real key) | | The user reports the summary lines; we choose: keep Decision 2, the resolution and the threshold, or fall back | done 2026-12-18: 48 of 48 right, keep Decision 2 at low |
| B2 | **Make it robust.** Rest of the failure table, "try again" for the questions not done, mark answers under the threshold, remove the detail choice | `src/ai.ts`, `src/extract/extract.svelte.ts`, `src/extract/ReadQuestions.svelte` | "B2 checks" pass | built, verified |
| | **STOP. USER CHECK 2** (real key) | | The user says the types are right enough | passed 2026-12-18: 2025, 168 of 168 right |

## Part A details

**A1:** call `readPositions(page)` after `page.render(...)` and before `page.cleanup()`. The type becomes `PageImage & { positions: PagePositions }` for pages.

**A3: pictures**
- Scale = page image width / 1000. Draw a question's pieces below each other, left-aligned, on a white canvas as wide as the widest piece. No margin: it would show neighbouring text.
- Draw from the page JPEGs (`createImageBitmap(blob)`), save as JPEG 0.85. Measured for a 200-question paper: 8 to 11 MB, at most 137 KB per question.
- Shared state `extractState` in `extract.svelte.ts`: the questions, plus progress and message. A new PDF clears it and releases the old picture urls, as `renderPages` does.
- Starts by itself when all pages are ready. No AI, no button.

**A3: list**, per question: number, picture, "Answer: …" or "No answer, won't be scored", the note, type, labels.

**A3: warnings**

| Case | Message |
|---|---|
| No questions, or under half have a picture | "Can't cut this PDF yet. It needs numbered questions stored as pictures, like the Eduniti papers." Show no list |
| Numbers in a chapter don't go 1, 2, 3… | "Check the numbering: after question 12 comes 14." |
| Question without a picture | "No picture: 5, 9" |
| Question without a printed answer | "No answer found: 31" |
| Key has a note | "Note in the answer key: 20, 23" |
| 2 or more pieces | "Joined from several pieces, please check: 25, 172" |

Add the chapter if there is more than one, such as "chapter 3, question 12". "Under half" is our own limit, not measured.

**A3: remove**

| File | Remove |
|---|---|
| `src/ai.ts` | `MODELS`, `Model`, `readPages`, the prompt, the schema, the reply types, the `console.log`. Keep `checkKey`, `toBase64`, `STRING`, `list`, `object`; take the request and error handling into B1 |
| `src/extract/ReadQuestions.svelte` | Page range, model dropdown, text list |
| `src/pdf/PdfUpload.svelte` | The "one free AI request per page" warning |

If `npm run check` reports a helper as unused after A3, remove it and add it back in B1.

**Part A checks**

| Check | Expected |
|---|---|
| Choose each sample PDF | Counts as in A2, pictures in order, **no request to Google** |
| 2024 Q25 and Q172, 2022 Q154, 2025 Q67, 2023 Q97 | Both pieces, in the right order |
| 2025 Q186, 2024 Q20 | "1" with a note; no answer, with a note |
| A generated PDF with typed text only, and a scan | "Can't cut this PDF yet…" |
| Choose another PDF | Old list is gone |
| `npm run check`, `npm run build` | 0 errors; no new dependency |

The picker still needs a saved key (#1); any text works for these checks.

## How it works (Part A, as built)

| File | Does |
|---|---|
| `src/pdf/pdf.svelte.ts` | `readPositions(page)`: words and picture rectangles per page, width = 1000. Stored as `pages[i].positions` |
| `src/extract/cut.ts` | `cutQuestions` (cutting, key, chapters), `readKey`, `splitAnswer`, `describeQuestions` (labels, type), `findWarnings` |
| `src/extract/extract.svelte.ts` | `extractState`; `extractQuestions` runs the rules, the "can't cut" limit, then `drawPieces` per question |
| `src/extract/ReadQuestions.svelte` | Progress, warnings, list |
| `src/pdf/PdfUpload.svelte` | Starts extraction when all pages are ready; picker disabled while rendering and cutting |
| `src/ai.ts` | Only `checkKey`; `STRING`, `list`, `object`, `toBase64` kept for B1 |

Gotchas:
- Fixed by A4: if numbering restarts **without** a key in between, ids repeat and the earlier section gets the **later section's answers**. Only warning: "Check the numbering". Not in the five samples.
- After A4, a key covering several sections fills only the last one; the others show "No answer found". Proper handling: #4.
- A stray "1." inside a question would start a new chapter after A4; the warnings would show it ("No answer found"). Not seen in the samples.
- Accepted changes from the plan: letter labels keep the key's case per answer; picker disabled while cutting; extra warning when a chapter doesn't start at 1.
- Cosmetic: if `extractQuestions` throws midway, "Cutting question N of M" stays on screen (`ReadQuestions.svelte` lines 9-10). Not tested.

## Verification (VERIFY 2026-12-18)
Done in headless Chrome by the app itself (own dev server, fake key, network blocked except localhost).

| Check | Result |
|---|---|
| `npm run check` | pass, 0 errors, 0 warnings |
| `npm run build` | pass, 498 kB (154 kB gzip), no new dependency |
| Counts 2019 / 2023 / 2024 / 2022 / 2025 | 406 / 200 / 200 / 200 / 200, all with a picture; two pieces 2 / 12 / 2 / 14 / 13 |
| Requests outside localhost, page errors | none |
| Ink on question pages not inside any cut (after masking text, links, QR codes) | none |
| All 1,206 pictures as thumbnails, all 43 two-piece ones close up | all complete and in order, incl. 2024 Q25, Q172; 2022 Q154; 2025 Q67; 2023 Q97 |
| Cosmetic edges, close up | 2019 ch21 Q7: part of a "CLICK FOR SOLUTION" link. 2022 Q31, Q97 and 2025 Q125: a sliver of the next text. 2023 Q159: top of the empty answer box. 2025 Q59: QR code. 2022 Q72, 2025 Q118: slightly clipped in the PDF itself. None hide question content |
| Answers vs an independent pdftotext read | 1,194 of 1,206 identical. The 12 others are cells with notes; all 12 checked on the key pages: the app is right |
| Notes | Answers right; small losses in note text only: 2019 12-8 drops "(it was given bonus)", 2024 Q23 shows "5 3" for 5√3 |
| Warnings | as planned (notes, two pieces, numbering) |
| Under half have a picture (generated, 2 of 5) | "Can't cut this PDF yet…", no list |
| Exactly half (2 of 4) | list shown, "No picture: 3, 4" |
| Numbering restarts without a key (generated) | **wrong answers** for the first section; fixed by A4 |
| A4 rule, tried on a scratch copy | restart PDF fixed; five sample PDFs identical output |
| Typed-text PDF, scan, not-a-PDF, old picture urls released, prod build | tested by the implementer, not repeated |
| Firefox, Safari, phones, papers from other publishers | not tested |

## USER CHECK 1
1. Open the app, choose one paper, scroll through the list.
2. Look at the questions named in the warnings first (notes and joined pieces).
3. Answers were already cross-checked by a second tool; compare a few only if you like.
4. If you have a paper from another publisher, try it: either a sensible list or "Can't cut this PDF yet".
5. Tell the main session what's wrong, with PDF and question number.

## Part B details

**User answers (2026-12-18):** fallback when sorting is bad = Flash-Lite; flag answers under 90% as "please check", level tuned by the test (yes); remove the low/medium choice after the test, keep the winner (yes).

**Why 2024 shows options for number questions now:** its key has only numbers, so an answer of 1 to 4 can't tell the type. Until Part B, those 129 questions show "Options (not sure yet)". The user's 24 are among them.

```mermaid
flowchart LR
    B[Button] --> F[First request alone:<br/>measure tokens]
    F --> M[This minute: send<br/>min 150 requests,<br/>45,000 tokens / tokens each<br/>10 at a time]
    M -->|questions left| W[wait for<br/>the next minute]
    W --> M
    M -->|429| R[wait retryDelay,<br/>resend only those]
    R --> M
```

**B1: `findType(key, picture: Blob, resolution)` in `src/ai.ts`** returns `{ type: 'options' | 'number', probability, tokens }`.

```ts
// POST https://generativelanguage.googleapis.com/v1beta/decisions
// headers: x-goog-api-key, Content-Type: application/json (nothing else, CORS checked)
{
  model: 'gemini-decision-2',
  input: [{ type: 'image', data: base64, mime_type: 'image/jpeg', resolution: RESOLUTION }], // 'low', fixed after the user test
  questions: {
    type: {
      type: 'choice',
      instructions: 'The image is one question from a physics, chemistry or maths exam. Does the student pick one of the printed answer choices, or write a number?',
      criteria: {
        options: 'The question ends with answer choices to pick from, labelled (1) to (4), (a) to (d) or (A) to (D). They can be pictures, such as graphs or circuits.',
        number: 'There are no answer choices at the end. The student works out a number, often shown by a blank line or dots, such as "the value of x is ____".',
      },
    },
  },
}
// reply: answers.type = { choice, probabilities, confidence }; usage.total_input_tokens
```
- `probability` = `confidence`; `tokens` = `usage.total_input_tokens`.
- Prompt not tried yet. If the test shows a pattern (such as statement questions), change only this text.

**B1: pacing** (in `extract.svelte.ts`). Two constants at the top of `src/ai.ts`:

```ts
// Free-tier limits of Gemini Decision 2 for the user's key (2026-12-18). Change them when the limits change.
export const REQUESTS_PER_MINUTE = 150 // the user's AI Studio page; Google's docs say 200
export const TOKENS_PER_MINUTE = 45_000 // 90% of the 50,000 in Google's docs
```
- Send the first request alone and read its tokens (`t`).
- Each minute: send `min(150, floor(45,000 / t))` requests in total (the first one counts), at most 10 at a time; update `t` to the highest seen. Then wait until a minute has passed since the batch started.
- 429: wait `retryDelay` (or 60 s), resend only the failed ones.
- **Retry stop (user, required before the test):** stop at once on a 429 whose `quotaId` contains `PerDay`: "Today's free limit is used up. It resets around 1 pm India time." + Google's message. Also stop after 3 consecutive rounds (up to 10 requests each) that got a 429, with Google's message; a clean round resets the count. Answered questions keep their result. Any other error: stop with Google's message, or "Couldn't reach Google." if `fetch` throws.
- **Which limit sets the speed: tokens, unless a picture costs 300 tokens or less.**

| Tokens per request (guess; measured in the test) | Per minute | 129 questions | 200 questions |
|---|---|---|---|
| **437 (measured, `low`, 2024)** | 102 | 2 batches, 1 min 4 s (user test) | 2 batches, about 1.2 min |
| 300 | 150 | about 1 min | 2 batches, about 1.5 min |
| 600 (`medium` might be about here) | 75 | 2 batches, about 1.5 min | 3 batches, about 2.5 min |
| 1,100 (full detail) | 40 | 4 batches, about 3.5 min | 5 batches, about 4.5 min |

"About" = the last batch's start time plus a few seconds of replies. Google's docs give no tokens per image, only about 266 (`low`) and 520 (`medium`) per **PDF page**.

**B1: showing it**
- Button "Find question types (129 AI requests)", only if some questions are unsure. (The test-only "Picture detail" choice was removed in B2; `RESOLUTION = 'low'`.)
- Result: `type` from the AI; `labels` stay for options, `[]` for number; `typeProbability` set; `typeIsSure` stays false. Only questions with `typeIsSure` false are sent; the key's type always wins.
- Each line: "Number answer (AI, 97%, 310 tokens)". Progress: "Asked 75 of 129, next batch in 40 s".
- At the end: "AI says number: 9, 12, …", "AI below 90%: …", "129 questions in 1 min 40 s, 310 tokens per picture on average".

**B1 checks** (mocked `fetch` or fake key; never send sample PDFs or their pictures)

| Check | Expected |
|---|---|
| Fake key, generated PDF | "API key not valid…" from Google, no complaint about a field name |
| Mocked replies (options 0.95, number 0.6) | Lines and summaries as above; number question loses its labels |
| Mocked 1,000 tokens, 129 questions | 45 in the first minute (1 alone, then 44), then 45, then 39; never more than 10 in flight |
| Mocked 200 tokens, 200 questions | 1, then 149 in the first minute, 50 in the second |
| Mocked 429 on 3 requests | Only those 3 are sent again, after `retryDelay` |
| Mocked 429 with `quotaId` `…PerDay…` | Stops after the first request, daily-limit message shown |
| Mocked 429 on every request | Stops after 3 rounds, Google's message shown; earlier answers kept |
| 2019 / 2022 | Button says 3 requests / no button |
| `npm run check`, `npm run build` | 0 errors, no new dependency |

**USER TEST: Decision 2 on 2024** (real key; 129 requests at low, maybe 129 more at medium, of 10,000 a day)
1. Choose the 2024 paper. Detail: low. Press the button and wait.
2. Copy the summary lines (types, under 90%, time, tokens) to the main session.
3. Only if some of the 48 below are wrong: choose 2024 again, detail medium, run again, copy the lines.

| Group | Questions |
|---|---|
| Number answer (user's list) | 9, 12, 25, 35, 36, 38, 44, 55, 59, 63, 84, 85, 86, 87, 97, 99, 118, 134, 135, 138, 153, 159, 165, 198 |
| Options (checked on the pictures) | 1, 5, 8, 14, 18, 22, 31, 41, 66, 70, 100, 103, 108, 112, 119, 140, 149, 166, 174, 176, 182, 189, 196, 200 (**189 was my mistake: it is a number question**) |

- 174 and 176 have pictures as choices (truth tables, circuits): a hard case.
- Any "number" outside the user's list is worth a look on the picture.
- **Threshold:** the lowest 5% step above every wrong answer's probability. Start value 90%.

| Result | Then |
|---|---|
| Right at low, or wrong ones all under the threshold | Keep Decision 2 at low; B2 |
| Right only at medium | Keep medium (slower, see the table) |
| Wrong with high probability at both | Change the prompt once and re-run; then Flash-Lite |
| Errors for the key (verification, region) | Decision 1, then Flash-Lite |

**User test result (2026-12-18, real key, 2024, low detail)**

| Check | Result |
|---|---|
| AI says number | 9, 12, 25, 35, 36, 38, 44, 55, 59, 63, 84, 85, 86, 87, 97, 99, 109, 118, 134, 135, 138, 153, 159, 165, 189, 198 |
| User's 24 number questions | all 24 found |
| Extras 109 and 189 | both really number questions (checked on the pictures by the main session) |
| My 24 options picks | 23 called options; 189 was wrongly in my list |
| Test questions right | **48 of 48** (26 number, 103 options in total; about 80 options not checked one by one) |
| Below 90% | none, so the threshold is **uncalibrated**; kept at 90% |
| Time, tokens | 129 in 1 min 4 s; 437 tokens per picture on average, so about 100 requests a minute fit 45,000 TPM |

- Decisions: keep Decision 2; keep **low** detail (medium run not needed); keep 90%.
- B2 removes the "Picture detail" choice and fixes `resolution: 'low'`.

**Fallback (user, 2026-12-18; history, not needed after the test):**
- Decision 2 unavailable for the key (verification, region, errors): try Decision 1 first (same request, change the model id).
- Decision 2 sorts badly: **Flash-Lite** decides the type instead. Not built: the 2024 test passed; build only if later papers go wrong.

**B2: failures** (429 resend and retry stop are in B1)

| Case | Do | Message |
|---|---|---|
| 429 with a `quotaId` containing `PerDay` | stop | "Today's free limit is used up. It resets around 1 pm India time." + Google's message |
| 5xx | wait `retryDelay` or 30 s; at most 2 retries, then stop | "Google is busy. Trying again in 45 s", then Google's message |
| 400 with a safety `code` | skip this question, go on | "AI couldn't check: 45" |
| Other 400, 401, 403, 404 | stop | Google's message, or "Google error 503." if the body isn't JSON |
| `fetch` throws | stop | "Couldn't reach Google. Check your connection." |

- After a stop: "Try again for 81 questions (81 AI requests)": only those without `typeProbability`.
- Warning line: "Type guessed by the AI, please check: 45, 72" for probability under the threshold.
- Pictures and answers stay usable in every case.

**B2 checks** (mocked `fetch`)

| Check | Expected |
|---|---|
| Each row of the failure table | As written |
| Stop after 48 of 129, then try again | 81 requests, none repeated |
| Mocked probability 0.7 | In the "please check" warning |

## B1 as built (VERIFY 2026-12-18)

**How it works**
- `src/ai.ts`: `REQUESTS_PER_MINUTE`, `TOKENS_PER_MINUTE`, `findType` (body as above), `TooFast` error for 429 with `retryDelay`.
- `src/extract/extract.svelte.ts`: `aiState` (progress, message, summary, tokens per id) and `findTypes`: first request alone, then per-minute batches, 10 at a time.
- `src/extract/ReadQuestions.svelte`: button with the count, "Picture detail" choice, progress, summary, "(AI, 95%, 200 tokens)" per question.
- Retry stop counts **rounds**, not requests: one round can get several 429s at once. Worst case about 30 wasted requests of 10,000 a day: accepted.
- A daily-limit 429 stops at once; replies already in flight still count (PerDay at request 4: 11 sent, 10 kept).
- Cosmetic: after a stop, the last "next batch in 1 s" line stays on screen; to retry, choose the PDF again.
- Accepted deviations: after a 429 the rest of that batch goes back in the queue; the button hides after one run (choose the PDF again to re-run); no time per question, only total time.
- Unused `STRING`, `list`, `object`: removed in B2.
- Bundle 503 kB: Vite's 500 kB warning now shows. Not a problem yet.

**Verification**

| Check | Result |
|---|---|
| `npm run check`, `npm run build` | pass; build warns about chunk size (503 kB, 157 kB gzip) |
| Body vs the [Decisions API](https://aistudio.google.com/docs/decisions-api) docs | matches: `model`, `input` image block (`type`, `data`, `mime_type`, `resolution`), `questions.type` with `type: 'choice'`, `instructions`, `criteria` as a map; reply `answers.type.choice`, `confidence`, `usage.total_input_tokens`. Headers only `x-goog-api-key`, `Content-Type` |
| Mocked fetch, 2024, 200 tokens | button "129 AI requests" (key-settled ones excluded); 129 asked, never more than 10 at a time; summary lines and per-question lines as in the user test |
| Mocked 429 on 3 requests (retryDelay 2 s) | only those 3 resent (132 requests), run finishes |
| Mocked daily-limit 429, round 1 | kept retrying, no message: retry stop missing. **Fixed in round 2** |
| Round 2: daily-limit 429 in Google's format (`QuotaFailure.violations[].quotaId` with `PerDay`) | 1 request, then stops with "Today's free limit is used up…" + Google's message |
| Round 2: 429 on every request | 3 requests (1 per round), then stops with Google's message |
| Round 2: implementer's mocks (PerDay at request 4, two 429s then success, 429 on 5 to 7) | read in the code, consistent; not repeated |
| Pacing with 1,000 tokens (minute waits) | read in the code (`extract.svelte.ts` lines 127-133): 1, then 44, then 45 per minute; not run (takes minutes) |
| Fake key against Google | implementer's claim ("API key not valid"); not repeated |
| Real key, accuracy, real tokens | not tested: the user test |

## B2 as built (VERIFY 2026-12-18)

**How it works**
- `src/ai.ts`: `RESOLUTION = 'low'`; `TryLater` (429: wait `retryDelay` or 60 s; 5xx: `retryDelay` or 30 s, "Google is busy. Trying again in N s"); `Blocked` for a 400 whose `error.code` is one of the 5 safety codes; a 429 with `PerDay` stops at once; other errors stop with Google's message or "Google error 503.".
- `src/extract/extract.svelte.ts`: `THRESHOLD = 0.9`; `findTypes` sends only questions with `typeProbability === null`; 3 rounds in a row with a 429 or 5xx stop the run; a stop clears the progress line.
- `src/extract/ReadQuestions.svelte`: "Try again for N questions (N AI requests)" after a stop; "Type guessed by the AI, please check: …" under 90%; "AI couldn't check: …" for blocked ones.
- Accepted deviations: 429 and 5xx share one counter (both mean "wait and retry"); blocked questions are retried by "Try again" but only listed after a full run.
- Small cleanup, not blocking: the summary line "AI below 90%" (`extract.svelte.ts` line 196) repeats the warning line and covers only the last run. Can be removed.
- Cosmetic: a blocked reply in the same group as a stopping error isn't listed, but stays "not done" and is retried.

**Verification**

| Check | Result |
|---|---|
| `npm run check`, `npm run build` | pass; 503 kB bundle warning as before |
| Safety codes vs the [Decisions API](https://aistudio.google.com/docs/decisions-api) docs | match: `safety`, `prohibited_content`, `blocklist`, `image_safety`, `content_blocked`, in `error.code` of a 400 |
| No `medium`, no detail choice, no `STRING`/`list`/`object` in `src/` | confirmed |
| Mocked 2024: blocked at request 2, 503 (not JSON) at 3, 401 at 12 | waits for the 503, stops at the 401 with "API key not valid", progress cleared; "AI couldn't check: 2"; "Try again for 112 questions (112 AI requests)" |
| Press "Try again" | 112 requests only (133 in total), run finishes; warning lists all 19 under 90% from both runs |
| Implementer's mocks (PerDay, 3 rounds, 401 at request 49, then "Try again for 79") | read in the code, consistent; not repeated |
| Real key | not tested by me; user check 2 |

## USER CHECK 2 (real key)
1. Choose the 2023 or 2025 paper and press "Find question types (122 or 168 AI requests)". Expect about 1 to 2 minutes.
2. Read the lines under the button: "Type guessed by the AI, please check: …" (if any), "AI couldn't check: …" (if any), "AI says number: …" and the time.
3. Look at the pictures of the "AI says number" questions and of a few "Options" ones marked "(AI, …%)".
4. Report: wrong types (question numbers), any message, and the time line.

**USER CHECK 2 result (2026-12-18, real key, 2025): passed**

| Check | Result |
|---|---|
| AI says number | 12, 35, 49, 51, 53, 61, 117, 119, 128, 134, 136, 198 |
| All 168 unsure pictures checked by the main session | 12 number ones end with a blank, no choices; 156 others have choices (1) to (4): **168 of 168 right** |
| Below 90%, errors | none, none |
| Time, tokens | 168 in 1 min 11 s, 437 tokens per picture |
| Both runs (2024 test + 2025) | **297 of 297** checked types right; threshold still uncalibrated |

## Decision 2 facts B relies on (checked 2026-12-18)

| Topic | Finding |
|---|---|
| API | `POST /v1beta/decisions`; `model`, `input` (text or `image` blocks: `data`, `mime_type`, `resolution` low / medium / high / ultra_high), `questions` map ([Decisions API](https://aistudio.google.com/docs/decisions-api)) |
| Reply | Choice: `choice`, `probabilities` per option (sum 1), `confidence` = winner's probability; `usage.total_input_tokens` |
| Shared input | One input per request, up to 1,000 questions about it. So one picture per request |
| Option keys | Sorted alphabetically before scoring; ties go to the first. `number`, `options` are fine |
| Free limits | Docs: 200 RPM, 50,000 TPM, 10,000 RPD per project, "some projects need verification" ([rate limits](https://aistudio.google.com/docs/rate-limits)). The user's page shows 150 RPM. Reset at midnight Pacific |
| Tokens per image | Not documented; PDF pages are about 266 (low) and 520 (medium). Measured in the test |
| Data use | Free tier: used to improve Google's products ([model page](https://aistudio.google.com/docs/models/gemini-decision-2)) |
| Errors | Safety: 400 with `code`. 429 format not documented; assumed the same as other Gemini APIs |
| CORS | Preflight from localhost:5173 allowed; fake key gives 400 "API key not valid" (main session, 2026-12-18) |

## What's left
- Optional cleanup: drop the "AI below 90%" summary line.
- 90% threshold still uncalibrated (no answer below it so far).
- Untested: other browsers, phones, other publishers' papers.

## Notes for later features

| # | Note |
|---|---|
| 4 | Only a separate answer PDF is left; `readKey` can be reused |
| 5 | Merging similar topic names, after #7 finds them |
| 6 | Picture, then buttons from `labels` or a number box; "switch to number / options" link |
| 7 | Skip questions with an empty `answer`. Compare numbers as numbers (0.20 = 0.2). **Finds topics** with Flash-Lite from the pictures (moved from #3); details later |
| 8 | Pictures make the JSON about 11 to 24 MB per paper. At 1200 px and JPEG 0.8: 7 to 14 MB |
| 9 | Edit type, answer and topic only |
| 13 | jsPDF can place the JPEGs directly |

## Tested code
Now in `src/extract/cut.ts` and `src/pdf/pdf.svelte.ts` (`readPositions`); the snippets that were here are no longer needed.
