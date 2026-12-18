<script lang="ts">
  import type { Status } from './test.svelte'

  // Without counts, the shapes are empty (Instructions); with counts, they show them (Palette).
  let { counts }: { counts?: Record<Status, number> } = $props()

  const names: [Status, string][] = [
    ['notVisited', 'Not Visited'],
    ['notAnswered', 'Not Answered'],
    ['answered', 'Answered'],
    ['marked', 'Marked for Review'],
    ['answeredMarked', 'Answered & Marked for Review (will be evaluated)'],
  ]
</script>

<ul class="legend">
  {#each names as [status, name]}
    <li><span class="shape {status}">{counts ? counts[status] : ''}</span> {name}</li>
  {/each}
</ul>

<style>
  .legend {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: var(--space-2);
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
</style>
