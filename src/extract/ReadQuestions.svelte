<script lang="ts">
  import { keyState } from '../key/key.svelte'
  import type { Question } from './question'
  import StartTest from '../test/StartTest.svelte'
  import DownloadJson from '../export/DownloadJson.svelte'
  import { openState } from '../export/open.svelte'
  import { showReport } from '../test/test.svelte'
  import { addKeyFile, aiState, chapterName, extractState, findTypes, THRESHOLD } from './extract.svelte'

  const manyChapters = $derived(extractState.questions.some((question) => question.chapter > 1))
  // Questions the AI still has to answer.
  const notDone = $derived(
    extractState.questions.filter(
      (question) => !question.typeIsSure && question.picture && question.typeProbability === null,
    ).length,
  )
  const names = (questions: Question[]) =>
    manyChapters
      ? questions.map(({ chapter, number }) => `${chapterName(chapter)}, question ${number}`).join('; ')
      : questions.map(({ number }) => number).join(', ')
  const guessed = $derived(
    names(extractState.questions.filter((question) => question.typeProbability !== null && question.typeProbability < THRESHOLD)),
  )
  // A separate answer key PDF (#4): only for a PDF with missing answers, before the type run.
  const canAddKey = $derived(
    !openState.fromFile && !aiState.started && extractState.questions.some(({ answer, note }) => !answer && !note),
  )
  let readingKey = $state(false)

  async function chooseKey(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    extractState.keySummary = []
    readingKey = true
    try {
      await addKeyFile(file)
    } catch (error) {
      extractState.keySummary = [(error as Error).message]
    }
    readingKey = false
  }
  const skipped = $derived(names(extractState.questions.filter((question) => aiState.skipped.includes(question.id))))
</script>

<p role="alert">{extractState.message}</p>

{#if extractState.questions.length < extractState.total}
  <p>Cutting question {extractState.questions.length + 1} of {extractState.total}</p>
{:else if extractState.total > 0}
  <p>Found {extractState.total} questions.</p>
  {#each extractState.warnings as warning}
    <p>{warning}</p>
  {/each}
  {#if canAddKey}
    <label>
      Answer key PDF (optional)
      <input type="file" accept=".pdf" onchange={chooseKey} disabled={readingKey} />
    </label>
  {/if}
  {#if readingKey}
    <p>Reading the answer key...</p>
  {/if}
  {#each extractState.keySummary as line}
    <p>{line}</p>
  {/each}
  {#if notDone > 0 && !aiState.started && !readingKey && keyState.value}
    <button onclick={() => findTypes(keyState.value)}>Find question types ({notDone} AI requests)</button>
  {/if}
  <p>{aiState.progress}</p>
  <p role="alert">{aiState.message}</p>
  {#if notDone > 0 && aiState.message && !aiState.running && keyState.value}
    <button onclick={() => findTypes(keyState.value)}>Try again for {notDone} questions ({notDone} AI requests)</button>
  {/if}
  {#if guessed}
    <p>Type guessed by the AI, please check: {guessed}</p>
  {/if}
  {#if skipped}
    <p>AI couldn't check: {skipped}</p>
  {/if}
  {#each aiState.summary as line}
    <p>{line}</p>
  {/each}
  {#if !aiState.running}
    <StartTest />
    <DownloadJson attempt={null} />
    {#if openState.attempt}
      <button onclick={() => showReport(openState.attempt!)}>See last report</button>
    {/if}
  {/if}
{/if}

{#each extractState.questions as question}
  <h2>{manyChapters ? `${chapterName(question.chapter)}, question` : 'Question'} {question.number}</h2>
  {#if question.picture}
    <img src={question.picture.url} alt="Question {question.number}" />
  {/if}
  <p>{question.answer ? `Answer: ${question.answer}` : "No answer, won't be scored"}</p>
  {#if question.note}
    <p>Note in the answer key: {question.note}</p>
  {/if}
  <p>
    {question.type === 'options' ? `Options: ${question.labels.join(', ')}` : 'Number answer'}{question.typeIsSure
      ? ''
      : question.typeProbability === null
        ? ' (not sure yet)'
        : ` (AI, ${Math.round(question.typeProbability * 100)}%${question.id in aiState.tokens ? `, ${aiState.tokens[question.id]} tokens` : ''})`}
  </p>
{/each}
