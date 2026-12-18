# Answer key in a separate PDF (#4)

> PLAN 2026-12-18. **Approved by the user 2026-12-18** with no edits; answers under "Decisions by the user". Step 6 is in.
> **Built and verified 2026-12-19** (round 2: P1 to P3 fixed). User check passed. **Done 2026-12-19.**

## Summary
After the question PDF is cut, an optional second input reads a separate answer key PDF with #3's rules (code, no AI).
It fills answers only where the question PDF has none, then the key settles types as in #3.

```mermaid
flowchart LR
    Q[Question PDF] -->|cut as today| X[(Questions<br/>some without answers)]
    X --> I{Answers missing<br/>and no type run yet?}
    I -->|yes| K[Answer key PDF input]
    K -->|text positions only,<br/>no page images| R[readKeyFile<br/>cut.ts]
    R -->|id to printed answer| F[Fill missing answers,<br/>describe again]
    F --> X
    F --> S[Summary:<br/>found 198 of 200,<br/>missing 12, 57]
    X --> T[Find types<br/>Decision 2, fewer requests]
```

## Findings (local only, nothing sent anywhere)

| Question | Answer |
|---|---|
| Keys inside the sample PDFs? | **All 5 have their key inside.** 2019: 24 one-page keys, one after each chapter. 2022 to 2025: 2 key pages at the end |
| Separate key PDF, or paper without a key? | **None** in `dummy_data/` |
| Key formats `readKey` reads | Table rows `Q ANS`, up to 4 columns (2022 to 2025); a list `1. c` (2019); `11.d` joined; a number without its dot below the one before; a note after the answer (`Bonus (3100 is correct answer)`); words far right (links) dropped |
| `splitAnswer` | Answer = a letter a-d / A-D or a signed decimal; anything else becomes a note with no answer |
| Key page rule (cut.ts) | Body text has `ANSWER KEY` and no `INDEX`, `CHAPTERS`, `QUESTION` (header above y 60 ignored) |

**Simulated split** (poppler `pdfseparate` / `pdfunite`, then cut.ts and pdf.js in Node, in `/tmp/claude-1000/s/674081152645/scratchpad/plan4/`):

