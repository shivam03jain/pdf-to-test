# Decisions

Technical decisions and why. For scope decisions (kept or dropped features), see PLAN.md.
Newest at the bottom. If a decision is reversed, add a new row; don't delete the old one.

| Date | What | Chose | Why | Rejected |
|---|---|---|---|---|
| 2026-12-16 | Hosting | GitHub Pages (static) | Free, no backend needed | Vercel/Netlify (limits, overage risk) |
| 2026-12-16 | AI provider | Gemini Flash-Lite | Only free vision option with usable limits (~500/day, unofficial) | Groq, OpenRouter (lower limits), Mistral (no free tier) |
| 2026-12-16 | API key | User brings own key | No exposed key, each user gets their own quota | Embedded key (exposed), Cloudflare proxy (shared quota) |
| 2026-12-16 | AI calls | One call per page returns everything | Saves free-tier quota | Separate calls per task |
| 2026-12-16 | PDF processing | pdf.js in the browser | Free, no server | Server-side parsing |
| 2026-12-17 | Framework | Svelte + Vite (no SvelteKit) | Small, readable code; no routing or server needed | Vanilla JS (manual state), React (more boilerplate), Next.js (server features unused) |
| 2026-12-17 | Language | TypeScript | Catches mismatches in the question JSON shared by all modules | JavaScript |
| 2026-12-17 | Styling | Plain CSS | No extra dependency | Tailwind |
| 2026-12-17 | Gemini calls | Plain `fetch` | No SDK; easy provider swap | @google/genai |
| 2026-12-17 | PDF report | jsPDF | Simple for text, tables and images | pdf-lib (lower-level) |
| 2026-12-17 | Tests | Vitest, scoring logic only | Same tooling as Vite | No tests |
| 2026-12-17 | Deploy | GitHub Actions to Pages | Free, automatic on push | Manual upload |
| 2026-12-17 | Remember the key | On by default in `localStorage`, can be unticked | Key survives a reload. Cost: plain text, readable by other sites on the same `<user>.github.io` address | Off by default (paste the key every visit) |
| 2026-12-17 | Key protection | Advise no billing on the key's project, and deleting a leaked key | New AI Studio keys can be restricted only by IP address | Restricting the key to the site's URL (not possible for new keys) |
| 2026-12-17 | Audience | Free, personal-use tool intended for India; under-18s are told to use it with a parent | User's choice. Doesn't settle Google's 18+ and "not for consumer use" terms; revisit before any public launch | Switching provider |
| 2026-12-17 | AI provider, reviewed again | Stay with Gemini | OpenCode's [free chat models](https://opencode.ai/docs/zen/) only work inside OpenCode; its docs don't cover browser calls, or image input on free models | OpenCode Zen |
| 2026-12-17 | Page images | JPEG, 1600 px wide | Small text, subscripts and diagrams were readable on sample JEE papers | Smaller images (faster, riskier) |
| 2026-12-17 | Page limit (**warning replaced 2026-12-18**) | None; warn above 50 pages | Doesn't block long papers. Cost: one free AI request per page | Hard limit |
| 2026-12-17 | Password-protected PDFs | Message only | Simple | Asking for the password |
| 2026-12-17 | pdf.js decoder and font files | `postinstall` copies them to the git-ignored `public/pdfjs/` | No plugin; always matches the installed version. Without the decoders, some scans are blank | Vite copy plugin, committing the files |
| 2026-12-17 | pdf.js render intent | `'print'` | The default stops rendering while the tab is hidden | Default `'display'` |
| 2026-12-17 | AI calls (replaces "one call per page") (**replaced 2026-12-18**) | Several pages per call, overlapping by one page | Questions split across pages are seen whole; fewer free requests | One call per page, joining halves in code (fragile) |
| 2026-12-17 | Question types | Multiple choice and number-answer | JEE papers have many questions without options | Skip number-answer questions (incomplete tests) |
| 2026-12-17 | AI model (**replaced 2026-12-18**) | Dropdown: Gemini 3.5 Flash-Lite (default) or Gemini 4 Hydrogen, no automatic switching; both compared on real pages before building further | Both are free and read images. Users report about 500 and 20 free requests a day, not confirmed by Google | Gemini 4 Carbon and Neon (paid only), Gemma 4 (not listed for structured output), automatic switching (hides which model read what) |
| 2026-12-17 | Showing formulas (**replaced 2026-12-18**) | LaTeX from the AI, shown with KaTeX (added in step 5 of #3) | Exact fractions, roots and vectors. Cost: one dependency, roughly 80 KB compressed plus fonts | Unicode text (nested fractions are hard to read) |
| 2026-12-18 | Showing questions (replaces "Showing formulas") | Pictures cut from the PDF, answered with real buttons or a number box | AI retyping got 3 of 21 texts and 6 of 24 diagram boxes wrong. Cost: text can't be edited, bigger downloads | AI text with KaTeX, cropping with AI boxes |
| 2026-12-18 | Cutting method | Question numbers + embedded picture positions from pdf.js, all rules in `src/extract/cut.ts` | 1,206 of 1,206 in the five sample PDFs. The rules were tuned on those, all from one publisher | Numbers only (94%) |
| 2026-12-18 | PDFs that don't fit | Message "Can't cut this PDF yet" | Simple and honest; other layouts may come later | A second cutting method now, AI boxes, drawing boxes by hand |
| 2026-12-18 | Answer key in the same PDF | Read by code | Exact, no quota; also gives the button labels and about two thirds of the types | Reading it with AI |
| 2026-12-18 | AI calls (replaces "several pages per call") (**replaced 2026-12-18**) | Question pictures, about 40 per call, returning only type and topic | Split questions arrive whole; no overlap or duplicates; about 5 calls per 200 questions. Accuracy on type is unmeasured | Whole pages, topic from chapter headings |
| 2026-12-18 | AI model (replaces the dropdown) (**replaced 2026-12-18**) | Gemini 3.5 Flash-Lite only | Worked in the user's test; Hydrogen only returned "high demand" errors | Hydrogen |
| 2026-12-18 | Page limit warning | Removed in step A3 of #3, still no limit | Requests now depend on the number of questions, and the button shows how many | Keeping the 50-page warning |
| 2026-12-18 | Numbering restarts without a key in between | New chapter also when a number is 1 (step A4 of #3) | Keeps ids unique for B1; earlier sections get no answer instead of a wrong one. Same output on the five samples | Fix in B1; one key for several sections (#4) |
| 2026-12-18 | Topics (replaces topic in "AI calls") | Found in #7 when the report is made, by Flash-Lite | Only the report needs them; #3 stays about the test | In #3, together with the type |
| 2026-12-18 | Type model (replaces "Flash-Lite only" for #3) | Gemini Decision 2, one picture per request, unsure questions only; **user test on 2024 before building on it** | Made for classifying, gives a probability; free 10,000 requests a day. Free-tier data improves Google's products | Flash-Lite (fallback if Decision 2 sorts badly, built in B2 or later); Decision 1 if Decision 2 is unavailable for the key; no AI |
| 2026-12-18 | Pacing Decision 2 | Per minute, as many as fit 150 requests and 45,000 tokens, 10 at a time; on 429 resend only the failed ones. Two constants in `src/ai.ts` | Short wait without hitting limits; tokens per picture will likely set the speed | One request at a time with a fixed gap |
| 2026-12-18 | Unsure AI types | Flag answers under 90% as "Type guessed by the AI, please check"; level tuned by the 2024 test | Student checks only the doubtful ones | No flag; flag all AI types |
| 2026-12-18 | Picture detail for Decision 2 | Test low vs medium, then keep only the winner and remove the choice | Fewer tokens if low is accurate enough; no setting left for the student | Keep a setting |
| 2026-12-18 | Decision 2 test result | Keep Decision 2 for type, `low` picture detail, 90% "please check" level | 2024: 48 of 48 test questions right, all 26 number questions found; 129 in 1 min 4 s, 437 tokens per picture. None under 90%, so the level is uncalibrated | Medium detail (not needed), Flash-Lite fallback (not needed) |
| 2026-12-18 | Decision 2 confirmed (user check 2) | Keep Decision 2, `low`, 90% level | 2025: 168 of 168 right in 1 min 11 s; 297 of 297 over both runs; none under 90%, so the level stays uncalibrated | Flash-Lite fallback (not needed) |
| 2026-12-18 | Test screen style (#6) | Close to NTA's JEE Main CBT: palette with NTA's 5 statuses, Save & Next / Mark for Review & Next / Clear Response, Submit summary | Student practises the real exam habits | Simple one-page quiz |
| 2026-12-18 | Saving answers (#6) | Only Save & Next and Mark for Review & Next save; palette jumps, Back and Next don't | Same as NTA; unsaved answers aren't scored | Save on every click |
| 2026-12-18 | Sections (#6) | Tabs per chapter, one question visible at a time | Fits chapter-wise papers (2019: 24 chapters) | One flat palette |
| 2026-12-18 | Number answers (#6) | On-screen keypad only; the real keyboard doesn't type into the box | Same as NTA. Cost: slower than typing | Keypad plus typing (recommended), plain box |
| 2026-12-18 | Instructions page (#6) | Short page with 5 rules and the legend before the test | Explains the save rule once | No page |
| 2026-12-18 | Timer | Stays a separate feature (#11); #6 leaves an empty top-right space | Smaller steps | Folding it into #6 |
| 2026-12-18 | Labels after "switch to options" (#6) | Labels of the paper's first options question, else 1-4 | Simple; right on all 5 samples | Same chapter first (safer for papers mixing a-d and A-D keys) |
| 2026-12-18 | Chapter names (#6) | Read from each chapter's page header, text before the dash; used only if every chapter gets a distinct name, else "Chapter n" | No AI, a few lines; right on 2019's 24 chapters. Tuned on one publisher | Keep "Chapter n"; reading the index table |
| 2026-12-18 | Choosing what to test (#6) | Checkboxes on Instructions: chapters, or parts of 50 ("Questions 1–50"…) for one-chapter papers; tabs and summary follow the choice | A 200- or 406-question test is too long; parts were the user's choice | Hiding the choice for one-chapter papers (recommended), free question ranges |
| 2026-12-18 | Labels after "switch to options" (replaces the earlier row) | Same chapter first, then the paper, then 1-4; #7 compares letters ignoring case | Matches the key's case and style | Paper's first options question only |
| 2026-12-18 | Score display (#7) | Count and JEE marks: +4 right, −1 wrong, 0 unattempted, for options and number answers, current NTA rule for every paper | Matches the [2026 bulletin](https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2025/11/202511021649722475.pdf) (2.4.2); count stays easy to read | Count only; per-year rules (no −1 on numbers before 2024) |
| 2026-12-18 | Topic questions (#7) | All test questions with a picture, 40 per Flash-Lite request, one request at a time, names found so far passed on | At most 1–2 more requests than wrong-only; every question gets a topic for #8, #9, #13 | Wrong and unattempted only |
| 2026-12-18 | Topic run start (#7) | Automatic when the report opens; Try again on failure | No extra click; 2 to 5 requests per test | A "Find topics" button |
| 2026-12-18 | Picture detail for topics (#7) | `MEDIA_RESOLUTION_LOW` (280 tokens per picture), confirmed by a user check | 4× fewer tokens than default; low worked for Decision 2 | Default (1,120 tokens) |
| 2026-12-18 | Features #5 (merge topic names) and #9 (review and edit) | Dropped (user) | Less to build; #7 keeps topic names consistent, #6 can switch the type | Building them |
| 2026-12-18 | Test time (#11) | Student enters minutes (1 to 999) on Instructions; default chosen questions × 2.4 min (NTA 180 min / 75), rounded to 5 | Real exam pace, still adjustable | Fixed time, 2 or 1 min per question |
| 2026-12-18 | No time limit (#11) | Allowed by a checkbox; the clock counts up, never submits | Practice without pressure; time taken still reported | Time always required |
| 2026-12-18 | End warning (#11) | Red clock in the last 5 min, no popup | NTA's behaviour isn't documented; least intrusive | One-time popup at 5 min |
| 2026-12-18 | Clock source (#11) | Stored end time vs `Date.now()`, auto-submit through the same `submit` as Submit → Yes | No drift in hidden tabs; one submit path | Counting ticks |
| 2026-12-18 | JSON file (#8) | One format, `app` + `version: 1`; all paper questions; attempt included (null before a test) | One parser for #12; retake other chapters; attempt not lost | Two files; only the test's questions; paper only |
| 2026-12-18 | Pictures in the JSON (#8) | Base64 JPEG data URLs as cut, no shrinking | No quality loss, no extra code. Cost: about 11 to 27 MB per file | 1200 px at JPEG 0.8 (about half the size) |
| 2026-12-18 | Download button (#8) | Before the test and on the report, same component | Saves the type run even without a test; report file keeps topics, so #12 needs no AI | One place only |
| 2026-12-18 | Key in the JSON (#8) | Field-by-field build, and `toJson` throws if the text contains the key | Key can't leak even through a note | No check |
| 2026-12-18 | Opening a saved JSON (#12) | Separate "Open saved test (.json)" input, shown without a key | Works with no key; PDF path untouched | One input for .pdf and .json |
| 2026-12-18 | Topics for an opened JSON (#12) | "Find topics for N questions (k AI requests)" button, never automatic; one-line note without a key | No AI call without the user knowing (CLAUDE.md) | Automatic run as for PDFs; no topics |
| 2026-12-18 | Saved attempt (#12) | "See last report" restores the attempt and opens the report | About 10 lines; the saved attempt gets used | Retake only |
| 2026-12-18 | When a separate key PDF is allowed (#4) | After cutting, before the type run, only if answers are missing; for PDFs, not opened JSONs | No AI types to merge; never shown when the paper has its key | Also after the type run (merging code) |
| 2026-12-18 | Paper key vs key PDF (#4) | Paper's own key wins; key PDF fills gaps only | No conflict handling | Key PDF replaces all |
| 2026-12-18 | Matching a key PDF (#4) | Same `isKeyPage` / `readKey` rules; a key page starting at 1 starts a new section, section k = chapter k | One tuned rule; matched all 3 split samples | Relaxed key-page rule for key PDFs (Q4, later if needed) |
| 2026-12-18 | No answer key at all (#4) | One line instead of listing every question | Readable; test still runs, report shows "Not scored" | Long "No answer found" list |
| 2026-12-19 | jsPDF version and loading (#13) | jsPDF 4.2.1 (MIT), loaded by `import('jspdf')` on click; JPEG bytes embedded as cut | Main bundle unchanged (130 kB gzip chunk on click); no quality loss, PDF ≈ picture bytes (200 q ≈ 8 to 11 MB) | Static import (bigger main bundle), re-encoding pictures |
| 2026-12-19 | Questions in the PDF report (#13) | Follow the report's "Only wrong and unattempted" checkbox, default all | No new UI; full record or a revision sheet | Always all; always missed only |
| 2026-12-19 | Page 1 of the PDF report (#13) | Total plus per-chapter / per-part lines as plain text | Same rows as on screen (`tally`); no table plugin | Total only; `jspdf-autotable` |
| 2026-12-19 | Non-ASCII text in the PDF (#13) | `ascii()`: look-alikes (dashes, quotes, `·`, `×`), else `?`; no embedded font | Built-in Helvetica is Latin-1 only; no extra 300 to 500 kB font | Embedding a Unicode TTF |
| 2026-12-19 | jsPDF version pin (#13) | Exact `4.2.1` in `package.json` | No silent upgrade of a library that writes files; updates done on purpose | `^4.2.1` |
| 2026-12-19 | Image alias in the PDF (#13) | Own alias per picture (`q<i>`) | jsPDF's default alias hashes half the bytes into 32 bits; similar pictures could merge | Default alias |
| 2026-12-19 | Type run start (#14) | Automatic after cutting and the key popup, #3 pacing kept; no button | User's requirement; one less click | "Find question types" button |
| 2026-12-19 | Showing the paper before the test (#14) | Nothing: a "Preparing your test" animation, then Choose test | Student can't see questions or answers early | Question list on the upload screen |
| 2026-12-19 | Download JSON before the test (#14, replaces #8's "both places") | Report only | User's requirement | Button before the test too |
| 2026-12-19 | Unsure AI types and cut warnings (#14) | One-line "AI guessed this type" hint in the test, under 90% only; cut warnings dropped | Questions are hidden before the test; the hint sits by the switch link | Listing them on the report |
| 2026-12-19 | Type run fails or daily limit (#14) | Start anyway; key types, else options; Choose test says how many and why | AI failure must not stop the test (CLAUDE.md) | Blocking the test |
| 2026-12-19 | Missing answer key (#14, replaces #4's "test still runs") | Popup asks for the key PDF; no way past it except "Choose another PDF"; partial key: "Continue (N questions won't be scored)" | User's requirement | "Practice without scoring" link |
| 2026-12-19 | Choosing chapters and time (#14) | Own screen (Choose test) before Instructions; choice kept in `testState` | User's requirement; Back keeps the ticks | One Instructions page |
| 2026-12-19 | Look (#14) | "Warm paper": cream `#FBF7F2`, terracotta `#B4532A`, system fonts, CSS variables in `src/app.css`, AA contrast | Warm, readable, no outside request | "Saffron and espresso" with Nunito (outside request or extra file) |
| 2026-12-19 | Tables in the PDF report (#14, replaces #13's plain text) | Own grid drawn with jsPDF `rect` and `text` | Clear tables, no new dependency | `jspdf-autotable`, jsPDF `table()` |
| 2026-12-19 | Missing answers in the key popup (#14, E3) | Missing = no answer and no note; a note means the entry exists (not scored, no popup). Summary counts filled answers and notes separately | User found "3 of 406 have no answer yet" next to "found 406 of 406" confusing | Counting notes as found answers; counting notes as missing |
| 2026-12-19 | Chapter name split (#14, E4, replaces part of #6's rule) | Text before the first spaced hyphen (" - "), en or em dash | "X-Rays – …" stays "X-Rays"; same names on the 5 samples. Cost: a header using an unspaced hyphen as separator ("Kinematics-JEE Main") now gives "Chapter n" | Any hyphen (cut "X-Rays" to "X") |
| 2026-12-19 | Upload-screen warnings and AI debug lines (#14, E5) | Removed: `findWarnings`, `extractState.warnings`, `aiState.summary/tokens`, topic request/token line | Nothing shows them after the new flow; not part of the JSON format | Keeping them for a debug panel |
| 2026-12-19 | Publishing setup | GitHub Actions workflow (test, check, build, then `deploy-pages`); Vite `base: '/pdf-to-test/'` | Project site lives at `shivam03jain.github.io/pdf-to-test/`; official Pages actions, no extra dependency. Cost: dev URL also moves to `/pdf-to-test/` | `gh-pages` branch push, base set only for builds |
| 2026-12-19 | Explaining the save buttons (after #14) | Visible hint line under each button, plus a "Save your work" card on the report; labels "Save test file" and "Open saved test" (no ".json") | Works on phones; tells non-developers the test file is the only way to keep a paper | `title` tooltips (not on phones), a help popup |
