<script lang="ts">
  import { chapterName, extractState } from '../extract/extract.svelte'
  import type { Question } from '../extract/question'
  import { keyState } from '../key/key.svelte'
  import { openState } from '../export/open.svelte'
  import { testState } from '../test/test.svelte'
  import { findAllTopics, topicState } from './report.svelte'
  import type { Result } from './score'

  let { results }: { results: Record<string, Result> } = $props()

  const manyChapters = $derived(extractState.questions.some(({ chapter }) => chapter > 1))
  const scored = testState.questions.filter(({ id }) => results[id] !== 'notScored').length
  // Opened files: questions without a saved topic, sent only on a click.
  const noTopic = $derived(testState.questions.filter((question) => question.picture && !question.topic).length)
  let asked = $state(false)
  const missed = testState.questions.filter(({ id }) => results[id] === 'wrong' || results[id] === 'unattempted')

  // Wrong and unattempted questions by topic, most first. "No topic found" goes last, and only once the run is over.
  const groups = $derived.by(() => {
    const byTopic: Record<string, Question[]> = {}
    for (const question of missed) {
      if (!question.topic && topicState.running) continue
      ;(byTopic[question.topic] ??= []).push(question)
    }
    return Object.entries(byTopic)
      .map(([topic, questions]) => ({ topic, questions }))
      .sort((a, b) => Number(!a.topic) - Number(!b.topic) || b.questions.length - a.questions.length)
  })

  // "Kinematics: 7, 13 · COM & Collision: 7", or "7, 13" if the paper has one chapter.
  function names(questions: Question[]) {
    if (!manyChapters) return questions.map(({ number }) => number).join(', ')
    const chapters = [...new Set(questions.map(({ chapter }) => chapter))]
    return chapters
      .map((chapter) => `${chapterName(chapter)}: ${questions.filter((q) => q.chapter === chapter).map(({ number }) => number).join(', ')}`)
      .join(' · ')
  }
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
<ul>
  {#each groups as group}
    <li><b>{group.topic || (topicState.summary ? 'No topic found' : 'No topic yet')} ({group.questions.length})</b>: {names(group.questions)}</li>
  {/each}
</ul>
