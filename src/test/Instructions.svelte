<script lang="ts">
  import Legend from './Legend.svelte'
  import { begin, groups, testState } from './test.svelte'

  const all = groups()
  // One tick per group, all ticked; Back and Start test again resets them (this page is mounted again).
  let ticked = $state(all.map(() => true))
  const chosen = $derived(all.filter((_, i) => ticked[i]))
  const total = $derived(chosen.reduce((sum, group) => sum + group.questions.length, 0))
</script>

<main>
  <h1>Instructions</h1>
  <p>{total} questions{chosen.length > 1 ? `, in ${chosen.length} sections (tabs at the top)` : ''}. No time limit yet.</p>
  <ul>
    <li>One question is shown at a time. Pick an option, or enter a number with the on-screen keypad.</li>
    <li><b>Save & Next</b> saves your answer and opens the next question. Only saved answers count.</li>
    <li><b>Mark for Review & Next</b> saves the answer and marks it. Marked questions with an answer count too.</li>
    <li>The palette, <b>Back</b> and <b>Next</b> change the question without saving.</li>
    <li><b>Clear Response</b> removes the answer. <b>Submit</b> ends the test.</li>
  </ul>
  <Legend />

  <h2>Questions in this test</h2>
  <button onclick={() => (ticked = all.map(() => true))}>All</button>
  <button onclick={() => (ticked = all.map(() => false))}>None</button>
  <div class="groups">
    {#each all as group, i}
      <label><input type="checkbox" bind:checked={ticked[i]} /> {group.name} ({group.questions.length})</label>
    {/each}
  </div>

  <button onclick={() => (testState.screen = 'off')}>Back</button>
  <button onclick={() => begin(chosen)} disabled={chosen.length === 0}>I am ready to begin</button>
</main>

<style>
  .groups {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
    gap: 0.25rem;
    margin: 0.5rem 0 1rem;
  }
</style>
