<script lang="ts">
  import type { Question } from '../extract/question'
  import { testState } from './test.svelte'

  let { question }: { question: Question } = $props()

  const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '.', '-']

  // Edits the draft only. "-" only first, one ".". The real keyboard can't type (readonly box, as in NTA).
  function press(key: string) {
    const draft = testState.draft
    if (key === 'Backspace') testState.draft = draft.slice(0, -1)
    else if (key === 'Clear') testState.draft = ''
    else if (key === '-' ? draft === '' : key !== '.' || !draft.includes('.')) testState.draft = draft + key
  }
</script>

{#if question.type === 'options'}
  <div class="options">
    {#each question.labels as label}
      <button
        class:chosen={testState.draft === label}
        onclick={() => (testState.draft = testState.draft === label ? '' : label)}>{label}</button
      >
    {/each}
  </div>
{:else}
  <input readonly value={testState.draft} aria-label="Your answer" />
  <div class="keypad">
    {#each keys as key}
      <button onclick={() => press(key)}>{key}</button>
    {/each}
    <button class="wide" onclick={() => press('Backspace')}>Backspace</button>
    <button onclick={() => press('Clear')}>Clear</button>
  </div>
{/if}

<style>
  .options {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .options button {
    min-width: 4rem;
    padding: var(--space-2) var(--space-4);
    font-size: 1.1rem;
    font-weight: 600;
    border-radius: var(--radius);
  }
  .options .chosen,
  .options .chosen:hover {
    background: var(--selected);
    border-color: var(--selected);
    color: var(--on-primary);
  }
  input {
    width: 12rem;
    font-size: 1.2rem;
    font-variant-numeric: tabular-nums;
  }
  .keypad {
    display: grid;
    grid-template-columns: repeat(3, 4rem);
    gap: var(--space-1);
    margin-top: var(--space-2);
  }
  .keypad button {
    padding: var(--space-1);
    font-variant-numeric: tabular-nums;
  }
  .wide {
    grid-column: span 2;
  }
  @media (max-width: 700px) {
    .keypad button {
      min-height: 44px;
    }
  }
</style>
