<script lang="ts">
  import { chapterName, extractState, THRESHOLD } from '../extract/extract.svelte'
  import type { Question } from '../extract/question'
  import { switchType } from './test.svelte'

  let { question }: { question: Question } = $props()

  const manyChapters = $derived(extractState.questions.some(({ chapter }) => chapter > 1))
</script>

<h2>Question {question.number}{manyChapters ? ` (${chapterName(question.chapter)})` : ''}</h2>
{#if question.picture}
  <img src={question.picture.url} alt="Question {question.number}" />
{:else}
  <p>No picture found for this question. See the PDF.</p>
{/if}
<p>
  <button class="link" onclick={() => switchType(question)}>
    {question.type === 'options' ? 'Answer is a number? Switch to the number box' : 'Has options? Switch to option buttons'}
  </button>
</p>
{#if question.typeProbability !== null && question.typeProbability < THRESHOLD}
  <p class="hint">AI guessed this type, please check.</p>
{/if}

<style>
  h2 {
    font-size: 1.1rem;
  }
  img {
    width: auto;
    max-width: 100%;
    display: block;
    margin-bottom: var(--space-3);
  }
  p {
    font-size: 0.9rem;
  }
  .hint {
    color: var(--muted);
  }
</style>
