# Scoring and report (#7)

> PLAN 2026-12-18. **Approved by the user 2026-12-18** with no edits; answers under "Decisions by the user".
> **VERIFY 2026-12-18: FAIL** on step 6 (question names in the topics list). **VERIFY round 2: PASS** for steps 1 to 6. User check passed (topics found with a real key). **Done 2026-12-18.**

## Summary
After Submit, the student sees their score (count and JEE marks), each question with their answer and the key's answer, and "topics to revise".
Topics come from Gemini 3.5 Flash-Lite, about 40 pictures per request. If the AI fails, everything else still shows.

```mermaid
flowchart LR
    T[(testState.questions<br/>+ responses)] --> S[score.ts<br/>pure, Vitest]
    S --> SUM[ReportSummary<br/>total + per chapter]
    S --> QR[QuestionReview<br/>picture, yours, key, note]
    T -->|pictures, topic = ''| AI[ai.ts findTopics<br/>Flash-Lite, ≤40 per request]
    AI -->|question.topic| TOP[TopicsToRevise<br/>wrong + unattempted, by topic]
    S --> TOP
    AI -.->|fails| MSG[Message + Try again<br/>score unaffected]
```

## Findings

**Marking scheme (NTA, JEE Main 2026 Information Bulletin, sections 2.4, 2.4.1, 2.4.2) [1]**

| Question type | Right | Wrong | Unanswered / marked without answer |
|---|---|---|---|
| Multiple choice (Section A) | +4 | −1 | 0 |
| Number answer (Section B) | +4 | −1 | 0 |

- "There will be negative marking for incorrect answer in Section A and Section B." Number answers: "rounded off to the nearest integer".
- Older papers (2021 to 2023) had no −1 on number answers; the app uses the current rule for all papers.
- Dropped questions: NTA gives +4 to all. Here the key has no usable answer (`answer` is `''`), so they are "not scored".

**Gemini Flash-Lite [2]–[7]**

| Item | Finding |
|---|---|
| Model id | `gemini-3.5-flash-lite`, stable; recommended for new projects with Gemini 4 Hydrogen [2] |
| Inputs, structured output | Image input yes; structured output yes; free tier: input and output free [3], [6] |
| Free limits | **Not listed** for Flash-Lite on the rate-limits page (only Decision 2: 200 RPM, 50,000 TPM, 10,000 RPD). RPD resets at midnight Pacific [4]. Keep the user-reported ~15 RPM / ~500 RPD |
| Picture tokens (Gemini 3/4) | default 1,120 · `MEDIA_RESOLUTION_LOW` 280 · medium 560 [5] |
| `media_resolution` with generateContent | Yes. Global `generation_config.media_resolution` works on all multimodal models; per-picture is experimental, v1beta [5] |
| Structured output (REST) | `generationConfig.responseFormat.text = { mimeType: 'APPLICATION_JSON', schema }`; `enum`, `required`, arrays supported. SDK names: `responseMimeType` / `responseJsonSchema` [6] |
| Thinking | Can't be turned off on Flash-Lite; `thinkingConfig.thinkingLevel: 'minimal'` is near-off and the default [7] |
| Size | 3,600 pictures and 20 MB per request (inline) [8]. 40 crops are well under |
| API | generateContent is "legacy but supported"; Interactions API is the new default [9]. generateContent from the browser already works (CORS) |

- 40 pictures at low: about 40 × 280 = 11,200 input tokens per request (default would be ~45,000).
- A 75-question test = 2 requests; a 200-question paper = 5.

