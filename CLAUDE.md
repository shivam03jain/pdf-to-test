# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Status
`PLAN.md` holds the scope, architecture diagram, feature list with status, and decisions. Read it first and keep feature statuses in it up to date.

## Stack
Svelte + Vite (no SvelteKit), TypeScript, plain CSS, pdf.js, Gemini via plain `fetch`, jsPDF, Vitest (scoring logic only), GitHub Actions to Pages.

## Architecture constraints (decided in PLAN.md)
- Static site on GitHub Pages. No backend, no accounts, no database.
- Everything runs in the browser: pdf.js renders the pages, and code cuts each question out as a picture and reads the answer key from the PDF's text. This part needs no AI or key.
- Show questions as their original pictures. Never retype them with AI: tests showed formula mistakes.
- All cutting rules live in `src/extract/cut.ts`. PDFs that don't fit get a "Can't cut this PDF yet" message.
- Bring your own key: the user's Gemini key is remembered on the device by default; users can untick it. Never embed a key.
- Keep all AI calls behind one module, so the provider can be swapped when free-tier limits change.
- Question type (options or number), only where the answer key can't settle it: Gemini Decision 2, being tested first (#3 Part B). Where the key settles the type, the key wins.
- Topics come from Gemini Flash-Lite when the report is made (#7), not while reading the PDF.
- If the AI fails, pictures and answers must still work.
- Questions are either multiple choice (buttons below the picture, labelled like the paper) or number-answer (a number box).
- User data persists only through downloads (JSON and a generated PDF report). Re-uploading the JSON must not trigger AI calls.

## Docs (read only when relevant; don't @import)
- PLAN.md: scope, high-level diagram, feature status
- docs/architecture.md: module map, what code lives where, shared data shape
- docs/decisions.md: technical decisions and why
- docs/features/<feature_name>_implementation.md: one feature's scope, choices, steps, how it works, what's left

## Building a feature
The main session coordinates and doesn't write feature code itself:
1. `feature-planner` in PLAN mode writes the implementation file.
2. Ask the user its open questions, and have the planner record the answers. If there are none, continue.
3. `feature-implementer` follows the file.
4. Send the same planner back in VERIFY mode (SendMessage, so it keeps its context). On FAIL, send the problems to the implementer and verify again, at most 2 rounds; then ask the user.
5. Give the user the short summary. Read the implementation file only when details are needed.

## Keeping docs current
After finishing a component, update in the same step:
- its status in PLAN.md
- its path and status in docs/architecture.md
- docs/decisions.md if a technical choice was made
- docs/features/<feature_name>_implementation.md

## Commands
Node comes from nvm. If `npm` isn't found, run `. ~/.nvm/nvm.sh` first.
- `npm run dev`: local dev server
- `npm run check`: type-check Svelte and TypeScript
- `npm run build`: production build into `dist/`
- `npm test`: Vitest tests (scoring logic, `src/report/score.test.ts`)
- Publishing: a push to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml` (base path `/pdf-to-test/`, so `npm run dev` serves at `/pdf-to-test/` too)