| Paper | Questions PDF, cut today | Key PDF, `readKey` per page |
|---|---|---|
| 2023 (key p35-36 removed) | 200 questions, 1 chapter, all with pictures, 0 answers | p1: 1 to 124, p2: 125 to 200; all key pages detected |
| 2022 (key p41-42) | 200, 1 chapter, 0 answers | p1: 1 to 124, p2: 125 to 200 |
| 2019 (24 key pages) | 406, **24 chapters** (A4's restart at 1), sizes 14, 22, 9 ... 24 | 24 pages, each starting at 1; sizes **identical** to the chapters |

- Cutting needs no change for a paper without a key.
- Rule "a key page whose smallest number is 1 starts a new key section" maps the sections to chapters on all three.

## Scope

| Area | In | Out |
|---|---|---|
| UI | "Answer key PDF (optional)" input in `ReadQuestions`, "Reading the answer key..." line, summary lines, error line | Styling (#14) |
| UX | Input shows after cutting, only if some question has no printed answer, only for a PDF (not an opened JSON), only before "Find question types" | Adding a key after the type run or to an opened JSON; editing answers by hand (#10 dropped) |
| Frontend logic | `isKeyPage` shared, `readKeyFile` (sections), `readPositionsOnly`, `addKeyFile` (fill gaps, describe again, warnings) | Several chapters' keys restarting on one page; scanned keys; AI reading of keys |
| Server | none | |
| Database | none, memory only. Answers reach the JSON (#8) through the existing `Question` fields | |

## Design

**1. Entry point**

| Case | What happens |
|---|---|
| Question PDF has every answer (all 5 samples) | No key input shown. Nothing changes |
| Some or all answers missing | Input "Answer key PDF (optional)" under the warnings, above "Find question types" |
| Type run started, or file opened from JSON | Input hidden |
| Question PDF already has some answers | Key PDF only fills questions with no printed answer; the paper's own key wins |
| Second key PDF chosen | Fills the remaining gaps again (same rule) |

**2. Matching** (all in `cut.ts`)
- Key PDF pages: same `isKeyPage` rule, same `readKey`. Section counter goes up on the first key page and on each page whose smallest number is 1.
- Entry id = `${section}-${number}`, matched to `question.id` (`${chapter}-${number}`).
- Summary lines after reading:

| Situation | Line |
|---|---|
| Normal | `Answer key: found 198 of 200 missing answers. Still missing: 12, 57` (chapter names when several chapters, as in `findWarnings`) |
| Extra entries | `Key entries with no question: 3` |
| Sections ≠ chapters | `The key has 3 sections, the paper has 24 chapters. Check the answers.` |
| Nothing read | `No answer key found in this PDF.` (questions unchanged) |

**3. Types**
- After filling `printed`, run the existing `describeQuestions(cuts)` again and copy `type`, `typeIsSure`, `labels`, `answer`, `note` into each question (picture kept).
- Since the type run hasn't started, nothing from the AI is lost; `notDone` and the "N AI requests" count drop by themselves (`$derived`).
- `findWarnings` runs again.

**4. No key at all (today, unchanged except Q3)**

| Where | Today |
|---|---|
| List | "No answer found: 1, 2, ... 200" (one long line); every question "No answer, won't be scored"; labels 1-4 (paper may print a-d) |
| Types | All unsure: Decision 2 for every question (200 requests, well under 10,000 a day) |
| Test | Works normally |
| Report | Every question "Not scored", marks 0 / 0; "No question in this test can be scored..." |

- Fine for a POC: honest and nothing breaks. Q3 proposes a shorter line.

**5. Testing without a real separate key**
- Split sample PDFs locally into `/tmp/claude-1000/s/674081152645/scratchpad/plan4/out/` (already made: `2023-*`, `2022-*`, `2019-*` `-questions.pdf` / `-key.pdf`).
- Never in the project, never uploaded. Recreate if the scratchpad was cleared:

```sh
# example: 2023, key pages 35-36
pdfseparate "dummy_data/Challenge 2_...2023 Physics.pdf" $S/pages/p-%03d.pdf
pdfunite $S/pages/p-00{1..9}.pdf $S/pages/p-0{10..34}.pdf $S/out/2023-questions.pdf
pdfunite $S/pages/p-035.pdf $S/pages/p-036.pdf $S/out/2023-key.pdf
```

- 2019 key pages: 4 7 9 11 14 18 21 23 25 28 31 35 38 42 45 50 54 56 58 60 62 66 69 72. 2022: 41 42.
- `pdfunite` prints xref warnings on these files; the output opens fine.

## Choices

| What | Chose | Pros | Cons |
|---|---|---|---|
| When the input shows | After cutting, only with missing answers, before the type run | No AI result to merge; never shown for the samples | Key can't be added after the type run (pick the PDF again) |
| Conflict with the paper's key | Paper wins, key PDF fills gaps only | No conflict code or messages | A wrong in-paper key can't be overridden |
| Reading the key PDF | Text positions only (`readPositions`), no page images | Fast, little memory; `pdfState.pages` of the question PDF untouched | A second small function in `pdf.svelte.ts` |
| Key page detection | Same `isKeyPage` rule as the question PDF | One rule, tuned on 5 keys | A key PDF titled "... Questions" in the body would be skipped |
| Sections | New section when a key page starts at 1 | Matches 2019's 24 chapters; 2-page keys continue | Two chapters' keys on one page get merged (later wins) |
| Re-describing | Keep the last `cuts` in `extract.svelte.ts`, set `printed`, call `describeQuestions` again | Reuses #3's type and label rules exactly | One module variable to clear in `clearQuestions` |
| Tests | Browser checks with split PDFs; no Vitest (stack: scoring only) | Follows CLAUDE.md | No automated test for `readKeyFile` |

## Components

| Component | 1-2 sentences | File |
|---|---|---|
| `isKeyPage(words)` | The existing key-page test moved into a function; `cutQuestions` calls it. No behaviour change | `src/extract/cut.ts` |
| `readKeyFile(pages)` | Reads every key page with `readKey`, counts sections (restart at 1), returns `Map<id, printed>` | `src/extract/cut.ts` |
| `readPositionsOnly(file)` | Opens a PDF with pdf.js and returns `readPositions` for each page, with the same error messages as `renderPages` | `src/pdf/pdf.svelte.ts` |
| `addKeyFile(file)` | Fills `printed` where empty, describes again, updates questions in place, warnings and `keySummary` lines | `src/extract/extract.svelte.ts` |
| Key input | Input, busy line, error, summary lines; visibility rule from "Entry point" | `src/extract/ReadQuestions.svelte` |

## Steps

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| 1 | Move the key-page test into exported `isKeyPage(words)`; `cutQuestions` uses it | `src/extract/cut.ts` | `npm run check` passes. Browser (own port, not 5173): the 5 sample PDFs still give 406 / 200 / 200 / 200 / 200 questions with no "No answer found" line | done |
| 2 | Add `readKeyFile(pages: PagePositions[]): Map<string, string>` (body filter + `joinTouching` as in `cutQuestions`, `isKeyPage`, `readKey`, section rule) | `src/extract/cut.ts` | `npm run check` passes; used in step 4's checks | done |
| 3 | Add `readPositionsOnly(file)`; share the error-message mapping with `renderPages` | `src/pdf/pdf.svelte.ts` | `npm run check` passes; a renamed `.txt` as key PDF shows "This file isn't a PDF..." (step 5) | done |
| 4 | Keep `cuts` (cleared in `clearQuestions`). `addKeyFile(file)`: fill empty `printed`, `describeQuestions` again, `Object.assign` the 5 fields into each question, `findWarnings` again, set `extractState.keySummary: string[]` (cleared in `clearQuestions`) | `src/extract/extract.svelte.ts` | `npm run check` passes | done |
| 5 | Input "Answer key PDF (optional)" in `ReadQuestions` with the visibility rule, "Reading the answer key...", error and summary lines | `src/extract/ReadQuestions.svelte` | `npm run check`, `npm run build` pass. Browser with the split files below | done (P2, P3 fixed in round 2) |
| 6 | (Only if Q3 = yes) In `findWarnings`, when no question has an answer or note, show one line instead of the list | `src/extract/cut.ts` | `2023-questions.pdf` alone shows the one line; samples unchanged | done (P1 fixed in round 2) |

**Step 5 browser checks** (own port, fake key, network blocked except localhost; files from the scratchpad)

| Input | Expected |
|---|---|
| `2023-questions.pdf`, then `2023-key.pdf` | "found 200 of 200"; answers match the full 2023 PDF for all 200; "Find question types (122 AI requests)", as for the full PDF (200 before the key) |
| `2019-questions.pdf`, then `2019-key.pdf` | "found 406 of 406"; answers and types identical to the full 2019 PDF (3 AI requests); 24 chapter names |
| `2022-questions.pdf`, then `2023-key.pdf` (wrong key) | Answers filled, no crash (counts equal, so no warning: known limit) |
| `2019-questions.pdf`, then `2023-key.pdf` | "The key has 1 sections, the paper has 24 chapters..." and a missing list |
| Any full sample PDF | No key input shown |
| `2023-questions.pdf`, press "Find question types" | Key input disappears |
| Opened JSON | No key input |
| `2023-questions.pdf`, add key, download JSON, reopen | Answers present, no key input, no network request |

**User check (short):** pick `2023-questions.pdf`, then `2023-key.pdf`; see "found 200 of 200", spot-check 3 answers against the original PDF, take a 5-question test and see it scored.

## Open questions

| # | Question | Recommendation |
|---|---|---|
| Q1 | When may the key PDF be added? | **After cutting, before the type run, only if answers are missing.** Alternative: also after the type run (needs merging AI types, more code) |
| Q2 | Question PDF already has some answers: which wins? | **The paper's own key; the key PDF fills gaps only.** Alternative: key PDF replaces all, with a "changed N answers" line |
| Q3 | No key at all: replace the 200-number "No answer found" line with one line "No answer key found. Add an answer key PDF, or the test won't be scored"? | **Yes** (step 6, a few lines). Otherwise leave as today |
| Q4 | Key PDF titled with "Questions" in its body would be skipped by the shared rule. Relax it for the key PDF (read any page with key rows)? | **No for now**: keep one tuned rule; revisit when a real separate key fails |

## Decisions by the user (2026-12-18)

| # | Answer |
|---|---|
| Q1 | Key PDF only after cutting, before the type run, only with missing answers |
| Q2 | The paper's own key wins; the key PDF fills gaps only |
| Q3 | Yes: one line when there is no key at all (step 6 in) |
| Q4 | No loosening of the key-page rule for now |
| Q5 | Build #4 now |

## How it works

| File | What |
|---|---|
| `src/extract/cut.ts` | `isKeyPage(words)` shared by `cutQuestions` and `readKeyFile`; `readKeyFile(pages)` returns `Map<"section-number", printed>`, new section on the first key page and each page starting at 1; `findWarnings` gives one line when no question has an answer or note |
| `src/pdf/pdf.svelte.ts` | `readPositionsOnly(file)`: text and picture positions per page, no rendering; `readError` shared with `renderPages` |
| `src/extract/extract.svelte.ts` | Module `cuts` kept from `extractQuestions`, cleared in `clearQuestions` (also run by `openJson`). `addKeyFile`: fills only cuts with empty `printed`, runs `describeQuestions` again, copies `type`, `typeIsSure`, `labels`, `answer`, `note` into each question, re-runs `findWarnings`, writes `extractState.keySummary` |
| `src/extract/ReadQuestions.svelte` | `canAddKey` = PDF (not JSON), type run not started, some question without answer or note. Input disabled while reading; "Find question types" hidden while reading. Read errors go into `extractState.keySummary`, so a new PDF or JSON clears them |

- Gotchas:
  - Old runs: `addKeyFile` checks `run` after reading, so a new PDF or JSON picked meanwhile wins.
  - A second key PDF fills only what is still empty; the input disappears once every question has an answer or note.
  - `vite dev` refuses a second dev server while the user's runs on 5173 (`vite:command-lock`); VERIFY used `vite preview` of the build on its own port.

## Verification (2026-12-19, own headless Chrome, `vite preview` on 5418, fake key, network blocked except localhost)

| Check | Result |
|---|---|
| `npm run check` / `npm run build` / `npm test` | 0 errors / built / 18 passed |
| 5 full samples, outputs before vs after (implementer's dumps) | identical (cuts, names, questions, warnings) |
| Full 2019, 2023, 2022 in the browser | no key input; 3 / 122 / 0 AI requests as before |
| Split PDFs without key | only the warning line changed (one line instead of the list) |
| 2023 questions + 2023 key | "found 200 of 200"; all 200 cards identical to the full PDF; type button 200 to 122; 0 Google requests from the key |
| 2019 questions + 2019 key | "found 406 of 406"; all 406 cards identical to the full PDF, 24 chapter names; 3 AI requests |
| 2022 questions + 2022 key | 200 cards identical to the full PDF |
| 2019 questions + 2023 key | found 14 of 406; "Key entries with no question: 186"; "The key has 1 sections, the paper has 24 chapters"; **"Still missing" line is 9,545 characters** (P3) |
| `.txt` as key PDF | "This file isn't a PDF..."; input stays |
| Error, then a new PDF, then an opened JSON | **the error stays on screen through both** (P2) |
| Opened JSON saved without answers | **"Add an answer key PDF" shown, but no input** (P1) |
| Key added, JSON downloaded and reopened | 200 answers, no key input, 0 requests while opening |
| Type run started | key input disappears |
| `addKeyFile` twice at once | not possible: input disabled while reading, only caller (code read) |
| Paper's own key never overwritten | code read: only cuts with empty `printed` are filled. Not tested with a partly keyed PDF |
| `cuts` cleared on JSON open | yes: `openJson` calls `clearQuestions` (code read) |
| Round 2: `npm run check` / `build` / `test` | 0 errors / built / 18 passed |
| Round 2: 2019 questions + 2023 key | "Still missing" line 302 characters (first 10, "and N more") |
| Round 2: `.txt` key error, then a new PDF, then an opened JSON | error cleared |
| Round 2: opened JSON without answers | "No answer key found, so the test won't be scored."; no input |
| Round 2: 2023 questions + 2023 key | still 200 of 200 cards identical to the full PDF; 0 Google requests |
| Real separate key PDF from another publisher, user click-through | not tested |

## What's left

- Fixed in round 2: P1 (`cut.ts` no-key wording), P2 (error kept in `keySummary`), P3 ("Still missing" capped at 10).
- Known limit: a wrong key with the same counts (e.g. 2022 questions + 2023 key) fills answers with no warning.
- Known limits from the plan: two chapters' keys on one page get merged; a key PDF whose body says "Questions" is skipped (Q4).
- Minor: the key read error is a plain line now, no longer `role="alert"`.
- User check (above).
