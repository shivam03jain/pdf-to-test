<script lang="ts">
  import { chapterName, extractState } from '../extract/extract.svelte'
  import type { Question } from '../extract/question'
  import { testState } from '../test/test.svelte'
  import type { Result } from './score'

  let { question, result }: { question: Question; result: Result } = $props()

  const manyChapters = $derived(extractState.questions.some(({ chapter }) => chapter > 1))
  const labels: Record<Result, string> = { right: 'Right', wrong: 'Wrong', unattempted: 'Unattempted', notScored: 'Not scored' }
</script>

<section class="card {result}">
  <h3>
    Question {question.number}{manyChapters ? ` (${chapterName(question.chapter)})` : ''}:
    <span class="chip">{labels[result]}</span>
  </h3>
  {#if question.picture}
    <img src={question.picture.url} alt="Question {question.number}" loading="lazy" />
  {:else}
    <p>No picture found for this question. See the PDF.</p>
  {/if}
  <p>Your answer: {testState.responses[question.id].answer || '–'}</p>
  <p>Correct answer: {question.answer || 'not in key'}</p>
  {#if question.note}
    <p>Note in the answer key: {question.note}</p>
  {/if}
  {#if question.topic}
    <p>Topic: {question.topic}</p>
  {/if}
</section>

<style>
  section {
    border-left: 5px solid var(--border-strong);
    padding: var(--space-4);
  }
  .right {
    border-left-color: var(--right);
  }
  .wrong {
    border-left-color: var(--wrong);
  }
  .notScored {
    border-left-color: var(--border);
  }
  .chip {
    display: inline-block;
    padding: 0 var(--space-2);
    border-radius: 999px;
    font-size: 0.85rem;
    background: var(--soft);
  }
  .notScored .chip {
    color: var(--muted);
  }
  .right .chip {
    background: var(--right);
    color: var(--on-primary);
  }
  .wrong .chip {
    background: var(--wrong);
    color: var(--on-primary);
  }
  img {
    width: auto;
    max-width: 100%;
    display: block;
    margin-bottom: var(--space-3);
  }
  p {
    margin-bottom: var(--space-1);
  }
</style>
