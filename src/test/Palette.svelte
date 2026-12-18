<script lang="ts">
  import Legend from './Legend.svelte'
  import { chosenGroups, counts, go, status, testState } from './test.svelte'

  // onjump: closes the palette overlay on narrow screens.
  let { onjump }: { onjump?: () => void } = $props()

  // The current section: the chosen chapter or part holding the current question.
  const groups = chosenGroups()
  const section = $derived(
    groups
      .find((group) => group.questions.includes(testState.questions[testState.current]))!
      .questions.map((question) => ({ question, i: testState.questions.indexOf(question) })),
  )
</script>

<Legend counts={counts(section.map(({ question }) => question))} />
<div class="numbers">
  {#each section as { question, i }}
    <!-- The outline sits on a wrapper: clip-path would cut it off the shape. -->
    <span class:current={i === testState.current}>
      <button class="shape {status(question)}" onclick={() => (go(i), onjump?.())}>{question.number}</button>
    </span>
  {/each}
</div>
<button class="submit primary" onclick={() => (testState.confirming = true)}>Submit</button>

<style>
  .numbers {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    align-content: flex-start;
    padding: 0.3rem;
    margin-top: var(--space-3);
    border-top: 1px solid var(--border);
    padding-top: var(--space-3);
  }
  .numbers button {
    cursor: pointer;
  }
  span {
    display: flex;
  }
  .current {
    outline: 3px solid var(--text);
    outline-offset: 1px;
  }
  /* The shapes' clip-path hides a focus ring on the button, so it goes on the wrapper. */
  span:has(button:focus-visible) {
    outline: 3px solid var(--primary);
    outline-offset: 3px;
  }
  @media (max-width: 700px) {
    .numbers button {
      height: 44px;
      width: 44px;
    }
  }
  .submit {
    flex: none;
    margin-top: var(--space-3);
    width: 100%;
  }
</style>
