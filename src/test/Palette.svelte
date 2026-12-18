<script lang="ts">
  import Legend from './Legend.svelte'
  import { chosenGroups, counts, go, status, testState } from './test.svelte'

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
      <button class="shape {status(question)}" onclick={() => go(i)}>{question.number}</button>
    </span>
  {/each}
</div>
<button class="submit" onclick={() => (testState.confirming = true)}>Submit</button>

<style>
  .numbers {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    max-height: 50vh;
    overflow-y: auto;
    padding: 0.3rem;
  }
  .numbers button {
    cursor: pointer;
  }
  span {
    display: flex;
  }
  .current {
    outline: 3px solid #1f4e79;
    outline-offset: 1px;
  }
  .submit {
    margin-top: 1rem;
    width: 100%;
    padding: 0.5rem;
    background: #1f4e79;
    color: white;
    border: none;
  }
</style>
