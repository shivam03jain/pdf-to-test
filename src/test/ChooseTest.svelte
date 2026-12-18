<script lang="ts">
  import { aiState, extractState } from '../extract/extract.svelte'
  import { openState } from '../export/open.svelte'
  import { choose, groups, home, showReport, testState } from './test.svelte'
  import { defaultMinutes, duration } from './time'

  const all = groups()
  // Starts from the last choice (Back from the instructions, "New test from this paper"), else everything.
  const last = testState.questions.length > 0
  let ticked = $state(all.map((group) => !last || testState.questions.includes(group.questions[0])))
  const chosen = $derived(all.filter((_, i) => ticked[i]))
  const total = $derived(chosen.reduce((sum, group) => sum + group.questions.length, 0))
  // The time follows the ticks until the student types one.
  let typed: number | null = $state(last ? testState.minutes : null)
  const minutes = $derived(typed ?? defaultMinutes(total))
  const valid = $derived(Number.isInteger(minutes) && minutes >= 1 && minutes <= 999)
  let noLimit = $state(last && testState.minutes === null)

  // Questions whose type neither the key nor the AI settled (Q2: the type run failed or skipped them).
  const unchecked = extractState.questions.filter((question) => !question.typeIsSure && question.typeProbability === null).length
</script>

<main>
  <h1>Choose your test</h1>
  <p class="muted">{extractState.name}</p>
  {#if unchecked > 0}
    <p class="note">
      {unchecked} question types couldn't be checked{aiState.message ? ` (${aiState.message})` : ''}; they show as options.
      Use the switch link under a question if needed.
    </p>
  {/if}

  <section class="card">
    <div class="head">
      <h2>Questions</h2>
      <span class="muted">{total} chosen</span>
      <button class="link" onclick={() => (ticked = all.map(() => true))}>All</button>
      <button class="link" onclick={() => (ticked = all.map(() => false))}>None</button>
    </div>
    <div class="groups">
      {#each all as group, i}
        <label class="group">
          <input type="checkbox" bind:checked={ticked[i]} />
          <span class="name">{group.name}</span>
          <span class="count">{group.questions.length}</span>
        </label>
      {/each}
    </div>
  </section>

  <section class="card">
    <h2>Time</h2>
    <div class="time">
      <label>
        <input type="number" min="1" max="999" value={minutes} disabled={noLimit}
          oninput={(event) => (typed = event.currentTarget.valueAsNumber)} /> minutes
      </label>
      {#if !noLimit}<span class="muted">{valid ? `= ${duration(minutes * 60_000)}` : 'Enter 1 to 999 minutes'}</span>{/if}
    </div>
    <label><input type="checkbox" bind:checked={noLimit} /> No time limit</label>
  </section>

  <div class="actions">
    <button onclick={home}>Choose another PDF</button>
    {#if openState.attempt}
      <button onclick={() => showReport(openState.attempt!)}>See last report</button>
    {/if}
    <button class="primary end" onclick={() => choose(chosen, noLimit ? null : minutes)} disabled={chosen.length === 0 || (!noLimit && !valid)}>
      Next ({total} questions)
    </button>
  </div>
</main>

<style>
  .note {
    padding: var(--space-3);
    background: var(--soft);
    border-radius: var(--radius-s);
  }
  .head {
    display: flex;
    align-items: baseline;
    gap: var(--space-3);
    margin-bottom: var(--space-3);
  }
  .head h2 {
    margin: 0;
    margin-right: auto;
  }
  .groups {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    gap: var(--space-2);
  }
  .group {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--border);
    border-radius: var(--radius-s);
    cursor: pointer;
  }
  .group:has(input:checked) {
    border-color: var(--primary);
    background: var(--soft);
  }
  .name {
    flex: 1;
  }
  .count {
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .time {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    margin-bottom: var(--space-3);
  }
  input[type='number'] {
    width: 5rem;
  }
</style>
