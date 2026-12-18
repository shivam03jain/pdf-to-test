<script lang="ts">
  import { back, clear, markNext, next, saveNext, testState } from './test.svelte'
</script>

<div class="nav">
  <button class="save primary" onclick={saveNext}>Save & Next</button>
  <button onclick={markNext}>Mark for Review & Next</button>
  <button onclick={clear}>Clear Response</button>
  <span></span>
  <button onclick={back} disabled={testState.current === 0}>Back</button>
  <button onclick={next} disabled={testState.current === testState.questions.length - 1}>Next</button>
</div>

<style>
  .nav {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-top: var(--space-3);
  }
  span {
    flex-grow: 1;
  }
  button {
    padding: var(--space-2) var(--space-3);
  }
</style>
