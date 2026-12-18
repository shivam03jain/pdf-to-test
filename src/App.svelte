<script lang="ts">
  import KeySetup from './key/KeySetup.svelte'
  import PdfUpload from './pdf/PdfUpload.svelte'
  import Instructions from './test/Instructions.svelte'
  import TestScreen from './test/TestScreen.svelte'
  import Report from './report/Report.svelte'
  import { testState } from './test/test.svelte'

  // Answers live in memory only, so leaving the page asks first.
  function warn(event: BeforeUnloadEvent) {
    if (testState.screen !== 'off') event.preventDefault()
  }
</script>

<svelte:window onbeforeunload={warn} />

{#if testState.screen === 'off'}
  <main>
    <h1>PDF to Test</h1>
    <KeySetup />
    <PdfUpload />
  </main>
{:else if testState.screen === 'instructions'}
  <Instructions />
{:else if testState.screen === 'test'}
  <TestScreen />
{:else}
  <Report />
{/if}
