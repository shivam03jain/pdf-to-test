<script lang="ts">
  import { keyState } from '../key/key.svelte'
  import { renderPages } from '../pdf/pdf.svelte'
  import { home, testState } from '../test/test.svelte'
  import { addKeyFile, clearQuestions, extractQuestions, extractState, findTypes } from './extract.svelte'

  // Renders and cuts the PDF, asks for the answer key if answers are missing, runs the type check, then Choose test.
  // Shows only an animation: no pages, questions or answers before the test.
  let { file }: { file: File } = $props()
  let message = $state('') // read error or "Can't cut this PDF yet"
  let askKey = $state(false)
  let readingKey = $state(false)
  let keyError = $state('')

  // missing: same rule as the popup (no answer and no note). unscored: no answer, notes included.
  const missing = $derived(extractState.questions.filter(({ answer, note }) => !answer && !note).length)
  const unscored = $derived(extractState.questions.filter(({ answer }) => !answer).length)
  const scored = $derived(extractState.questions.length - unscored)

  async function prepare() {
    clearQuestions()
    extractState.name = file.name.replace(/\.pdf$/i, '')
    try {
      await renderPages(file)
      await extractQuestions()
    } catch (error) {
      message = (error as Error).message
      return
    }
    if (extractState.message) message = extractState.message
    // Same rule as #4: the key settles types before the AI, so the popup comes first.
    else if (extractState.questions.some(({ answer, note }) => !answer && !note)) askKey = true
    else await findAndGo()
  }

  // Q2: if the type run fails, the test starts anyway; Choose test says how many types weren't checked.
  async function findAndGo() {
    askKey = false
    await findTypes(keyState.value)
    testState.screen = 'setup'
  }

  async function chooseKey(event: Event & { currentTarget: HTMLInputElement }) {
    const keyFile = event.currentTarget.files?.[0]
    if (!keyFile) return
    extractState.keySummary = []
    keyError = ''
    readingKey = true
    try {
      await addKeyFile(keyFile)
    } catch (error) {
      keyError = (error as Error).message
    }
    readingKey = false
  }

  prepare()
</script>

<main>
  {#if message}
    <div class="card">
      <p role="alert">{message}</p>
      <button class="primary" onclick={home}>Choose another PDF</button>
    </div>
  {:else}
    <div class="sheet" aria-hidden="true"></div>
    <p class="title">Preparing your test</p>
    <p class="muted">Reading the paper and its answers. This can take a minute.</p>
  {/if}
</main>

{#if askKey}
  <div class="overlay">
    <div class="box" role="dialog" aria-labelledby="key-title">
      <h2 id="key-title">Answer key needed</h2>
      {#if missing > 0}
        <p>{missing} questions have no answer key yet. Choose the answer key PDF for this paper.</p>
      {:else}
        <p>Answer key complete.</p>
      {/if}
      <label class="file">
        Answer key PDF
        <input type="file" accept=".pdf" onchange={chooseKey} disabled={readingKey} />
      </label>
      {#if readingKey}
        <p class="muted">Reading the answer key...</p>
      {/if}
      <p role="alert">{keyError}</p>
      {#if extractState.keySummary.length > 0}
        <div class="summary">
          {#each extractState.keySummary as line}
            <p>{line}</p>
          {/each}
        </div>
      {/if}
      <div class="buttons">
        <button onclick={home}>Choose another PDF</button>
        <button class="primary" onclick={findAndGo} disabled={scored === 0 || readingKey}>
          Continue{unscored > 0 && scored > 0 ? ` (${unscored} questions won't be scored)` : ''}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  main {
    text-align: center;
    padding-top: 18vh;
  }
  .title {
    font-size: 1.4rem;
    font-weight: 600;
    margin-bottom: var(--space-1);
  }
  /* A page with lines that shimmer: no counts, just "working". */
  .sheet {
    width: 8rem;
    height: 10rem;
    margin: 0 auto var(--space-5);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    background:
      linear-gradient(100deg, transparent 30%, var(--shimmer) 50%, transparent 70%) -8rem 0 / 8rem 100% no-repeat,
      repeating-linear-gradient(transparent 0 1rem, var(--soft) 1rem 1.4rem) 1rem 1rem / 6rem 8rem no-repeat,
      var(--surface);
    animation: shimmer 1.5s linear infinite;
  }
  @keyframes shimmer {
    to {
      background-position: 8rem 0, 1rem 1rem, 0 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .sheet {
      animation: none;
    }
  }
  .card {
    max-width: 32rem;
    margin: 0 auto;
  }
  .box {
    text-align: left;
  }
  .summary {
    margin-top: var(--space-3);
    padding: var(--space-3);
    background: var(--soft);
    border-radius: var(--radius-s);
  }
  .summary p:last-child {
    margin: 0;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-top: var(--space-5);
  }
</style>
