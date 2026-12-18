<script lang="ts">
  import { chapterName, extractState } from '../extract/extract.svelte'
  import type { Question } from '../extract/question'
  import { testState } from '../test/test.svelte'
  import type { Result } from './score'

  let { question, result }: { question: Question; result: Result } = $props()

  const manyChapters = $derived(extractState.questions.some(({ chapter }) => chapter > 1))
  const labels: Record<Result, string> = { right: 'Right', wrong: 'Wrong', unattempted: 'Unattempted', notScored: 'Not scored' }
</script>

<section class={result}>
  <h3>Question {question.number}{manyChapters ? ` (${chapterName(question.chapter)})` : ''}: {labels[result]}</h3>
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
    border-left: 4px solid #999;
    padding-left: 0.75rem;
    margin: 1.5rem 0;
  }
  .right {
    border-color: #2e9e4f;
  }
  .wrong {
    border-color: #e4572e;
  }
  img {
    width: auto;
    max-width: 100%;
    display: block;
  }
</style>
