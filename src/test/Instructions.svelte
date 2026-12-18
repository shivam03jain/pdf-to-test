<script lang="ts">
  import Legend from './Legend.svelte'
  import { begin, groups, testState } from './test.svelte'
  import { defaultMinutes, duration } from './time'

  const all = groups()
  // One tick per group, all ticked; Back and Start test again resets them (this page is mounted again).
  let ticked = $state(all.map(() => true))
  const chosen = $derived(all.filter((_, i) => ticked[i]))
  const total = $derived(chosen.reduce((sum, group) => sum + group.questions.length, 0))
  // The time follows the ticks until the student types one.
  let typed: number | null = $state(null)
  const minutes = $derived(typed ?? defaultMinutes(total))
  const valid = $derived(Number.isInteger(minutes) && minutes >= 1 && minutes <= 999)
  let noLimit = $state(false)
</script>

<main>
  <h1>Instructions</h1>
  <p>{total} questions{chosen.length > 1 ? `, in ${chosen.length} sections (tabs at the top)` : ''}.
    {noLimit ? 'No time limit.' : 'The clock is at the top right; the test is submitted by itself when it reaches zero.'}</p>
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

  <h2>Time</h2>
  <p>
    <label>
      <input type="number" min="1" max="999" value={minutes} disabled={noLimit}
        oninput={(event) => (typed = event.currentTarget.valueAsNumber)} /> minutes
    </label>
    {#if !noLimit}{valid ? `= ${duration(minutes * 60_000)}` : 'Enter 1 to 999 minutes'}{/if}
  </p>
  <p><label><input type="checkbox" bind:checked={noLimit} /> No time limit</label></p>

  <button onclick={() => (testState.screen = 'off')}>Back</button>
  <button onclick={() => begin(chosen, noLimit ? null : minutes)} disabled={chosen.length === 0 || (!noLimit && !valid)}>
    I am ready to begin
  </button>
</main>

<style>
  input[type='number'] {
    width: 5rem;
  }
  .groups {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
    gap: 0.25rem;
    margin: 0.5rem 0 1rem;
  }
</style>
