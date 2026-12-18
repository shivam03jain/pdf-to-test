<script lang="ts">
  import { keyState } from '../key/key.svelte'
  import { openState } from '../export/open.svelte'
  import { testState } from '../test/test.svelte'
  import { findAllTopics, names, topicGroups, topicState } from './report.svelte'
  import type { Result } from './score'

  let { results }: { results: Record<string, Result> } = $props()

  const scored = testState.questions.filter(({ id }) => results[id] !== 'notScored').length
  // Opened files: questions without a saved topic, sent only on a click.
  const noTopic = $derived(testState.questions.filter((question) => question.picture && !question.topic).length)
  let asked = $state(false)
  const missed = testState.questions.filter(({ id }) => results[id] === 'wrong' || results[id] === 'unattempted')

  const groups = $derived(topicGroups(missed, topicState.running))
</script>

<h2>Topics to revise</h2>
{#if openState.fromFile && !asked && noTopic > 0}
  {#if keyState.value}
    <button onclick={() => ((asked = true), findAllTopics(keyState.value))}>
      Find topics for {noTopic} questions ({Math.ceil(noTopic / 40)} AI requests)
    </button>
  {:else}
    <p>Topics weren't saved for {noTopic} questions. Add a Gemini key to find them.</p>
  {/if}
{/if}
<p>{topicState.progress}</p>
<p role="alert">{topicState.message}</p>
{#if topicState.message && !topicState.running}
  <button onclick={() => findAllTopics(keyState.value)}>Try again</button>
{/if}
{#if topicState.skipped.length > 0}
  <p>AI couldn't find topics for: {names(testState.questions.filter(({ id }) => topicState.skipped.includes(id)))}</p>
{/if}
{#if topicState.summary}
  <p>{topicState.summary}</p>
{/if}
{#if scored === 0}
  <p>No question in this test can be scored: the answer key has no answers for them.</p>
{:else if missed.length === 0}
  <p>Nothing to revise: every scored question is right.</p>
{/if}
<ul class="topics">
  {#each groups as group}
    <li><b>{group.topic || (topicState.summary ? 'No topic found' : 'No topic yet')} ({group.questions.length})</b>: {names(group.questions)}</li>
  {/each}
</ul>

<style>
  p {
    color: var(--muted);
  }
  p:empty {
    display: none;
  }
  .topics {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: var(--space-2);
  }
  .topics li {
    padding: var(--space-2) var(--space-3);
    background: var(--soft);
    border-radius: var(--radius-s);
  }
</style>
