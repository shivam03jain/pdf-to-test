<script lang="ts">
  import { chosenGroups, counts, testState } from './test.svelte'

  const rows = chosenGroups().map((group) => ({ name: group.name, total: group.questions.length, ...counts(group.questions) }))
</script>

<div class="overlay">
  <div class="box">
    <h2>Submit the test?</h2>
    <table>
      <thead>
        <tr>
          <th>Section</th><th>Questions</th><th>Answered</th><th>Not Answered</th><th>Not Visited</th>
          <th>Marked for Review</th><th>Answered & Marked for Review</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row}
          <tr>
            <td>{row.name}</td><td>{row.total}</td><td>{row.answered}</td><td>{row.notAnswered}</td><td>{row.notVisited}</td>
            <td>{row.marked}</td><td>{row.answeredMarked}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    <button onclick={() => Object.assign(testState, { confirming: false, screen: 'submitted' })}>Yes</button>
    <button onclick={() => (testState.confirming = false)}>No</button>
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgb(0 0 0 / 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .box {
    background: white;
    padding: 1rem;
    max-width: 95vw;
    max-height: 90vh;
    overflow: auto;
  }
  table {
    border-collapse: collapse;
    margin-bottom: 1rem;
  }
  th,
  td {
    border: 1px solid #999;
    padding: 0.25rem 0.5rem;
  }
  button {
    padding: 0.5rem 1.5rem;
  }
</style>
