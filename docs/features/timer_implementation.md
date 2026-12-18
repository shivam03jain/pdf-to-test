# Timer (#11)

> **VERIFY 2026-12-18: FAIL** (two one-line fixes). **VERIFY round 2: PASS.** User check passed. **Done 2026-12-18.**
> PLAN 2026-12-18. **Approved by the user 2026-12-18** with no edits; answers under "Decisions by the user".
> User requirement: the student enters the test time themself.

## Summary
The student sets the minutes on the Instructions page. A countdown sits top right during the test, and at zero the test submits by itself (no confirmation). The report shows the time taken.

```mermaid
flowchart LR
    I[Instructions<br/>minutes, default from<br/>chosen questions] -->|begin: startedAt, endsAt| T[Timer.svelte<br/>top right, HH:MM:SS<br/>= endsAt − Date.now]
    T -->|≤ 5 min| R[Clock turns red]
    T -->|0| S[submit with timeUp]
    SS[Submit summary: Yes] --> S
    S -->|endedAt, timeUp| REP[Report<br/>time taken, Time's up]
```

## Findings (NTA)

| Item | NTA | Source |
|---|---|---|
| Duration | 180 min for Paper 1 | [1] |
| Questions | 75 since 2025 (25 per subject; Section B choice removed), so **2.4 min per question** | [2], [3] |
| Position | Countdown top right; time remaining set by the server | [1] |
| At zero | "The examination will end by itself"; no submit needed. Saved answers are evaluated | [1] |
| Last-minutes warning | Not described in the bulletin; not found in a reliable source | none |

