<script lang="ts">
  import { extractState } from '../extract/extract.svelte'
  import { start } from './test.svelte'

  // Questions whose type neither the key nor the AI settled.
  const unchecked = $derived(
    extractState.questions.filter((question) => !question.typeIsSure && question.typeProbability === null).length,
  )
</script>

<button onclick={start}>Start test</button>
{#if unchecked > 0}
  <p>{unchecked} question types weren't checked; they show as options. Use the switch link under a question if needed.</p>
{/if}