Sources:
1. [NTA JEE (Main) 2026 Information Bulletin](https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2025/11/202511021649722475.pdf), pages 11–12 and section 2.4.2
2. [Models](https://aistudio.google.com/docs/models)
3. [Gemini 3.5 Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite.md)
4. [Rate limits](https://aistudio.google.com/docs/rate-limits.md)
5. [Media resolution, generateContent](https://aistudio.google.com/docs/media-resolution.md?generate-content=true)
6. [Structured output, generateContent](https://aistudio.google.com/docs/structured-output.md?generate-content=true)
7. [Thinking, generateContent](https://aistudio.google.com/docs/thinking.md?generate-content=true)
8. [Image understanding, generateContent](https://aistudio.google.com/docs/image-understanding.md?generate-content=true)
9. [Docs index](https://aistudio.google.com/llms.txt)

## Scope

| Area | In | Out |
|---|---|---|
| UI | Report screen replacing "Test submitted": summary table, question list (with "only wrong and unattempted" checkbox), topics to revise, topic progress / message / Try again | PDF report (#13), JSON download (#8), editing topic or answer (#9), polish (#14), "new test" button |
| UX | Topics start by themselves when the report opens; score shows at once; leaving the page asks first (also on the report) | Merging similar topic names (#5) |
| Frontend logic | `score.ts` (pure, Vitest); topic run in `report.svelte.ts` (sequential, retry on 429/5xx, skip questions that have a topic) | Timer (#11), re-upload (#12) |
| Server | none | none |
| Database | none (topics stored in `question.topic`, in memory) | none |

## Design

**Rules (`score.ts`)**

| Key `answer` | Saved `answer` | Result | JEE marks |
|---|---|---|---|
| `''` | any | not scored | – |
| set | `''` (never saved, or marked without answer) | unattempted | 0 |
| set | equal | right | +4 |
| set | not equal | wrong | −1 |

- Equal: if both parse as finite numbers, compare as numbers (`0.20` = `.2`, `5.` = `5`); else compare trimmed, ignoring case (`a` = `A`). No tolerance.
- Works on plain strings, so it doesn't depend on `type` (keys with 1-4 labels compare as numbers, which is fine).
- "Answered and marked" has an answer, so it is scored (NTA).

**Components**

```mermaid
flowchart TD
    App --> Report[Report.svelte<br/>screen = 'submitted']
    Report --> Sum[ReportSummary<br/>total + per chapter/part]
    Report --> Top[TopicsToRevise<br/>progress, message, Try again, list]
    Report --> QR[QuestionReview<br/>one card per question]
    Report -.-> score[score.ts<br/>judge, tally]
    Top -.-> rs[report.svelte.ts<br/>findAllTopics]
    rs -.-> ai[ai.ts<br/>findTopics]
```

| Component | One line |
|---|---|
| `src/report/score.ts` | `judge(key, given)` gives right / wrong / unattempted / notScored; `tally(results)` gives the counts and JEE marks |
| `src/report/score.test.ts` | Vitest cases for the rules table |
| `src/report/TopicsToRevise.svelte` | Missed questions grouped by topic; names "Kinematics: 7, 13 · COM & Collision: 7", plain numbers on one-chapter papers; "No topic found" only after the run |
| `src/report/Report.svelte` | Computes results once from `testState`, lays out the three parts, starts the topic run |
| `src/report/ReportSummary.svelte` | Table: one row per chosen chapter/part (`chosenGroups()`) plus Total: Right, Wrong, Unattempted, Not scored, Marks |
| `src/report/QuestionReview.svelte` | Per question: number (+ chapter), result, picture (`loading="lazy"`), your answer, correct answer, key's note, topic |
| `src/report/TopicsToRevise.svelte` | Wrong + unattempted questions grouped by topic, most first, with their numbers; progress or error with Try again |
| `src/report/report.svelte.ts` | `topicState` and `findAllTopics(key)`: chunks of 40, one request at a time |
| `src/ai.ts` | `findTopics(key, items, known)`; error reading shared with `findType` |

**State**

```ts
// src/report/score.ts (pure, no runes)
export type Result = 'right' | 'wrong' | 'unattempted' | 'notScored'
export function judge(key: string, given: string): Result
export function tally(results: Result[]): { right: number; wrong: number; unattempted: number; notScored: number; marks: number; maxMarks: number } // maxMarks = 4 × scored

// src/report/report.svelte.ts
export const topicState = $state({ running: false, progress: '', message: '', skipped: [] as string[] }) // skipped: ids blocked by safety filters
// Topics are written to question.topic (same objects as extractState), so #8, #9, #13 get them for free.

// src/ai.ts
export async function findTopics(key: string, items: { id: string; chapter: string; picture: Blob }[], known: string[]): Promise<Record<string, string>> // id -> topic
```

**Topic request (generateContent)**

```jsonc
POST {API}/models/gemini-3.5-flash-lite:generateContent   // header x-goog-api-key
{
  "contents": [{ "parts": [
    { "text": "<prompt>" },
    { "text": "Question 3-12 (chapter: Kinematics)" }, { "inline_data": { "mime_type": "image/jpeg", "data": "…" } },
    // … up to 40 pairs
  ]}],
  "generationConfig": {
    "media_resolution": "MEDIA_RESOLUTION_LOW",
    "thinkingConfig": { "thinkingLevel": "minimal" },
    "responseFormat": { "text": { "mimeType": "APPLICATION_JSON", "schema": {
      "type": "object", "required": ["topics"],
      "properties": { "topics": { "type": "array", "items": { "type": "object", "required": ["id", "topic"],
        "properties": { "id": { "type": "string", "enum": ["3-12", "…"] }, "topic": { "type": "string" } } } } }
    } } }
  }
}
```

- Prompt: "Each picture is one question from a JEE physics, chemistry or maths exam, labelled with its id and chapter. For each, give the topic a student should revise: 2 to 5 words, the usual textbook name, narrower than the chapter (such as "Projectile motion"). Don't solve the questions. Give questions on the same topic the same name. Reuse one of these names when it fits: {known}."
- `known` = topics found so far in this run, so later requests reuse names.
- Answer: `candidates[0].content.parts[0].text`, parsed as JSON, matched by `id`. Unknown ids ignored; missing ids keep `topic = ''`.
- Blocked: `promptFeedback.blockReason`, or `finishReason` in the safety list → `Blocked`; the whole chunk's ids go to `skipped`.

**Pacing and failures (simpler than Decision 2's)**

| Case | What happens |
|---|---|
| Normal | Chunks of 40 in paper order, one request at a time (2 to 5 requests, under ~15 RPM) |
| 429 per minute / 5xx | `TryLater`: wait `retryDelay` with a countdown, resend the same chunk; stop after 3 failures in a row |
| 429 per day | Message "Today's free limit is used up…", run stops |
| Other error / bad JSON | Message + Try again; score, list and summary unaffected |
| Try again / re-upload (#12) | Sends only questions with a picture and `topic === ''` |

## Choices

| What | Chose | Pros | Cons |
|---|---|---|---|
| Score shown | Count **and** JEE marks (+4/−1/0) | Count is clear; marks match the real exam | Two numbers to read |
| Marks rule | Current NTA rule (−1 on number answers too) for every paper | One rule, matches 2026 | Older papers had no −1 on numbers |
| Comparing | Numbers as numbers, else ignore case; no tolerance | Simple, matches decided rules | A "2469.3 vs 2469" style key note isn't applied automatically |
| Questions sent for topics | All questions in the test with a picture | Same request count ±1–2; every card gets a topic; #9, #13, #8 reuse them | A few more pictures per run |
| Topics to revise | Wrong + unattempted, grouped by topic, most first | Directly answers "what to revise" | No per-topic accuracy |
| Pictures per request | 40 | 2 to 5 requests per test | One blocked picture loses its 40 topics |
| Picture detail | `MEDIA_RESOLUTION_LOW` (280 tokens) | 4× fewer tokens than default; low worked for Decision 2 | Unmeasured for topics; user check decides |
| Name consistency | Pass names found so far in the next request | Cheap, fewer near-duplicates before #5 | Longer prompt |
| Pacing | One request at a time, retry with `retryDelay` | Few requests, simple code | Slower than parallel (seconds) |
| Start | Automatic when the report opens | No extra click; score shows meanwhile | Uses quota without asking |
| API | generateContent | Already used, CORS confirmed | Called "legacy"; Interactions API is newer |
| Error reading | One shared helper in `ai.ts` for `findType` and `findTopics` | Same 429 / day / 5xx handling | Small change to built code |

## Steps

Browser checks: `npm run dev -- --port 5191` (never 5173), one headless Chrome, `window.fetch` mocked for `generativelanguage.googleapis.com`, fake key only. Local sample PDFs may be opened in the browser; never sent anywhere.

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| 1 | **Scoring.** Add Vitest (dev dependency) and `"test": "vitest run"`. Write `judge` and `tally` per the rules table, with tests | `package.json`, `src/report/score.ts`, `src/report/score.test.ts` | `npm test` passes: `a`/`A` right; `0.20`/`.2` right; `5`/`5.0` right; `-1`/`1` wrong; `b`/`c` wrong; key `''` not scored; given `''` unattempted; tally of 3 right, 1 wrong, 1 unattempted, 1 not scored = 11 marks of 20. `npm run check` passes | done |
| 2 | **Report and summary.** `Report.svelte` replaces the placeholder in `App.svelte`; `ReportSummary` with one row per `chosenGroups()` and a Total row; leaving the page also asks on the report | `src/report/Report.svelte`, `src/report/ReportSummary.svelte`, `src/App.svelte` | Browser, 2019, chapters 2 and 5: 2 rows + Total; counts match answers set in the console (one right, one wrong, one marked without answer = unattempted, one answered and marked = scored). Reload asks to confirm | | done, verified |
| 3 | **Question list.** `QuestionReview` cards in paper order; "Only wrong and unattempted" checkbox | `src/report/QuestionReview.svelte`, `Report.svelte` | Browser: every test question has a card with picture, your answer ("–" if none), correct answer ("not in key" if `''`), note when present; checkbox hides right and not-scored ones | | done, verified |
| 4 | **`findTopics` in `ai.ts`.** Request per "Topic request"; move the error reading of `findType` into a shared helper | `src/ai.ts` | Console with mocked fetch: URL ends `gemini-3.5-flash-lite:generateContent`; body has 2 parts per question, `MEDIA_RESOLUTION_LOW`, ids in `enum`; returns `{id: topic}`; 429 per minute → `TryLater`, per day → day message, safety block → `Blocked`. Decision 2 still works with a mocked 429 | | done, verified |
| 5 | **Topic run.** `report.svelte.ts` with `topicState` and `findAllTopics`, started by `Report.svelte`; writes `question.topic` | `src/report/report.svelte.ts`, `Report.svelte` | Mocked fetch, 75 questions: 2 requests (40 + 35), second prompt lists first request's names; mocked 429 with `retryDelay: "2s"`: countdown then same chunk resent; day 429: message, summary and list unchanged; Try again sends only questions without a topic | | done, verified |
| 6 | **Topics to revise.** `TopicsToRevise`: progress / message / Try again; wrong + unattempted grouped by topic, most first, with question numbers; topic shown on each card | `src/report/TopicsToRevise.svelte`, `QuestionReview.svelte` | Browser with mocked topics: groups and counts match; questions without a topic listed as "No topic found (n)"; right answers never listed; multi-chapter papers name questions by chapter name and number, not id | done, verified (round 2) |
| 7 | **STOP: user check with a real key.** 2025 paper, "Questions 1–50" only: 2 requests (40 + 10). Look at topics (sensible, not solving, consistent names) and the line "Topics for X of Y questions, N requests, about T tokens per picture" | none | User says topics are good enough at low (else medium is built as a follow-up); tokens per picture noted here | done (user, 2026-12-18) |

## Decisions by the user (2026-12-18)

| # | Question | Answer |
|---|---|---|
| 1 | Score display | Count **and** JEE marks (+4/−1/0, current NTA rule for all papers) |
| 2 | Questions sent for topics | All test questions with a picture |
| 3 | Topic run start | Automatic when the report opens |
| 4 | Picture detail | Low (280 tokens), confirmed in the step 7 user check |
| 5 | CLAUDE.md wording | Dropped: CLAUDE.md already says topics come from Flash-Lite in #7 |

## How it works

| File | Role |
|---|---|
| `src/report/score.ts` | `judge(key, given)`: `''` key → notScored, `''` given → unattempted, both numbers → numeric `===`, else trimmed lowercase. `tally` → counts, marks = 4·right − wrong, max = 4·scored |
| `src/report/TopicsToRevise.svelte` | Missed questions grouped by topic; names "Kinematics: 7, 13 · COM & Collision: 7", plain numbers on one-chapter papers; "No topic found" only after the run |
| `src/report/Report.svelte` | Results computed once (answers can't change after Submit); calls `findAllTopics` without awaiting, so the score never waits |
| `src/report/report.svelte.ts` | `topicState.summary`: one line after the run, also after an error stop (tokens from `usageMetadata.promptTokenCount`). `todo` = test questions with a picture and no topic; chunks of 40, one at a time; `known` names passed on; `TryLater` waits `retryDelay` and resends, stops on the 3rd in a row |
| `src/ai.ts` | `readBody` shared by `findType` and `findTopics` (day limit, `TryLater`, `Blocked`). `findTopics` checks `promptFeedback.blockReason` and `finishReason`; bad JSON → "couldn't be read" |
| `src/App.svelte` | Report replaces the placeholder; leaving asks on every screen but the start |

Gotchas:
- Topics are written on the shared `Question` objects, so a Try again or #12 re-upload sends only questions still without a topic.
- Try again also resends a chunk that was blocked (no topic). Costs one request; acceptable.
- The first request has no "Reuse one of these names" sentence: the list is empty then. Correct.
- A second dev server needs `--bypass-lock` (Vite 8 lock against the user's 5173). CLI flag only; no config changed.
- Request fields match Google's REST docs: `generationConfig.media_resolution` (REST example uses snake case), `inline_data` / `mime_type`, `responseFormat.text.{mimeType, schema}`, `enum` on string ids. A real request with a valid key is still untested.

## Verification

| Check | Result |
|---|---|
| `npm test` | pass, 6 of 6 (case, numbers, dropped key, marked-only, answered+marked, tally 11 / 20) |
| `npm run check` | pass, 0 errors, 0 warnings |
| `npm run build` | pass (existing >500 kB chunk warning) |
| Topic run, mocked fetch, 2019 4 chapters = 75 questions (re-run by verifier) | pass: 40 + 35, second prompt lists names; 429 2 s → countdown, same chunk resent; day 429 → message, summary and list unchanged; Try again sends only the 35 left; no external requests, no exceptions |
| Request body (`impl7/body.json`) | pass: model URL, `MEDIA_RESOLUTION_LOW`, `thinkingLevel: minimal`, id `enum`, text + picture pairs |
| Report screenshot (2019, Kinematics + COM) | round 1: ids "2-7" → fail. Round 2: "Kinematics: 7, 13 · COM & Collision: 7, 13" → pass |
| Round 2, verifier's own mocked run (2019, 35 questions) | pass: summary "Topics for 29 of 35 questions, 1 request, about 300 tokens per picture"; "No topic found (6)" after the run; mocked safety block → "AI couldn't find topics for: Kinematics: 1, 2… · COM & Collision: …", score unchanged; no external requests, no exceptions |
| Scope | nothing beyond #7; Vitest only for `score.ts`; all AI in `src/ai.ts` |
| User's dev server (pid 38420, 5173) | still running; `vite.config.ts`, `svelte.config.js`, tsconfigs unchanged (Dec 17) |
| Real key, real topics, token count | not tested (step 7) |
| Clicking through the UI by hand | not tested (driven from the console) |
| Safety block from Google | not tested with a real response; code read only |

## What's left
- **Step 7, user check with a real key** (about 2 requests):
  1. In the app on 5173, with your key set, upload the 2025 PDF (Challenge 5).
  2. Start test, tick only "Questions 1–50", answer a few (some wrong on purpose), Submit, Yes.
  3. Topics fill in by themselves. Check: they make sense, are narrower than the chapter, same topic = same name, no solving.
  4. Tell us the line "Topics for … about T tokens per picture" (expect about 280–300).
- If topics are poor at low detail: build medium (560 tokens) as a follow-up.
- Cosmetic: a fully blocked run shows "0 requests, about 0 tokens"; a blocked-only run has no Try again button (Try again shows only after an error).
- Later: #5 merge names, #8 save topics in JSON, #9 edit topic, #13 PDF report.
