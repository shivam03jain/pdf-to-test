# PDF to Test

Turn an exam PDF into an online mock test, like the JEE Main computer-based test. It checks your answers and lists the topics to revise.

**Try it:** https://shivam03jain.github.io/pdf-to-test/

```mermaid
flowchart LR
  A[Upload exam PDF] --> B[Test is prepared]
  B --> C[Pick chapters and time]
  C --> D[Take the test]
  D --> E[Report: score and topics to revise]
  E --> F[Save test file / PDF report]
  F -. open later .-> C
```

## What it does
- **Questions stay as in the PDF:** each one is cut out as a picture, so formulas and diagrams look exactly as printed.
- **Answers come from the paper's own key:** they're read from the PDF, or from a separate answer-key PDF.
- **A test like the real one:** a question palette, Mark for Review, a number keypad and a countdown that submits by itself.
- **The report:** marks (+4 / −1), right and wrong per chapter, and the topics to revise.
- **Keep your work:**
  - The **test file** lets you retake the paper or see the report again later, with no PDF and no AI.
  - The **PDF report** is for printing or sharing.

## How to use it
1. Get a free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey) and paste it in. It stays on your device.
2. Choose an exam PDF. If its answer key is missing, you're asked for the key PDF.
3. Pick chapters and a time limit, read the instructions and start.
4. Submit, or let the clock run out, to see your report.
5. Save the test file to come back later: on the home page, click **Open saved test**.

## Privacy and cost
- There's no server, no account and no database. Everything runs in your browser.
- Only question pictures go to Google, with your own key, to tell question types apart and to find topics.
- It's free: Gemini's free tier is enough for normal use.
- Google's terms for the free Gemini API apply (for example, the age limit).

## Limits
- Cutting was tuned on JEE Main papers from one publisher. Other layouts may show "Can't cut this PDF yet".
- Scanned PDFs without a text layer aren't supported.

## Run it locally
You need Git and Node.js (tested with Node 26).

```bash
git clone https://github.com/shivam03jain/pdf-to-test.git
cd pdf-to-test
npm install        # also copies pdf.js files into public/pdfjs
npm run dev        # open http://localhost:5173/pdf-to-test/
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the local dev server |
| `npm test` | Run the tests (Vitest) |
| `npm run check` | Type-check Svelte and TypeScript |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the build locally |

A push to `main` publishes the site to GitHub Pages through `.github/workflows/deploy.yml`.

## Built with
Svelte 5, Vite, TypeScript, pdf.js, the Gemini API (called with plain `fetch`) and jsPDF.
