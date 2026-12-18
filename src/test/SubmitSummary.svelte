<script lang="ts">
  import { chosenGroups, counts, submit, testState } from './test.svelte'

  const rows = chosenGroups().map((group) => ({ name: group.name, total: group.questions.length, ...counts(group.questions) }))
</script>

<div class="overlay">
  <div class="box">
    <h2>Submit the test?</h2>
    <div class="table-wrap">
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
    </div>
    <div class="buttons">
      <button onclick={() => (testState.confirming = false)}>No</button>
      <button class="primary" onclick={() => submit(false)}>Yes</button>
    </div>
  </div>
</div>

<style>
  .overlay .box {
    max-width: min(64rem, 100%);
  }
  th {
    font-size: 0.85rem;
  }
  .buttons {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
  }
  .buttons button {
    min-width: 6rem;
  }
</style>
