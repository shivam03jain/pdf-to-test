<script lang="ts">
  import { submit, testState } from './test.svelte'
  import { clock } from './time'

  // Time comes from the stored end time and Date.now(), never from counting ticks.
  let now = $state(Date.now())
  $effect(() => {
    const id = setInterval(() => {
      now = Date.now()
      if (testState.endsAt !== null && now >= testState.endsAt) submit(true)
    }, 1000)
    return () => clearInterval(id)
  })
  // No time limit: count up.
  const left = $derived(testState.endsAt === null ? null : testState.endsAt - now)
</script>

<span class:red={left !== null && left <= 5 * 60_000}>
  {clock(left ?? now - testState.startedAt)}
</span>

<style>
  span {
    font-variant-numeric: tabular-nums;
    font-weight: bold;
    font-size: 1.75em; /* of the header slot: 1.75rem, smaller on phones */
  }
  .red {
    color: var(--wrong);
  }
</style>
