<script lang="ts">
  import { chosenGroups, testState } from '../test/test.svelte'
  import { tally, type Result } from './score'

  let { results }: { results: Record<string, Result> } = $props()

  // One row per chosen chapter or part, then the total.
  const rows = [
    ...chosenGroups().map((group) => ({ name: group.name, ...tally(group.questions.map(({ id }) => results[id])) })),
    { name: 'Total', ...tally(testState.questions.map(({ id }) => results[id])) },
  ]
</script>

<table>
  <thead>
    <tr><th>Section</th><th>Right</th><th>Wrong</th><th>Unattempted</th><th>Not scored</th><th>Marks</th></tr>
  </thead>
  <tbody>
    {#each rows as row}
      <tr class:total={row.name === 'Total'}>
        <td>{row.name}</td><td>{row.right}</td><td>{row.wrong}</td><td>{row.unattempted}</td><td>{row.notScored}</td>
        <td>{row.marks} / {row.maxMarks}</td>
      </tr>
    {/each}
  </tbody>
</table>

<style>
  table {
    border-collapse: collapse;
  }
  th,
  td {
    border: 1px solid #999;
    padding: 0.25rem 0.5rem;
  }
  .total {
    font-weight: bold;
  }
</style>
