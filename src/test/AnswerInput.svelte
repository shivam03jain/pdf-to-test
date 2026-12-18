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
    gap: 0.5rem;
  }
  .options button {
    min-width: 3rem;
    padding: 0.5rem;
  }
  .chosen {
    background: #1f4e79;
    color: white;
  }
  input {
    width: 12rem;
    font-size: 1.2rem;
  }
  .keypad {
    display: grid;
    grid-template-columns: repeat(3, 4rem);
    gap: 0.25rem;
    margin-top: 0.5rem;
  }
  .keypad button {
    padding: 0.5rem;
  }
  .wide {
    grid-column: span 2;
  }
</style>
