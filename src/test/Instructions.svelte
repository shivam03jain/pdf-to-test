<script lang="ts">
  import Legend from './Legend.svelte'
  import { begin, chosenGroups, testState } from './test.svelte'

  const sections = chosenGroups().length
</script>

<main>
  <h1>Instructions</h1>
  <section class="card">
    <p class="lead">{testState.questions.length} questions{sections > 1 ? `, in ${sections} sections (tabs at the top)` : ''}.
      {testState.minutes === null ? 'No time limit.' : 'The clock is at the top; the test is submitted by itself when it reaches zero.'}</p>
    <ul>
      <li>One question is shown at a time. Pick an option, or enter a number with the on-screen keypad.</li>
      <li><b>Save & Next</b> saves your answer and opens the next question. Only saved answers count.</li>
      <li><b>Mark for Review & Next</b> saves the answer and marks it. Marked questions with an answer count too.</li>
      <li>The palette, <b>Back</b> and <b>Next</b> change the question without saving.</li>
      <li><b>Clear Response</b> removes the answer. <b>Submit</b> ends the test.</li>
    </ul>
  </section>
  <section class="card">
    <h2>Question palette</h2>
    <Legend />
  </section>

  <div class="actions">
    <button onclick={() => (testState.screen = 'setup')}>Back</button>
    <button class="primary end" onclick={begin}>I am ready to begin</button>
  </div>
</main>

<style>
  .lead {
    font-weight: 600;
  }
  ul {
    padding-left: var(--space-5);
    margin: 0;
  }
  li {
    margin-bottom: var(--space-2);
  }
</style>