Sources:
1. [JEE (Main) 2024 Information Bulletin, NTA](https://dte.goa.gov.in/sites/default/files/jeemainbulletin.pdf), Appendix III (already used in #6)
2. [Shiksha: NTA discontinues the optional-question facility, total questions reduced](https://www.shiksha.com/news/engineering-jee-main-2025-nta-discontinues-optional-question-facility-total-number-of-questions-reduced-blogId-180119)
3. [Business Standard: JEE Main 2025 schedule, exam pattern revised](https://business-standard.com/education/news/jee-mains-2025-exam-date-paper-1-schedule-released-exam-pattern-revised-nc-125010200369_1.html)

## Scope

| Area | In | Out |
|---|---|---|
| UI | Minutes box and "No time limit" on Instructions; countdown in `.timer`; red under 5 min; time lines in the report | Pause, popups, sounds |
| UX | Default from the chosen questions; auto-submit at zero without confirmation | Changing the time during the test |
| Frontend logic | `startedAt`, `endsAt`, `endedAt`, `timeUp` in `testState`; pure helpers in `src/test/time.ts` with Vitest | Surviving a reload |
| Server | none | |
| Database | none, memory only | |

## Design

| Part | Design |
|---|---|
| Where | Instructions page, under the chapter / part list, above "I am ready to begin" |
| Input | **Minutes only**, one box (typing allowed: this isn't the exam keypad), whole numbers 1 to 999. Next to it: "= 3 h 0 min". Begin disabled outside the range |
| Default | `chosen questions × 2.4`, rounded to the nearest 5 min, at least 5. Follows the ticks until the student types a value; then it stays |
| Examples | 75 → 180; 50 → 120; 35 → 85 (84); 200 → 480; 406 (all of 2019) → 975 |
| No time limit | Checkbox (Q2). The clock then counts **up** and never submits |
| Clock | `Timer.svelte` in `.timer`: `HH:MM:SS` of `endsAt − Date.now()`, updated every second; red text in the last 5 min (Q3) |
| At zero | `submit(true)`: closes the submit summary if open, unsaved draft is dropped (NTA), `screen = 'submitted'`. Same function as Submit → Yes, which calls `submit(false)` |
| Accuracy | Time comes from the stored `endsAt` and `Date.now()`, never from counting ticks. A hidden tab may run the timer late (Chrome slows timers in hidden tabs, up to once a minute); the next tick submits, answers saved before zero |
| Reload | The test is already lost on reload (memory only; the leave-page warning asks first). The timer is lost with it. Not changed here |
| Report | Top of the report: "Time taken: 1 h 12 min of 3 h" (or "Time taken: 1 h 12 min" with no limit); plus "Time's up: the test was submitted automatically" if `timeUp` |

**State added to `testState`** (`src/test/test.svelte.ts`):

```ts
startedAt: 0, // Date.now() at "I am ready to begin"
endsAt: null as number | null, // startedAt + minutes; null = no time limit
endedAt: 0, // Date.now() at submit
timeUp: false, // true if the timer submitted
```
- `begin(chosen, minutes: number | null)` sets the first two; `submit(timeUp)` the last two.
- #8 (JSON) can save these too.

**Helpers** (`src/test/time.ts`, pure, Vitest):
- `defaultMinutes(count)`, `clock(ms)` → `"03:00:00"` (never negative), `duration(ms)` → `"1 h 12 min"` / `"45 min"`.

## Choices

| What | Chose | Pros | Cons |
|---|---|---|---|
| Default rate | 2.4 min per question (NTA 180 / 75) | Real exam pace | Long for big chapters (975 min for all of 2019) |
| Input | Minutes only, 1 to 999 | One box, simple check | 3 h has to be typed as 180 (the "= 3 h 0 min" note helps) |
| Clock source | Stored end time and `Date.now()` | No drift in a hidden tab | none |
| Submit path | One `submit(timeUp)` for both | Same rules as Submit; #7 unchanged | Small refactor of `SubmitSummary` |
| Tests | Vitest for helpers; browser with a fake clock (`Date.now` patched in the console) | No waiting 3 h | Timer component itself checked only in the browser |

## Steps

| # | What to do | Files | Done when | Status |
|---|---|---|---|---|
| 1 | **Helpers.** `defaultMinutes`, `clock`, `duration` with Vitest | `src/test/time.ts`, `src/test/time.test.ts` | `npm test` passes: 75 → 180, 50 → 120, 35 → 85, 406 → 975, 1 → 5; `clock(3 h)` = `03:00:00`, `clock(-5)` = `00:00:00`; `duration` 72 min = "1 h 12 min", 45 min = "45 min" | done, verified |
| 2 | **Enter the time.** Minutes box, "= h min" note, "No time limit", default following the ticks until typed; begin disabled outside 1 to 999. Replace "No time limit yet." in the intro. `begin(chosen, minutes)` sets `startedAt`, `endsAt` | `src/test/Instructions.svelte`, `src/test/test.svelte.ts` | Browser: 2024 all parts → 480; only 1–50 → 120; type 90, change ticks → stays 90; 0, 1000 or empty disables begin; after begin, `endsAt − startedAt` = 90 × 60,000; no limit → `endsAt` null. `npm run check` passes | done, verified |
| 3 | **Countdown and auto-submit.** `Timer.svelte` in `.timer`; red under 5 min; `submit(timeUp)` used by Submit → Yes and by the timer at zero | `src/test/Timer.svelte`, `src/test/TestScreen.svelte`, `src/test/SubmitSummary.svelte`, `src/test/test.svelte.ts` | Browser, fake clock (`Date.now` shifted in the console), 120 min: shows `02:00:00`; +1 h → `01:00:00`; +1 h 56 min → red; +2 h with the submit summary open and an unsaved choice → report opens without confirmation, the unsaved choice isn't scored, a saved one is. No limit: counts up, never submits. Submit → Yes still works | done, verified (round 2) |
| 4 | **Time in the report.** "Time taken" line and "Time's up" line | `src/report/Report.svelte` (or `ReportSummary.svelte`) | Browser: by hand → "Time taken: … of 2 h", no "Time's up"; at zero → both lines; no limit → "Time taken: …" only | done, verified |
| | **STOP. USER CHECK** | | The user sets 2 minutes on a few questions, saves one answer, waits: the clock turns red, then the report opens with "Time's up". Then a test without a limit | done (user, 2026-12-18) |

**Browser checks:** own dev server on 5174 (`--strictPort`), never 5173; one headless Chrome; network blocked except localhost; fake key; PDFs from `dummy_data/` loaded locally only; never open `session.txt`. `npm run check`, `npm test` and `npm run build` after every step.

## Decisions by the user (2026-12-18)

| # | Question | Answer |
|---|---|---|
| 1 | Default time per question | 2.4 min (NTA: 180 min for 75), rounded to 5 min |
| 2 | "No time limit" | Allowed, as a checkbox; the clock counts up, the report shows the time taken |
| 3 | Warning near the end | Red clock in the last 5 min only, no popup |

## How it works (as built)

| File | Role |
|---|---|
| `src/test/time.ts`, `time.test.ts` | `defaultMinutes`, `clock` (seconds rounded up, never negative), `duration` ("3 h", "1 h 12 min", "45 min"); 9 Vitest tests with `score.test.ts` |
| `src/test/test.svelte.ts` | `startedAt`, `endsAt` (null = no limit), `endedAt`, `timeUp`; `begin(chosen, minutes)`; `submit(timeUp)` |
| `src/test/Instructions.svelte` | Time section: minutes box (follows the ticks until typed), "= 3 h", "No time limit"; begin disabled unless 1 to 999 whole minutes |
| `src/test/Timer.svelte` | In `.timer`; a 1 s interval reads `Date.now()` against `endsAt`, red at 5 min or less, `submit(true)` at zero; counts up with no limit |
| `src/test/SubmitSummary.svelte` | Yes calls `submit(false)` |
| `src/report/Report.svelte` | "Time taken: X of Y" or "Time taken: X"; "Time's up" line |

Gotchas
- On time-up `endedAt = endsAt`, so a late tick in a hidden tab doesn't add time.
- The interval lives in `Timer.svelte`'s `$effect` and is cleared when the test screen closes; `submit` is safe to call twice (same `endedAt`).
- The clock rounds seconds up: it shows `00:00:00` only at zero (so "+1 h" on 2 h reads `00:59:59` a moment later).

## Verification (VERIFY 2026-12-18)
Own dev server on 5174 (stopped; 5173 untouched), one headless Chrome, hosts blocked except localhost, fake key, local 2024 PDF. Fake clock: `Date.now` shifted in the page.

| Check | Result |
|---|---|
| `npm test` | pass, 9 of 9 |
| `npm run check`, `npm run build` | pass (528 kB; chunk warning existed before #6); round 2 again pass, `npm test` 9 of 9 |
| Default: 2024 all parts → 480; 1–50 → 120 | pass |
| 0, 1000, empty, 1.5 → begin disabled; 120 → enabled; ticking more keeps the typed 120 | pass |
| `endsAt − startedAt` = 120 min; clock `02:00:00` | pass |
| +1 h → `00:59:59`; +1 h 56 min → `00:03:58`, red | pass |
| Zero with the submit summary open, Q1 saved, Q2 chosen but unsaved | pass: report opens, no confirmation, summary closed, Q1 `1`, Q2 `''`, `timeUp` true, `endedAt = endsAt` |
| Report lines | "Time taken: 2 h of 2 h" / "Time's up: the test was submitted automatically." |
| No interval left after the test; `endedAt` unchanged 1.5 s later (no second submit) | pass |
| No time limit: `endsAt` null, counts up; +5 h → `05:00:03`, still on the test; Submit → "Time taken: 5 h" only | pass |
| Outside requests | 4 attempts by the report's topic run (fake key), blocked by the host rules; nothing left the machine |
| Red `#ff8080` on header `#1f4e79` | round 1 fail (3.6 : 1); **round 2: `#ffb3b3`, about 5.1 : 1, pass** |
| Default above 415 questions | round 1 fail (416 → 1000 disabled begin); **round 2: capped at 999, test 450 → 999, pass** |
| Real use, hidden tab for minutes | not tested (user check) |

## What's left
- **User check:**
  1. Upload 2024, Start test, tick one part. The box shows 120 minutes; type 2, then begin.
  2. Save one answer, pick another without saving, and wait. The clock turns red at once (under 5 min) and the report opens at zero with "Time's up" and "Time taken: 2 min of 2 min". Only the saved answer counts.
  3. Start again with "No time limit": the clock counts up; Submit → Yes shows "Time taken" only.
