<script lang="ts">
  import { chapterName, extractState } from '../extract/extract.svelte'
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

<style>
  img {
    width: auto;
    max-width: 100%;
    display: block;
  }
  .link {
    background: none;
    border: none;
    padding: 0;
    color: #1f4e79;
    text-decoration: underline;
    cursor: pointer;
  }
</style>
