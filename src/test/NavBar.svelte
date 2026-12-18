<script lang="ts">
  import { back, clear, markNext, next, saveNext, testState } from './test.svelte'
</script>

<div class="nav">
  <button class="save" onclick={saveNext}>Save & Next</button>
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
    gap: 0.5rem;
    margin-top: 1rem;
  }
  span {
    flex-grow: 1;
  }
  button {
    padding: 0.5rem 0.75rem;
  }
  .save {
    background: #2e9e4f;
    color: white;
    border: none;
  }
</style>
