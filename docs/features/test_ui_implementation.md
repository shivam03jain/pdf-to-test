# Test-taking screen (#6)

> PLAN 2026-12-18. Approved by the user 2026-12-18; answers under "Decisions by the user".
> **VERIFY 2026-12-18: PASS for steps 1 to 6.** User check 7 passed. **Round 2 approved:** steps 8 to 10 (labels fix, chapter names, choosing chapters or parts of 50). **VERIFY round 2: PASS.** User check 8 passed. **Done 2026-12-18.**
> Goal from the user: feel close to NTA's JEE Main Computer Based Test (CBT). NEET is pen-and-paper, so JEE Main is the model.

## Summary
The cut questions (#3) become a CBT-style test: question picture, answer buttons or a number box, a status palette, and Submit.
#6 ends at Submit and hands `testState.responses` to #7 (scoring). Timer is #11.

```mermaid
flowchart LR
    Q[(extractState.questions<br/>from #3)] --> S[Start test]
    S --> I[Instructions<br/>legend + rules]
    I --> T[Test screen<br/>question + palette]
    T -->|Save & Next,<br/>Mark for Review & Next| R[(testState.responses)]
    T --> C[Submit summary<br/>Yes / No]
    C -->|Yes| D[Submitted<br/>placeholder]
    R --> N[#7 scoring]
    D --> N
```

## CBT findings (NTA JEE Main)
Main source: NTA's JEE (Main) 2024 Information Bulletin, Appendix III, pages 59 to 64 [1]. Others marked.

| Element | What NTA does | Source |
|---|---|---|
| Layout | Question on the left, palette on the right; `>` collapses the palette | [1] |
| Palette: not visited | Grey square with the number | [1] (legend picture) |
| Palette: not answered | Red/orange shape pointing down (visited, nothing saved) | [1] |
| Palette: answered | Green shape pointing up | [1] |
| Palette: marked for review | Purple circle, no answer: **not evaluated** | [1] |
| Palette: answered and marked | Purple circle with a green tick: **evaluated** | [1] |
| Palette counts | Section summary (counts per status) in the legend above the palette | [1] |
| Save & Next | The **only** way to save an answer; goes to the next question | [1] |
| Mark for Review & Next | Saves the current answer (if any), marks it, goes next | [1] (text is inconsistent: one place says "without answering") |
| Clear Response | Clears the chosen/entered answer; clicking the chosen option again also deselects | [1] |
| Palette click | Jumps to a question; does **not** save the current one | [1], [4] |
| Back / Next | Seen in mock interfaces; not described in the bulletin | [4] (mock, unverified) |
| Sections | Tabs on the top bar; current one highlighted. Save & Next on a section's last question goes to the next section | [1] |
| Timer | Countdown, top right, set by the server. At zero the exam ends by itself; no submit needed | [1], [2] |
| Time-out | Saved answers (incl. answered + marked) are evaluated; unsaved selections are not | [1], [3] |
| Number questions | Answer typed with the mouse on an on-screen virtual keypad, shown below the question; physical keyboard disabled | [1] |
| Keypad keys | Bulletin shows a generic keyboard picture; exact numeric keys (digits, `.`, `-`, Backspace) not confirmed officially | [1] |
| Instructions page | After login: duration, legend, navigation and answering rules; exam opens at the start time | [1] |
| Question paper panel | "Question Paper" icon, top right: view the whole paper | [1] |
| Profile panel | Profile picture top right: change language for the whole paper | [1] |
| Scroll arrows | Down/up arrows jump to the bottom/top of the question | [1] |
| Submit summary | Per-section count table before confirming: **not found** in any official or reliable source | none |
| Colours differ between guides | White vs grey, red vs orange, blue vs purple | [2], [3], [4] |

Sources:
1. [JEE (Main) 2024 Information Bulletin, NTA](https://dte.goa.gov.in/sites/default/files/jeemainbulletin.pdf), Appendix III "Computer Based Test"
2. [Physics Wallah, JEE Main 2026 online exam tips](https://www.pw.live/iit-jee/exams/jee-main-2026-online-exam-tips)
3. [CollegeDekho, JEE Main CBT instructions](https://www.collegedekho.com/amp/articles/jee-main-online-test-instructions-cbt-process-guidelines/)
4. [Collegedunia JEE Main mock instructions](https://collegedunia.com/practice/63edd99d621a05f8995f7ea0/instruction), [Careers360 Q&A on Save & Next](https://careers360.com/question-if-i-click-on-an-option-in-jee-main-but-donot-click-on-save-and-next-is-the-answer-still-counted-in-the-final-score-in-jee-mains)
- `nta.ac.in` itself refused the connection; NTA Abhyas (app) was not checked.

## Proposed MVP

| CBT element | #6 now | Later | Skipped | Why |
|---|---|---|---|---|
| Palette, 5 statuses with NTA shapes and colours | ✓ | | | Core CBT feel, plain CSS shapes |
| Counts per status above the palette | ✓ | | | Cheap, derived |
| Save & Next / Mark for Review & Next / Clear Response | ✓ | | | Core CBT rules |
| Back / Next (no save) | ✓ | | | Seen in mocks; easy |
| Palette jump, no save | ✓ | | | NTA rule |
| Section tabs = chapters (only if > 1 chapter) | ✓ | | | Papers have chapters, not subjects (Q2) |
| On-screen number keypad only, real keyboard doesn't type | ✓ | | | As in NTA (user, Q4) |
| Instructions page with legend | ✓ | | | Short; reuses the legend (Q5) |
| Submit summary (per-section counts, Yes/No) | ✓ | | | Prevents accidental submit |
| Switch to number / options link | ✓ | | | Decided in PLAN.md; not in NTA |
| Empty top-right timer slot | ✓ | #11 fills it | | Q1 |
| Timer + auto-submit at zero | | #11 | | Separate feature |
| Picking chapters for a shorter test | | later (not in PLAN.md yet) | | 2019 has 406 questions |
| Question paper panel (all pictures) | | maybe | | Nice, not needed |
| Collapse-palette arrow | | maybe | | Small screens stack instead |
| Profile / language, scroll arrows | | | ✓ | No value here |

| Choice | Pros | Cons |
|---|---|---|
| Sticking to NTA's save rules | Real exam habit (unsaved = not counted) | Students used to other apps may lose an answer |
| Palette below the question on narrow screens | Works on phones, no collapse code | Differs from NTA |

### Component tree

```mermaid
flowchart TD
    App[App.svelte<br/>switches on testState.screen] --> Up[existing: KeySetup, PdfUpload]
    Up --> RQ[ReadQuestions.svelte] --> ST[StartTest.svelte<br/>button + unchecked-types note]
    App --> IN[Instructions.svelte<br/>legend + rules + ready]
    App --> TS[TestScreen.svelte<br/>layout, timer slot, section tabs]
    TS --> QV[QuestionView.svelte<br/>number, picture, switch link]
    QV --> AI[AnswerInput.svelte<br/>option buttons or read-only box + keypad]
    TS --> NB[NavBar.svelte<br/>Save & Next, Mark & Next, Clear, Back, Next]
    TS --> PA[Palette.svelte<br/>counts + numbers + Submit]
    PA --> LG[Legend.svelte<br/>shapes, shared with Instructions]
    TS --> SS[SubmitSummary.svelte<br/>counts table, Yes / No]
    App --> DN[Submitted placeholder<br/>replaced by #7]
    TT[(test.svelte.ts<br/>state + actions)] -.-> IN & TS & QV & AI & NB & PA & SS
```

| Component | In 1-2 sentences |
|---|---|
| `test.svelte.ts` | `testState` and plain functions: start, go, saveNext, markNext, clear, back, next, switchType, submit, status, counts |
| `StartTest.svelte` | "Start test" button under the #3 summary, shown only when cutting is done and the AI isn't running |
| `Instructions.svelte` | Rules in 5 bullets, the legend, "I am ready to begin" and "Back" |
| `TestScreen.svelte` | Grid: top bar (title, empty timer slot top right), tabs, question pane, palette pane |
| `QuestionView.svelte` | "Question 12" (+ chapter), the picture or "No picture found", the switch link |
| `AnswerInput.svelte` | Buttons from `labels` (click again deselects), or a read-only box filled by the on-screen keypad only; edits `testState.draft` only |
| `NavBar.svelte` | The five buttons, calling the actions |
| `Palette.svelte` | Counts, the numbers of the current section in their status shape, current one outlined, Submit |
| `Legend.svelte` | The 5 shapes with NTA's wording |
| `SubmitSummary.svelte` | Table per chapter: answered, not answered, not visited, marked, answered and marked; Yes / No |

### State shape (`src/test/test.svelte.ts`)

```ts
export type Response = {
  answer: string // saved answer: a label from `labels` or the number as typed; '' if none
  marked: boolean // marked for review
  visited: boolean
}
export type Status = 'notVisited' | 'notAnswered' | 'answered' | 'marked' | 'answeredMarked'

export const testState = $state({
  screen: 'off' as 'off' | 'instructions' | 'test' | 'submitted',
  current: 0, // index in extractState.questions
  draft: '', // what the input shows; saved only by Save & Next or Mark for Review & Next
  confirming: false, // submit summary open
  responses: {} as Record<string, Response>, // by question id; filled for every question at start
})
```

**What #7 reads after Submit** (`screen === 'submitted'`):

| Read | Meaning |
|---|---|
| `extractState.questions[i]` | `type`, `labels`, `answer` (key). `type` may have been switched during the test |
| `testState.responses[id].answer` | Student's saved answer; `''` = not answered. Counted even if `marked` (NTA rule) |
| `responses[id].marked`, `visited` | For the report's counts only |

- Unsaved `draft` is never scored (NTA rule; also at #11 time-out).
- #8 will download `responses` with the questions; #12 restores it.

### Rules for the actions

| Action | Effect |
|---|---|
| go(i) (palette, tab, Back, Next) | `visited = true`; `draft` = saved answer. Draft of the old question is dropped |
| Save & Next | `answer = draft` (cleaned), `marked = false`, go(current + 1); stays on the last question |
| Mark for Review & Next | `answer = draft`, `marked = true`, go(current + 1) |
| Clear Response | `draft = ''`, `answer = ''` |
| switchType | Flip `question.type`; labels = labels of the first options question in the paper, else 1-4; `[]` for number. Clears draft and answer |
| Number cleaning | Keep `-`, digits and one `.`; `''` if no digit |
| submit | `confirming = true`; Yes sets `screen = 'submitted'`; No closes |

## Getting from #3 into the test

```mermaid
flowchart LR
    C[Cutting done<br/>questions = total] --> A{AI running?}
    A -->|yes| W[No Start button yet]
    A -->|no| B[Start test]
    B --> N{Unsure types<br/>not asked?}
    N -->|yes| M[Note: N types not checked,<br/>shown as options; use the switch link]
    N -->|no| I[Instructions]
    M --> I
```

| Case | Decision |
|---|---|
| Start appears | After cutting finishes and the AI isn't running. AI run is optional |
| AI never run / failed | Allowed. Note under the button: "N question types weren't checked; they show as options" |
| Empty `answer` | Shown like any other question (the student can't tell in a real paper); #7 skips scoring |
| No picture | Shown with "No picture found for this question. See the PDF." Input still works |
| Choosing another PDF | Not possible during the test (upload screen hidden). Back from Instructions returns to it |
| Leaving the page | `beforeunload` warning while on Instructions or Test (memory only, nothing saved) |

## Scope

| Area | In | Out |
|---|---|---|
| UI | Instructions, test screen, palette, nav bar, answer input, keypad, submit summary, submitted placeholder | Timer (#11), report (#7), editing answers/topics (#9), question paper panel |
| UX | NTA save rules, section tabs per chapter, switch link, leave warning, stacked layout under 700 px | Picking chapters, keyboard shortcuts, resuming after reload (#8/#12) |
| Frontend logic | `testState`, actions, status and counts | Scoring (#7), JSON (#8) |
| Server | none | |
| Database | none, memory only | |

## Choices

| What | Chose | Pros | Cons |
|---|---|---|---|
| Where answers live | `testState.responses` by question id, separate from `Question` | #3 data stays the key; #8 can save both | Two places to read in #7 |
| Switch link edits | `question.type` / `labels` in `extractState` directly | One truth for #7 and #9 | The test changes #3 data |
| Status | Stored `answer`, `marked`, `visited`; status derived | No status to keep in sync | A tiny function |
| Screens | `testState.screen` in `App.svelte`, no router | No dependency | Browser Back leaves the app (warned) |
| Shapes | CSS `clip-path` and `border-radius` | No images | Approximates NTA's pictures |
| Sections | Chapters (#3's `chapter`), tabs "Chapter 1"… only if > 1 | Fits the papers | No chapter names in the data |
| Keypad | Only input: 0-9, `.`, `-`, Backspace, Clear; box is `readonly` with `inputmode="none"` (no phone keyboard) | Same as NTA; taps work on phones | Slower than typing |

## Steps

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| 1 | **Entry and state.** `testState`, `Response`, `start()` (fills `responses`, `screen = 'instructions'`); StartTest button and note; App switches screens; Instructions with Legend, "Back" and "I am ready to begin" (→ empty test screen); `beforeunload` warning | `src/test/test.svelte.ts`, `src/test/StartTest.svelte`, `src/test/Instructions.svelte`, `src/test/Legend.svelte`, `src/extract/ReadQuestions.svelte`, `src/App.svelte` | Browser: no Start while cutting or AI running; note shows the unchecked count when AI wasn't run; Back keeps the questions; ready shows the empty test screen; reload asks to confirm. `npm run check` passes | done, verified |
| 2 | **Layout and question.** TestScreen grid with empty timer slot top right, chapter tabs, QuestionView with picture or no-picture message | `src/test/TestScreen.svelte`, `src/test/QuestionView.svelte`, `src/app.css` if needed | Browser: 2019 shows 24 tabs, 2024 none; picture fits at 1280 px and at 400 px (palette below) | done, verified |
| 3 | **Answer input.** Option buttons from `labels` (click again deselects), read-only number box + keypad (only way to enter), switch link via `switchType` | `src/test/AnswerInput.svelte`, `src/test/test.svelte.ts` | Browser: 2019 shows a-d buttons, 2024 1-4; keypad types `-12.5`, Backspace and Clear work, a second `.` is ignored; typing on the real keyboard changes nothing; switch flips both ways with the right labels | done, verified |
| 4 | **Nav bar and save rules.** Save & Next, Mark for Review & Next, Clear Response, Back, Next | `src/test/NavBar.svelte`, `src/test/test.svelte.ts` | Browser: unsaved choice is gone after Next or a palette jump; saved one comes back; Save & Next on a chapter's last question opens the next chapter's first; stays on the very last | done, verified |
| 5 | **Palette.** Counts, shapes, current outline, jump on click, Submit button | `src/test/Palette.svelte` | Browser: each of the 5 statuses shows its shape and colour and counts add up to the section size | done, verified |
| 6 | **Submit.** Summary table per chapter, Yes / No; submitted placeholder with the answered count | `src/test/SubmitSummary.svelte`, `src/App.svelte` | Browser: No returns unchanged; Yes shows the placeholder; `testState.responses` matches what was saved (console) | done, verified |
| | **STOP. USER CHECK** (step 7) | | The user takes a short test on a real paper and agrees with the feel | passed 2026-12-18: "good enough to move forward"; styling goes to #14 |
| 8 | **Labels from the same chapter.** `switchType` to options takes `labels` from an options question in the same chapter, else the paper, else 1-4 | `src/test/test.svelte.ts` | Browser, 2019: set chapter 2's labels to A-D in the console, switch a chapter-2 question to number and back: A-D; same in chapter 1: a-d. 2024: 1-4. `npm run check` passes | done, verified |
| 9 | **Chapter names.** `CutQuestion` gets `page` (page of its number). `chapterNames(pages, cuts)` in `cut.ts` reads the header (words above 60) of each chapter's first page, the text before the first dash; kept only if every chapter gets a distinct, non-empty name, else `[]`. Stored as `extractState.chapterNames`; `chapterName(n)` gives the name or "Chapter n" for tabs, question header and summary | `src/extract/cut.ts`, `src/extract/extract.svelte.ts`, `src/test/*.svelte` | Browser: 2019 gives 24 names, e.g. 1 "Units Dimensions & Errors", 11 "Thermal Properties & Heat Transfer", 24 "Modern Physics"; 2022 to 2025 give `[]`. Question counts, ids and answers of all 5 PDFs unchanged. `npm run check` passes | done, verified |
| 10 | **Choose chapters or parts.** `groups()` in `test.svelte.ts`: one group per chapter (name or "Chapter n"); a one-chapter paper gets parts of 50 instead ("Questions 1–50", "51–100"…, last may be shorter). On Instructions: a checkbox per group (label + question count), all ticked, "All" / "None"; "I am ready to begin" disabled when none. `begin(chosen)` sets `testState.questions` (paper order) and `responses` for them only. Tabs, palette, nav, summary and submitted count use the chosen groups and `testState.questions` | `src/test/test.svelte.ts`, `src/test/Instructions.svelte`, `TestScreen`, `Palette`, `NavBar`, `QuestionView`, `SubmitSummary`, `src/App.svelte` | Browser, 2019: tick only 2 and 5: 2 tabs, 35 questions (22 + 13), `responses` has 35 keys, Save & Next on chapter 2's last opens chapter 5's first, summary has 2 rows. 2024: 4 parts of 50; tick 1–50 and 151–200: 100 questions, 2 tabs, Save & Next on Q50 opens Q151, summary has 2 rows. "None" disables the button. Back, then Start test: all ticked again | done, verified |
| | **STOP. USER CHECK 8** | | The user picks 2 or 3 chapters of 2019, checks the names, the labels after a switch, and submits; then picks 2 parts of 2024 and submits | done (user, 2026-12-18) |

**Browser checks (all steps)**
- Own dev server on port 5174 (`--strictPort`); never touch 5173. One headless Chrome at a time; stop both afterwards.
- Network blocked except localhost; fake key in `localStorage`. PDFs from `dummy_data/` are loaded locally only, never sent anywhere.
- AI: not run, or `fetch` mocked (e.g. one question returns `number`). Never open `session.txt`.
- `npm run check` and `npm run build` pass after every step.

## Round 2: labels fix and chapter choice (PLAN 2026-12-18)
After user check 7 the user asked for two more things in #6. Styling ideas go to #14.

```mermaid
flowchart LR
    ST[Start test] --> IN[Instructions<br/>+ chapter checkboxes<br/>if > 1 chapter]
    IN -->|begin, chosen chapters| TQ[(testState.questions<br/>chosen only)]
    TQ --> T[Tabs, palette,<br/>summary]
    TQ --> R[(responses<br/>chosen only)]
    TQ --> N[#7]
    R --> N
```

**Labels.** In `cut.ts` the label style is set once per paper, except a question whose own answer is a letter. Same chapter first, then the paper, then 1-4, covers both.
- **Note for #7:** compare letters ignoring case (`a` = `A`). Cheap, and safe because a-d and A-D name the same options.

**Chapter names: can the code read them?** Yes, on 2019, cheaply, from positions #3 already has (headers above y 60, which the cutting rules ignore).

| PDF | Header on a chapter's first page | Result |
|---|---|---|
| 2019, all 24 chapters | "Kinematics – JEE Main 2019 INDEX", "Rotation – …", "Modern Physics – …" | 24 distinct names before the dash |
| 2022 | "EDUNITI TOP 200 QUESTIONS JEE MAIN 2022 - PHYSICS" | one chapter, so `[]` |
| 2023, 2024, 2025 | "TOP 200 Questions JEE MAIN 2024 PHYSICS" (no dash) | one chapter, so `[]` |

- The header name can be shorter than the index's ("Rotation" vs "Rotational Motion"). The index table is harder to read; not used.
- Tuned on one publisher, like all cutting rules. Anything odd gives `[]`, so "Chapter n" as today.

**Choosing chapters**

| Part | Design |
|---|---|
| Where | Instructions page, above "I am ready to begin"; one-chapter papers show parts of 50 instead (see below) |
| Default | All ticked; "All" / "None" buttons; begin disabled when none |
| Label | "Kinematics (22)" or "Chapter 2 (22)" |
| Tabs, palette, summary | Chosen chapters only |
| Back from Instructions | Choice resets to all (as `responses` already do) |

**State change** (`src/test/test.svelte.ts`):

```ts
testState.questions: Question[] // chosen chapters' questions, same objects as in extractState, paper order
// current is now an index in testState.questions; responses only has their ids
```
`extractState.chapterNames: string[]` (index = chapter − 1; `[]` = use "Chapter n"). #8 must download it too.

**What #7 reads** (replaces the table above): `testState.questions` = the questions in the test; for each, `responses[id].answer` (letters compared ignoring case) and the question's `type`, `labels`, `answer`.

| Choice | Chose | Pros | Cons |
|---|---|---|---|
| Subset | `testState.questions` holds the chosen objects | Components just swap the array; switch link still edits #3 data | One more field |
| Names | Page header before the dash, all-or-nothing | No AI, about 15 lines | Only one publisher's layout tested |
| Where to choose | Instructions page | Already the step before the test | none |

**User answers (round 2, 2026-12-18)**

| # | Question | Answer |
|---|---|---|
| A | One-chapter papers | **Offer parts** of 50 (not the recommendation) |
| B | Chapter names | Read from page headers, all-or-nothing |

**Parts (one-chapter papers only)**

| Part | Design |
|---|---|
| Groups | `groups()` returns `{ name, questions }[]`: chapters if > 1 chapter, else parts of 50 in paper order |
| Names | "Questions 1–50", "Questions 51–100"… by printed number; last part may be shorter (e.g. "151–200", or "201–206") |
| Checkbox list | Same list, All / None and disabled begin as chapters |
| Tabs | One tab per chosen group, named like the checkbox (without the count) |
| Palette | Questions of the current question's group |
| Submit summary | One row per chosen group, its name in "Section" |
| #7 receives | Same as chapters: `testState.questions` (chosen, paper order) and `responses`. Parts are only a view; no part field is stored |

## Decisions by the user (2026-12-18)

| # | Question | Answer |
|---|---|---|
| 1 | Timer | Keep #11 separate; #6 leaves the empty top-right space |
| 2 | Sections | Tabs per chapter, one question visible at a time |
| 3 | Saving | Only Save & Next and Mark for Review & Next save, as in NTA |
| 4 | Number answers | **On-screen keypad only, as in NTA.** The real keyboard doesn't type into the box (not the recommendation) |
| 5 | Instructions | Short page before the test |

## How it works (as built)

| File | Role |
|---|---|
| `src/test/test.svelte.ts` | `testState`, actions (`start`, `go`, `saveNext`, `markNext`, `clear`, `back`, `next`, `switchType`), `status`, `counts` |
| `src/test/StartTest.svelte` | In `ReadQuestions.svelte`, after cutting and while the AI isn't running; note with the unchecked-type count |
| `src/App.svelte` | Switches on `testState.screen`; `beforeunload` warning on Instructions and Test only |
| `src/test/Instructions.svelte`, `Legend.svelte` | 5 rules, legend; Back / "I am ready to begin" |
| `src/test/TestScreen.svelte` | Grid; empty `.timer` div top right for #11; chapter tabs if > 1 chapter; stacks under 700 px |
| `src/test/QuestionView.svelte`, `AnswerInput.svelte` | Picture, switch link; option buttons or `readonly` box + keypad (0-9, `.`, `-` first only, Backspace, Clear) |
| `src/test/NavBar.svelte`, `Palette.svelte`, `SubmitSummary.svelte` | Buttons; palette of the current chapter; per-chapter table, Yes / No |
| `src/app.css` | `.shape` classes: NTA-like shapes with `clip-path` and `border-radius` |

Gotchas
- The current-question outline is on a wrapper `span`: `clip-path` would cut it off the shape.
- Back from Instructions, then Start again, resets `responses`. Harmless: nothing can be answered before "I am ready to begin", and there is no way back once the test runs.
- A number draft without a digit (`-`, `.`) saves as `''`.
- `switchType` to options copies the labels of the paper's **first** options question, else 1-4. Fine on the 5 samples (2019: all 24 chapters a-d; others 1-4). Case comes per key in `cut.ts`, so a paper mixing a-d and A-D keys could get the wrong case.
- Enter or Space on a focused keypad button presses it again (normal button behaviour); typing digits does nothing.
- Build warns about a chunk over 500 kB. It existed before #6 (503 kB without `src/test/`); #6 adds 12 kB (515 kB, 160 kB gzip).

## Verification (VERIFY 2026-12-18)
Own dev server on 5174 (stopped afterwards; 5173 untouched), one headless Chrome, network blocked except localhost, fake key, local sample PDFs, AI not run. 0 external requests, 0 exceptions.

| Check | Result |
|---|---|
| `npm run check` | pass, 0 errors, 0 warnings |
| `npm run build` | pass; chunk-size warning existed before #6 |
| No Start button while cutting (2019, 2024, polled every 100 ms) | pass |
| Leave warning: cutting screen, after cutting / Instructions, Test / Submitted | no, no / yes, yes / no |
| Unchecked-types note | pass: 3 (2019), 129 (2024) |
| Draft, then palette jump: not saved; draft gone on return | pass |
| Mark for Review & Next with an answer | pass: `{answer:'c', marked:true}`, status answeredMarked |
| Mark for Review & Next without one | pass: `{answer:'', marked:true}`, status marked; `answer` empty, so #7 won't score it |
| Keypad 1, 2 then real keys `5`, `.`, Backspace, inserted text, paste | pass: draft stays `12` |
| Key `7` with a keypad button focused | pass: nothing typed |
| Save & Next saves the number | pass: `{answer:'12'}` |
| Switch number → options | pass: a-d (2019), 1-4 (2024); saved answer cleared |
| Submit summary rows add up; Yes shows the placeholder with the answered count | pass |
| Steps 2 to 6 visuals (24 tabs, 400 px stacking, 5 shapes, summary) | pass, from the implementer's screenshots |
| `responses` shape matches "What #7 reads" | pass |
| Real student use, real phone | not tested (step 7) |

## What's left
- Done (2026-12-18): the upload screen's question list uses `chapterName` (`src/extract/ReadQuestions.svelte`).
- #14: warnings from `findWarnings` (`src/extract/cut.ts`) still say "chapter n"; a dash inside a chapter name ("X-Rays") cuts the name short.
- #7: compare letters ignoring case.
- Timer (#11) fills `.timer` and calls the Submit path at zero.
- #7 replaces the "Test submitted" placeholder in `App.svelte`.

## Round 2 as built (VERIFY 2026-12-18)

| File | Role |
|---|---|
| `src/extract/cut.ts` | `CutQuestion.page`; `chapterNames(pages, cuts)`: header words above y 60 of each chapter's first page, text before the first `-`, `–` or `—`; `[]` for one chapter, or if any name is empty or repeated |
| `src/extract/extract.svelte.ts` | `extractState.chapterNames`, `chapterName(n)` (name or "Chapter n") |
| `src/test/test.svelte.ts` | `groups()` (chapters or parts of 50), `chosenGroups()`, `begin(chosen)`; `switchType` same chapter → paper → 1-4 |
| `src/test/Instructions.svelte` | Checkbox list, All / None, begin disabled when none |

Gotchas
- Cutting itself is unchanged: the diff against the pre-round-2 `cut.ts` only adds `page` and `chapterNames`.
- A hyphen inside a chapter name ("X-Rays – …") would cut the name to "X". Not in the samples.
- One group ticked: no tabs (as for one chapter); the summary row shows the group's name.
- Parts are a view only; nothing about them is stored.
- The step 8 check used chapter 5 as the A-D chapter instead of 2; same test.

| Check | Result |
|---|---|
| `npm run check`, `npm run build` | pass (517 kB, warning existed before #6) |
| `chapterNames` in Node on all 5 PDFs (local only) | 2019: 24 distinct names, "Units Dimensions & Errors" … "Modern Physics"; 2022 to 2025: `[]` |
| Title-only headers split into 2 fake chapters (2022 has a dash: "… JEE MAIN 2022 - PHYSICS") | `[]`: same name twice, so rejected |
| 2019: 24 checkboxes with names and counts; None disables begin; Back + Start: all 24 ticked again | pass |
| 2019: Kinematics + COM & Collision | 35 questions, 35 `responses` keys, 2 tabs, palette 22; Save & Next on Q22 opens COM Q1; summary 2 rows |
| 2024: 4 parts; 1–50 + 151–200 | 100 questions, 100 keys, 2 tabs; Save & Next on Q50 opens Q151; summary 2 rows |
| Labels: chapter 5 forced to A-D, switch twice | A-D; chapter 2: a-d |
| No outside requests, no page errors | pass (0, 0) |
| Real student use | not tested (user check 8) |

**User check 8 (what to do)**
1. Upload the 2019 paper, then Start test. Check that the chapter names look right.
2. Tick 2 or 3 chapters only, then begin. Check the tabs, palette and the chapter name next to the question number.
3. On a question with options, use the switch link twice: the buttons should come back as a-d.
4. Answer a few questions, Submit, check one row per chapter, Yes.
5. Reload, upload 2024, Start test. Check the 4 parts, tick 2 of them, answer a few, Submit.
