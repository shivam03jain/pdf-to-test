# PDF to Test

**Goal:** Turn any MCQ PDF into an online mock test, auto-check it, and report which topics to revise. ₹0 cost, 2 weeks.

## High-level diagram

```mermaid
flowchart LR
    U([Student]) -->|own Gemini key| K[Key setup]
    U -->|question PDF + answer key| P[PDF render<br/>pdf.js]
    K -->|key set, upload unlocked| P
    P -->|page images,<br/>text and picture positions| C[Cut out questions,<br/>read answer key<br/>no AI]
    C -->|unsure question pictures| AI[Gemini Decision 2<br/>type only, free tier]
    K -.-> AI
    AI -->|question type| T[Take test<br/>+ timer]
    C -->|pictures, answers| T
    T --> S[Score]
    S -->|question pictures| TOP[Gemini Flash-Lite<br/>topics]
    K -.-> TOP
    TOP --> REP[Report<br/>right/wrong + topics to revise]
    S --> REP
    REP --> D1[Download JSON]
    REP --> D2[Download PDF]
    D1 -.->|re-upload, no AI calls| T

    subgraph Browser [Static site on GitHub Pages. All runs in the browser]
        K
        P
        C
        T
        S
        REP
        D1
        D2
    end
```

## Features (kept)

| # | Feature | Need | Complexity | Effort | Cost | Status |
|---|---|---|---|---|---|---|
| 1 | Bring your own key, with setup guide | Security, ₹0 at any scale | M | 1d | ₹0 | done |
| 2 | Upload PDF and render pages | Input | L | 0.5d | ₹0 | done |
| 3 | Questions as pictures cut from the PDF, with answers; AI (Gemini Decision 2) adds the type where the key can't | Looks like the original, nothing misread | **H** | 3–4d | ₹0 (one request per unsure question, 0 to 168 per paper) | done (2026-12-18) |
| 3a | Crop diagrams | Part of the question picture now | – | – | – | dropped, covered by #3 |
| 4 | Answer key in a **separate** PDF (same PDF: done in #3) ([plan](docs/features/answer_key_pdf_implementation.md)) | Auto checking | L | 0.5d | ₹0 | done (2026-12-19) |
| 6 | Test-taking UI, close to NTA's CBT: picture, then buttons or an on-screen number keypad, with a "switch to number / options" link; palette, chapter tabs, Submit summary ([plan](docs/features/test_ui_implementation.md)) | Core product | L | 1–2d | ₹0 | done (2026-12-18) |
| 7 | Scoring and report; finds topics with Flash-Lite (moved from #3 on 2026-12-18) ([plan](docs/features/scoring_report_implementation.md)) | Main goal | L | 1d | ₹0 (2 to 5 requests per test) | done (2026-12-18) |
| 8 | Download data (JSON), with the pictures (about 12–26 MB per paper, not shrunk) ([plan](docs/features/json_download_implementation.md)) | Replaces history | L | 0.5d | ₹0 | done (2026-12-18) |
| 11 | Timer: student enters the minutes (default 2.4 min per question, or no limit); countdown top right, red in the last 5 min, submits at zero ([plan](docs/features/timer_implementation.md)) | Exam feel | L | 0.5d | ₹0 | done (2026-12-18) |
| 12 | Re-upload JSON to retake, or see the last report ([plan](docs/features/json_upload_implementation.md)) | Saves AI quota | L | 0.5d | ₹0 | done (2026-12-18) |
| 13 | Report as a generated PDF, with the question pictures ([plan](docs/features/pdf_report_implementation.md)) | Share and print | M | 1d | ₹0 | done (2026-12-19) |
| 14 | Polish the UI and other small fixes (user, 2026-12-18/19): automatic type run, no questions before the test, key required, Choose test screen, fixed-bottom test layout, PDF tables, warm look ([plan](docs/features/ui_polish_implementation.md)) | The UI looks basic | L | 1–2d | ₹0 | done (2026-12-19) |

**Publishing:** set up, not yet pushed. Live URL: https://shivam03jain.github.io/pdf-to-test/ (`.github/workflows/deploy.yml`)

**Estimate: 11–13 days, against a 14-day deadline. Little slack.**

## Dropped and alternatives

| Item | Decision | Why |
|---|---|---|
| #10 Manual answer-key entry | Dropped | Was to be covered by #9, now dropped too |
| #5 Merge similar topic names | Dropped 2026-12-18 (user) | Not needed; #7 already passes found names into each request |
| #9 Review and edit type, answer, topic | Dropped 2026-12-18 (user) | Not needed; #6 has the "switch to number / options" link |
| Shared key (in page or behind a proxy) | Not chosen, BYOK instead | An embedded key is exposed; a proxy shares one ~500/day quota among all users |
| Full-page image instead of cropping | Not used | Questions are cut out one by one (#3) |
| #3a Crop diagrams with AI boxes | Dropped 2026-12-18 | 6 of 24 boxes were unusable; question pictures include the diagrams |
| Questions retyped by the AI, formulas with KaTeX | Dropped 2026-12-18 | 3 of 21 texts were wrong |
| PDFs that can't be cut (scans, typed papers) | Message "Can't cut this PDF yet" | Simplest for now; other layouts may come later |
| Browser print for #13 | Rejected | User wants a generated PDF |
| Groq / OpenRouter / Mistral | Not used | Lower free limits; Mistral has no free tier |

## Assumptions and risks

- ⚠️ **Deadline:** the estimate is 11–13 days. If it slips, cut #13 first, then #11.
- ⚠️ **Cutting** was tuned on five PDFs from one publisher (1,206 of 1,206 right there). Other papers are untested.
- ⚠️ **AI accuracy on question type** (options or number) is unmeasured; a user test of Decision 2 comes before building Part B of #3. The key settles about two thirds; #6 and #9 let the student correct the rest.
- ⚠️ **Free-tier limits** (~15 RPM / ~500 RPD, unofficial) may change. Keep the AI call behind one module so the provider can be swapped.
- Google may use free-tier data for training. Tell users in the app.
- Key is remembered on the device by default, in plain text; users can untick it. Other sites on the same `<user>.github.io` address can read it.
- New Gemini keys can't be restricted to a website. The guide advises no billing on the key's project, and deleting a leaked key.
- ⚠️ **Google's terms:** 18+ only, including apps likely to be accessed by under-18s, and "not for consumer use". Settle this before any public launch.
- No backend and no accounts. The user keeps their data through downloads.
